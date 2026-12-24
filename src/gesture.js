// Hand tracking stays on this device, with one camera stream per session.
(() => {
  'use strict';
  let current;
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
    self.onmessage=async ({data:{base,model,frame,time}})=>{
      try {
        if(base){
          const {FilesetResolver,GestureRecognizer}=await import(base+'vision_bundle.mjs');
          const wasm=await FilesetResolver.forVisionTasks(base+'wasm');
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
          || (palm ? '已看到手' : '请举起一只手'));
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
      const base = new URL('assets/hand/', document.baseURI).href;
      const model = base + 'gesture_recognizer.task';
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
        stream?.getTracks().forEach(track=>track.stop());
        if(stream&&video.srcObject===stream)video.srcObject=null;
        if(!ready)reject(error);
        else if(error.name!=='AbortError')onStatus(error.message,'stopped');
      }
      function recover(id){
        if(current!==session||id!==serial)return;
        disposeEngine();
        if(attempts>=3){
          return end(new Error('手势识别无法启动，请刷新后重试'));
        }
        status('正在切换兼容模式');
        timeout=setTimeout(()=>boot(false),attempts===1?160:1200);
      }
      function started(id){
        if(current!==session||id!==serial)return;
        clearTimeout(timeout);
        status('请举起一只手');
        ready=true;resolve();
        raf=requestAnimationFrame(tick);
      }
      async function tick(now){
        if(current!==session)return;
        const id=serial;
        raf=requestAnimationFrame(tick);
        if(busy&&now-sent>10000)return recover(id);
        if(busy||now-sent<(worker?82:112)||video.readyState<2||!video.videoWidth||video.currentTime===lastTime)return;
        lastTime=video.currentTime;sent=now;busy=true;
        try{
          if(worker){
            const frame=await createImageBitmap(video);
            if(current!==session||serial!==id){frame.close();return}
            try{worker.postMessage({frame,time:now},[frame])}catch(e){frame.close();throw e}
          }else{
            // No video bitmap transfer, worker or OffscreenCanvas required.
            const scale=Math.min(1,384/Math.max(video.videoWidth,video.videoHeight));
            const w=Math.round(video.videoWidth*scale),h=Math.round(video.videoHeight*scale);
            if(sourceCanvas.width!==w||sourceCanvas.height!==h){
              sourceCanvas.width=w;sourceCanvas.height=h;
            }
            source2d.drawImage(video,0,0,w,h);
            const result=engine.recognizeForVideo(sourceCanvas,now);
            if(id!==serial||current!==session)return;
            busy=false;frameErrors=0;track(describe(result,now));
          }
        }catch{
          if(id!==serial||current!==session)return;
          busy=false;
          if(++frameErrors>=3)recover(id);
        }
      }
      async function boot(useWorker){
        if(current!==session)return;
        const id=++serial;
        attempts++;
        const live=()=>current===session&&id===serial;
        const fail=()=>recover(id);
        const watchdog=()=>{clearTimeout(timeout);timeout=setTimeout(fail,210000)};
        watchdog();
        try{
          if(useWorker){
            status('正在加载手势识别');
            url=URL.createObjectURL(new Blob(['(',handWorker.toString(),')(',describe.toString(),');'],{type:'text/javascript'}));
            worker=new Worker(url);
            worker.onerror=worker.onmessageerror=fail;
            worker.onmessage=({data})=>{
              if(!live())return;
              if(data.error)return fail();
              if(data.ready)return started(id);
              busy=false;frameErrors=0;track(data);
            };
            worker.postMessage({base,model});
          }else{
            status('正在启动兼容模式');
            const vision=await import(base+'vision_bundle.mjs');
            if(!live())return;
            const wasm=await vision.FilesetResolver.forVisionTasks(base+'wasm');
            if(!live())return;
            const surface=document.createElement('canvas');
            surface.width=surface.height=1;
            lossCanvas=surface;
            surface.onwebglcontextlost=e=>{e.preventDefault();if(live())fail()};
            const instance=await vision.GestureRecognizer.createFromOptions(wasm,{
              baseOptions:{modelAssetPath:model,delegate:'CPU'},
              canvas:surface,runningMode:'VIDEO',numHands:1
            });
            if(!live()){instance.close();return}
            engine=instance;
            sourceCanvas=document.createElement('canvas');
            source2d=sourceCanvas.getContext('2d',{willReadFrequently:true,alpha:false});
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
        boot(supportsWorker);
      }
      init().catch(()=>end(new Error('摄像头暂不可用')));
    });
  }
  window.NoelHand={start,stop};
  window.addEventListener('pagehide',stop);
})();
