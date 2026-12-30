// Hand tracking stays on this device, with one camera stream per session.
(() => {
  'use strict';
  let current;
  const base=new URL('assets/hand/',document.baseURI).href;
  const model=base+'gesture_recognizer.task';
  const cpuURL=new URL('assets/cpu/hand.mjs',document.baseURI).href;
  function preferCPU(){return true}
  // Feed only ordinary RGBA pixels to the software models. Neither the
  // recognition thread nor the video conversion needs a graphics context.
  function pixelWorker(describe){
    let engine,canvas,ctx;
    self.onmessage=async ({data})=>{
      try{
        if(data.cpuURL){
          const {createHand}=await import(data.cpuURL);
          engine=await createHand();
          self.postMessage({ready:true});
          return;
        }
        const {pixels,time}=data;
        if(!canvas||canvas.width!==pixels.width||canvas.height!==pixels.height){
          canvas=new OffscreenCanvas(pixels.width,pixels.height);
          ctx=canvas.getContext('2d',{willReadFrequently:true,alpha:false});
        }
        ctx.putImageData(pixels,0,0);
        self.postMessage(describe(await engine.recognizeForVideo(canvas,time),time));
      }catch(e){self.postMessage({error:e.name||'Error'})}
    };
  }
  // Cache only the two immutable recognition files. Never cache a camera frame.
  const cacheName='aurora-2027-hands-0.10.21-r1';
  let bundle=null,controller,loading='',report=null;
  function updateProgress(label){
    loading=label;
    const line=document.getElementById('handLoading');
    if(line)line.textContent=label;
    report?.(label);
  }
  function prepare(){
    if(bundle)return bundle;
    const cancel=new AbortController();
    controller=cancel;
    const counts=[0,0],limits=[8373440,9574032];
    let last=0,watch;
    const refresh=()=>{
      clearTimeout(watch);
      watch=setTimeout(()=>cancel.abort(),90000);
    };
    const show=()=>{
      if(controller!==cancel)return;
      refresh();
      const p=Math.min(99,Math.floor(100*(counts[0]+counts[1])/(limits[0]+limits[1])));
      if(last!==p){
        last=p;
        updateProgress('加载手势 '+p+'%');
      }
    };
    async function load(url,slot){
      let cache;
      try{
        cache=await caches.open(cacheName);
        const saved=await cache.match(url);
        if(saved){
          const blob=await saved.blob();
          if(blob.size===limits[slot]){counts[slot]=blob.size;show();return blob}
        }
      }catch{}
      const res=await fetch(url,{cache:'force-cache',signal:cancel.signal});
      if(!res.ok)throw Error('资源加载失败');
      const reader=res.body?.getReader();
      const chunks=[];
      if(reader){
        for(;;){
          const {value,done}=await reader.read();
          if(done)break;
          chunks.push(value);counts[slot]+=value.byteLength;show();
        }
      }else{
        chunks.push(await res.arrayBuffer());counts[slot]=chunks[0].byteLength;show();
      }
      const blob=new Blob(chunks,{type:slot?'application/wasm':'application/octet-stream'});
      if(blob.size!==limits[slot])throw Error('文件未下完');
      if(cache)cache.put(url,new Response(blob)).catch(()=>{});
      return blob;
    }
    refresh();updateProgress('正在准备手势文件');
    bundle=Promise.all([load(model,0),import(base+'vision_bundle.mjs').then(async lib=>{
      const files=await lib.FilesetResolver.forVisionTasks(base+'wasm');
      if(files.wasmBinaryPath.includes('nosimd'))limits[1]=9448638;
      return load(files.wasmBinaryPath,1);
    })]).then(files=>{
      if(controller!==cancel)return null;
      controller=null;updateProgress('手势文件已就绪');
      return files;
    }).catch(()=>{
      cancel.abort();
      if(controller===cancel){
        controller=null;bundle=null;updateProgress('正在切换加载方式');
      }
      return null;
    }).finally(()=>clearTimeout(watch));
    return bundle;
  }
  function cancelPreparation(){
    if(!current&&controller){
      controller.abort();controller=null;bundle=null;updateProgress('');
    }
  }
  function describe(result,time) {
    const hand = result.landmarks[0], best = result.gestures[0]?.[0];
    const palm = hand && [0, 5, 9, 13, 17].reduce(
      (p, i) => ({ x: p.x - hand[i].x / 5, y: p.y + hand[i].y / 5 }),
      { x: 1, y: 0 }
    );
    let pose = best?.score >= 0.53 && ({
      Open_Palm: 'open', Closed_Fist: 'fist', Victory: 'victory'
    })[best.categoryName];
    // The classifier sometimes labels an outstretched hand viewed from
    // behind as "None". Check all four fingertips against their knuckles.
    if (hand && (!best || best.categoryName === 'None')) {
      const distance = i => Math.hypot(hand[i].x - hand[0].x,
        hand[i].y - hand[0].y, hand[i].z - hand[0].z);
      if ([8, 12, 16, 20].every(i => distance(i) > distance(i - 2) * 1.2)) pose = 'open';
    }
    return {palm,pose:pose||'',time};
  }
  // Use the original MediaPipe loader and the original runtime paths.
  function handWorker(describe) {
    let recognizer;
    self.onmessage=async ({data:{base,model,runtime,frame,time}})=>{
      try {
        if(base){
          const {FilesetResolver,GestureRecognizer}=await import(base+'vision_bundle.mjs');
          const wasm=await FilesetResolver.forVisionTasks(base+'wasm');
          if(runtime)wasm.wasmBinaryPath=runtime;
          recognizer=await GestureRecognizer.createFromOptions(wasm,{
            baseOptions:{modelAssetPath:model,delegate:'CPU'},
            runningMode:'VIDEO',numHands:1
          });
          self.postMessage({ready:true});
          return;
        }
        self.postMessage(describe(recognizer.recognizeForVideo(frame,time),time));
      }catch(e){self.postMessage({error:String(e)})}
      finally{frame?.close()}
    };
  }

  function tracker(onPose, onMotion, status) {
    let candidate = '', latched = '', since = 0, count = 0, previous;
    return ({ palm, pose, time }) => {
      if (candidate !== pose) {
        candidate = pose;
        since = time;
        count = 0;
      }
      // Hold a pose for three frames. A single miss should not draw a second photo.
      if (++count >= 3 && time - since >= (pose ? 120 : 300)) {
        if (pose !== latched) {
          latched = pose;
          if (pose) onPose(pose);
        }
        status(({ open: '已张掌', fist: '已握拳', victory: '剪刀手' })[pose]
          || (palm ? '已看到手' : '已就绪，请举手'));
      }
      if (!palm || pose !== 'open' || latched !== 'open') {
        previous = null;
        return;
      }
      if (previous && time - previous.time < 250) {
        const dx = palm.x - previous.x, dy = palm.y - previous.y;
        if (Math.hypot(dx, dy) < 0.16) {
          // Low-pass small movements and damp jitter at rest.
          palm.x -= dx * 0.4;
          palm.y -= dy * 0.4;
          if (Math.hypot(dx, dy) > 0.003) onMotion(dx * 0.6, dy * 0.6);
        }
      }
      previous = { ...palm, time };
    };
  }

  function stop() {
    current?.end(new DOMException('已取消', 'AbortError'));
  }

  function start(video, onPose, onMotion, onStatus) {
    stop();
    return new Promise((resolve, reject) => {
      let worker=null,stream,timeout,raf,url,lastStatus,busy=false,ready=false;
      let lastTime=-1,sent=-100,serial=0,attempts=0,frameErrors=0;
      let engine=null,sourceCanvas=null,source2d=null,lossCanvas=null;
      const supportsWorker=!!(window.Worker&&window.OffscreenCanvas&&window.createImageBitmap);
      const session = current = { end };
      let files=null,frameSeen=false,cpu=false;
      const cpuFirst=preferCPU();
      const plan=cpuFirst?['pixels','direct','original']:['original','pixels','direct'];
      if(!window.Worker||!window.OffscreenCanvas)plan.splice(0,plan.length,'direct','main');
      else if(!supportsWorker)plan.splice(0,plan.length,'pixels','direct','main');
      const status = text => {
        if (current !== session || lastStatus === text) return;
        lastStatus = text;
        onStatus(text);
      };
      const track = tracker(onPose, onMotion, status);


      function disposeEngine(){
        ++serial;
        clearTimeout(timeout);cancelAnimationFrame(raf);
        worker?.terminate();worker=null;
        if(url)URL.revokeObjectURL(url);
        url=null;
        if(lossCanvas)lossCanvas.onwebglcontextlost=null;
        try{engine?.close()}catch{}
        engine=null;lossCanvas=null;
        if(sourceCanvas)sourceCanvas.width=sourceCanvas.height=1;
        sourceCanvas=source2d=null;
        busy=false;lastTime=-1;sent=-100;frameErrors=0;
      }
      function end(error){
        if(current!==session)return;
        current=null;disposeEngine();
        report=null;cancelPreparation();
        files?.forEach(uri=>URL.revokeObjectURL(uri));files=null;
        stream?.getTracks().forEach(track=>track.stop());
        if(stream&&video.srcObject===stream)video.srcObject=null;
        if(!ready)reject(error);
        else if(error.name!=='AbortError')onStatus(error.message,'stopped');
      }
      function recover(id){
        if(current!==session||id!==serial)return;
        disposeEngine();
        if(attempts>=plan.length){
          return end(new Error('手势识别无法启动，请刷新后重试'));
        }
        status('正在切换兼容模式');
        timeout=setTimeout(boot,attempts===1?160:800);
      }
      function started(id){
        if(current!==session||id!==serial)return;
        clearTimeout(timeout);
        frameSeen=false;
        status('正在检查画面');
        ready=true;resolve();
        raf=requestAnimationFrame(tick);
      }
      function onFrame(data){
        if(!frameSeen){frameSeen=true;status('已就绪，请举手')}
        track(data);
      }
      async function tick(now){
        if(current!==session)return;
        const id=serial;
        raf=requestAnimationFrame(tick);
        if(busy&&now-sent>10000)return recover(id);
        if(busy||now-sent<(cpu?100:worker?82:112)||video.readyState<2||!video.videoWidth||video.currentTime===lastTime)return;
        lastTime=video.currentTime;sent=now;busy=true;
        try{
          if(worker&&!cpu){
            const frame=await createImageBitmap(video);
            if(current!==session||serial!==id){frame.close();return}
            try{worker.postMessage({frame,time:now},[frame])}catch(e){frame.close();throw e}
          }else{
            // No video bitmap transfer, worker or OffscreenCanvas required.
            const scale=Math.min(1,(cpu?512:384)/Math.max(video.videoWidth,video.videoHeight));
            const w=Math.round(video.videoWidth*scale),h=Math.round(video.videoHeight*scale);
            if(sourceCanvas.width!==w||sourceCanvas.height!==h){
              sourceCanvas.width=w;sourceCanvas.height=h;
            }
            source2d.drawImage(video,0,0,w,h);
            if(worker){
              const pixels=source2d.getImageData(0,0,w,h);
              worker.postMessage({pixels,time:now},[pixels.data.buffer]);
              return;
            }
            const result=await engine.recognizeForVideo(sourceCanvas,now);
            if(id!==serial||current!==session)return;
            busy=false;frameErrors=0;onFrame(describe(result,now));
          }
        }catch{
          if(id!==serial||current!==session)return;
          busy=false;
          if(++frameErrors>=3)recover(id);
        }
      }
      async function boot(){
        if(current!==session)return;
        const id=++serial;
        const method=plan[attempts++];
        cpu=method==='pixels'||method==='direct';
        const useWorker=method==='pixels'||method==='original';
        const live=()=>current===session&&id===serial;
        const fail=()=>recover(id);
        const watchdog=()=>{clearTimeout(timeout);timeout=setTimeout(fail,210000)};
        watchdog();
        try{
          if(cpu||!useWorker){
            sourceCanvas=document.createElement('canvas');
            source2d=sourceCanvas.getContext('2d',{willReadFrequently:true,alpha:false});
          }
          if(useWorker){
            status(cpu?'正在加载手势模型':'正在启动识别');
            url=URL.createObjectURL(new Blob(['(',(cpu?pixelWorker:handWorker).toString(),')(',describe.toString(),');'],{type:'text/javascript'}));
            worker=new Worker(url);
            worker.onerror=worker.onmessageerror=fail;
            worker.onmessage=({data})=>{
              if(!live())return;
              if(data.error)return fail();
              if(data.ready)return started(id);
              busy=false;frameErrors=0;onFrame(data);
            };
            worker.postMessage(cpu?{cpuURL}:{base,model:files?.[0]||model,runtime:files?.[1]});
          }else if(cpu){
            status('正在启动本机识别');
            const {createHand}=await import(cpuURL);
            if(!live())return;
            const instance=await createHand();
            if(!live()){instance.close();return}
            engine=instance;
            started(id);
          }else{
            status('正在启动兼容模式');
            const vision=await import(base+'vision_bundle.mjs');
            if(!live())return;
            const wasm=await vision.FilesetResolver.forVisionTasks(base+'wasm');
            if(!live())return;
            if(files&&attempts<3)wasm.wasmBinaryPath=files[1];
            const surface=document.createElement('canvas');
            surface.width=surface.height=1;
            lossCanvas=surface;
            surface.onwebglcontextlost=e=>{e.preventDefault();if(live())fail()};
            const instance=await vision.GestureRecognizer.createFromOptions(wasm,{
              baseOptions:{modelAssetPath:files&&attempts<3?files[0]:model,delegate:'CPU'},
              canvas:surface,runningMode:'VIDEO',numHands:1
            });
            if(!live()){instance.close();return}
            engine=instance;
            started(id);
          }
        }catch{fail()}
      }
      async function init() {
        if (!navigator.mediaDevices?.getUserMedia) {
          end(new Error('请用本机地址或 HTTPS 打开，才能使用摄像头'));
          return;
        }
        status('请允许使用摄像头');
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            audio: false,
            video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 24 } }
          });
          // The camera permission dialog can outlive an explicit cancellation.
          if (current !== session) return stream.getTracks().forEach(t => t.stop());
          stream.getVideoTracks()[0].onended = () => end(new Error('摄像头已断开'));
          video.muted = true;
          video.playsInline = true;
          video.srcObject = stream;
          timeout = setTimeout(() => end(new Error('摄像头启动超时')), 10000);
          await video.play();
        } catch (error) {
          end(new Error(({
            NotAllowedError: '未获摄像头权限，仍可用鼠标操作',
            NotFoundError: '没有找到摄像头',
            NotReadableError: '摄像头可能正被其他应用占用'
          })[error.name] || '摄像头暂不可用'));
          return;
        }
        if (current !== session) return;
        clearTimeout(timeout);
        if(plan[0]!=='original'){boot();return}
        report=status;
        status(loading||'正在准备手势文件');
        const assets=await prepare();
        if(current!==session)return;
        report=null;
        if(assets)files=assets.map(blob=>URL.createObjectURL(blob));
        boot();
      }
      init().catch(()=>end(new Error('摄像头暂不可用')));
    });
  }
  window.NoelHand={start,stop,prepare,cancelPreparation};
  document.querySelector('#camera')?.addEventListener('click',()=>{
    if(!current&&!preferCPU()&&document.querySelector('#monitor')?.hidden)prepare();
  });
  document.querySelector('#handInfo')?.addEventListener('close',cancelPreparation);
  window.addEventListener('pagehide',stop);
})();
