'use strict';
(()=>{
  const gallery=$('#album'),card=$('#photo'),monitor=$('#monitor'),hint=$('#tip');
  const toast=$('#toast'),tune=new Audio(),player=$('#listen'),shutter=$('#scatter');
  const defaultGreeting=$('#message').textContent;
  let photos=[],bag=[],current=null,musicFile=null,playing=false;
  let toastTimer;
  const modal=()=>Array.from(document.querySelectorAll('dialog[open]')).pop();
  function say(text){
    const target=modal()||document.body;
    target.append(toast);toast.textContent=text;toast.classList.add('visible');
    clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.classList.remove('visible'),3200);
  }
  function show(id){
    toast.classList.remove('visible');$(id).showModal();scene.hold();placeEditor();
  }
  // On phones the keyboard can cover the lower half without resizing the page.
  function placeEditor(){
    const d=document.querySelector('#wish[open],#editDialog[open]');
    if(!d)return;
    const v=window.visualViewport;
    const height=v?.height||innerHeight;
    d.style.setProperty('--room',Math.max(110,height-20)+'px');
    d.style.setProperty('--keyboard-top',((v?.offsetTop||0)+Math.max(10,(height-d.offsetHeight)/2))+'px');
  }
  window.visualViewport?.addEventListener('resize',placeEditor);
  window.visualViewport?.addEventListener('scroll',placeEditor);
  window.addEventListener('resize',placeEditor);
  function close(d=modal()){if(d?.open)d.close()}
  // Some embedded mobile browsers display dialog elements but lack showModal.
  const manualDialogs=typeof gallery.showModal!=='function';
  if(manualDialogs){
    document.body.classList.add('manual-dialogs');
    window.addEventListener('keydown',event=>{if(event.key==='Escape')close()});
  }
  for(let d of document.querySelectorAll('dialog')){
    if(manualDialogs){
      Object.defineProperty(d,'open',{get(){return d.hasAttribute('open')}});
      d.showModal=()=>{
        d.style.zIndex=String(20+document.querySelectorAll('dialog[open]').length);
        d.setAttribute('open','');
      };
      d.close=()=>{d.removeAttribute('open');d.dispatchEvent(new Event('close'))};
    }
    let x=document.createElement('button');x.className='close';x.setAttribute('aria-label','关闭');
    x.innerHTML='<svg><use href="#exit"/></svg>';d.append(x);
    d.addEventListener('click',e=>{
      if(e.target.closest('[data-close]')||e.target.closest('.close')===x)return close(d);
      if(e.target!==d)return;
      const r=d.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close(d);
    });
    d.onclose=()=>{if(!modal())scene.reset()};
  }
  function updateScene(){
    for(let photo of photos)if(!photo.icon){photo.icon=new Image();photo.icon.src=photo.thumb}
    scene.photos(photos);
    $('#num').textContent=photos.length||'';
    hint.textContent=scene.spread?(photos.length?'点照片看祝福':'添加照片点亮星河'):'点树顶看烟花';
  }
  function scatter(open){
    if(scene.spread===open)return;
    scene.toggle(open);
    shutter.querySelector('span').textContent=open?'聚成圣诞树':'化作星河';
    shutter.querySelector('use').setAttribute('href',open?'#tree':'#stars');
    NoelMusic.chime();updateScene();
  }
  shutter.onclick=()=>scatter(!scene.spread);
  function displayList(){
    updateScene();
    const grid=$('#grid');grid.replaceChildren();
    for(let p of photos){
      let box=document.createElement('div');box.className='thumb';
      const view=document.createElement('button'),remove=document.createElement('button');
      view.setAttribute('aria-label','放大照片');view.append(p.icon);
      view.onclick=()=>{if(!editingAlbum){close(gallery);showPhoto(p)}};
      remove.innerHTML='<svg><use href="#exit"/></svg>';remove.setAttribute('aria-label','从本机相册移除照片');
      remove.className='close';
      remove.onclick=async()=>{
        if(editingAlbum)return;
        editingAlbum=true;albumControls();
        try{
          await NoelAlbum.remove(p.id);
          photos=photos.filter(x=>x!==p);bag=bag.filter(x=>x!==p);displayList();
          status.textContent=p.receipt?'已从本机移除，后台照片仍保留':'';
        }catch(e){status.textContent=e.message}
        finally{editingAlbum=false;albumControls()}
      };
      box.append(view,remove);grid.append(box);
    }
  }
  // A selection is always short-lived. Never create a delivery from stored photos.
  const pick=$('#import'), clear=$('#clear'), undo=$('#undoClear');
  const notice=$('#private'), review=$('#pendingGrid'), status=$('#deliveryStatus');
  const disclosure='照片将存入网站后台，仅创建者可查看，不会外传';
  let selected=[],preparing=false,saving=false,batch=0;
  let editingAlbum=false,removed=[],expiry,persistent=true;
  function upToDate(){
    return gallery.dataset.consent==='3'&&notice?.textContent===disclosure&&
      review&&status&&undo&&
      NoelAlbum.prepare&&NoelAlbum.keep&&NoelAlbum.clearForUndo&&NoelAlbum.restore;
  }
  function canSend(){
    return upToDate()&&typeof window.NoelDelivery?.send==='function';
  }
  function albumControls(){
    if(!upToDate()){
      pick.disabled=true;
      pick.textContent='请刷新后再选择';
      return;
    }
    const active=preparing||saving||selected.length>0;
    gallery.classList.toggle('reviewing',Boolean(active));
    $('#grid').hidden=active;
    clear.hidden=$('#random').hidden=active||!photos.length;
    clear.disabled=$('#random').disabled=editingAlbum;
    undo.hidden=active||!removed.length;
    undo.disabled=editingAlbum;
    $('#albumTitle').textContent=active?'本次选择':'创建圣诞相册';
    gallery.querySelector(':scope > .close').setAttribute('aria-label',active&&!saving?'取消选择':'关闭');
    review.hidden=!active;
    pick.disabled=editingAlbum||preparing||saving||Boolean(selected.length&&!canSend());
    pick.textContent=preparing?'正在读取…':saving?'处理中…':selected.length?
      (canSend()?'确认上传（'+selected.length+'）':'上传不可用'):'＋ 选择照片';
  }
  function discard(){
    if(saving||!upToDate())return;
    batch++;
    selected=[];preparing=false;
    review.replaceChildren();status.textContent='';
    albumControls();
  }
  // Keep the confirmation and the disclosure together, even after a failed batch changes the height.
  function fitReview(){
    if(!gallery.open||!selected.length||saving)return;
    requestAnimationFrame(()=>{
      if(!gallery.open||!selected.length||saving)return;
      const bottom=Math.min(innerHeight,gallery.getBoundingClientRect().bottom);
      const delta=notice.getBoundingClientRect().bottom-bottom;
      if(delta>0)gallery.scrollTop+=Math.ceil(delta)+6;
    });
  }
  window.addEventListener('resize',fitReview);
  function renderReview(){
    review.replaceChildren();
    for(const [i,photo] of selected.entries()){
      const box=document.createElement('div'),image=new Image(),remove=document.createElement('button');
      box.className='thumb';image.src=photo.thumb;image.alt='已选照片 '+(i+1);
      remove.className='close';remove.setAttribute('aria-label','取消选择第 '+(i+1)+' 张');
      remove.innerHTML='<svg><use href="#exit"/></svg>';
      remove.onclick=()=>{
        if(saving)return;
        selected=selected.filter(item=>item!==photo);
        if(selected.length){
          status.textContent=status.textContent.replace(/\d+ 张未确认上传成功/,selected.length+' 张未确认上传成功');
          renderReview();
        }else discard();
      };
      box.append(image,remove);review.append(box);
    }
    albumControls();fitReview();
  }
  $('#gallery').onclick=()=>{displayList();albumControls();show('#album')};
  function cancelSelection(){
    // A POST already in flight can still succeed. Keep its receipt, but do not
    // start another transfer after the visitor leaves this selection.
    if(saving){batch++;return}
    if(preparing||selected.length)discard();
    status.textContent='';
  }
  gallery.addEventListener('close',cancelSelection);
  window.addEventListener('pagehide',cancelSelection);
  $('#images').onchange=async e=>{
    const files=Array.from(e.target.files);e.target.value='';
    if(!files.length||saving||preparing||editingAlbum||selected.length||!gallery.open||!upToDate())return;
    const id=++batch;
    preparing=true;albumControls();
    let errors=0;
    for(const [i,file] of files.entries()){
      status.textContent='正在本机读取 '+(i+1)+' / '+files.length;
      let photo;
      try{photo=await NoelAlbum.prepare(file)}catch{errors++}
      if(id!==batch||!gallery.open)return;
      if(photo)selected.push(photo);
    }
    preparing=false;
    status.textContent=errors?errors+' 张无法读取，请尝试 JPG 格式':
      canSend()?'':'上传暂不可用，请刷新页面后再试';
    renderReview();
  };
  async function saveSelected(){
    if(saving||preparing||editingAlbum||!selected.length||!gallery.open||!upToDate())return;
    const items=selected.slice();
    const id=batch, active=()=>id===batch&&gallery.open&&canSend();
    endUndo();saving=true;albumControls();
    review.querySelectorAll('button').forEach(b=>b.disabled=true);
    let received=0,localOnlyThisVisit=0,reason='';
    try{
      for(const [i,photo] of items.entries()){
        if(!active())break;
        status.textContent='正在上传 '+(i+1)+' / '+items.length;
        try{
          const receipt=await window.NoelDelivery.send(photo.src,active);
          if(!receipt?.id||!receipt.revoke)throw new Error('未收到确认');
          photo.receipt=receipt;
        }catch(error){
          reason=typeof error?.pause==='boolean'?error.message:'请检查网络后重试';
          if(error?.pause)break;
          continue;
        }
        // Never enqueue an acknowledged photo again, even if the local DB is
        // full. Its in-memory copy must retain the option to withdraw.
        received++;
        try{await NoelAlbum.keep(photo)}catch{photo.volatile=true}
        if(!persistent||photo.volatile)localOnlyThisVisit++;
        photos.push(photo);
      }
    }finally{
      saving=false;bag=[];
      selected=active()?items.filter(p=>!p.receipt):[];
      if(selected.length)renderReview();else discard();
      displayList();albumControls();
    }
    const missing=items.length-received;
    const parts=[];
    if(received)parts.push('已上传 '+received+' 张');
    if(missing)parts.push(missing+' 张未确认上传成功'+(selected.length?'，'+(reason||'可重新确认上传'):''));
    if(localOnlyThisVisit)parts.push(localOnlyThisVisit+' 张仅本次可在本机查看和撤回');
    else if(!missing)parts.push('已挂上 '+received+' 张照片');
    const summary=parts.join('。');
    status.textContent=summary;fitReview();
    if(!gallery.open)say(summary);
    if(received)NoelMusic.chime();
  }
  pick.onclick=e=>{
    if(!upToDate()||editingAlbum||saving||preparing||!gallery.open)return;
    if(!selected.length)return $('#images').click();
    // Fail closed on stale pages. Selection, cancellation, local storage,
    // background events and programmatic button clicks never trigger transfer.
    const rect=notice.getBoundingClientRect();
    if(!e.isTrusted||!canSend()||review.hidden||notice.hidden||
       !rect.height||
       getComputedStyle(notice).visibility!=='visible'||review.childElementCount!==selected.length||
       pick.textContent!=='确认上传（'+selected.length+'）')return;
    const bounds=gallery.getBoundingClientRect();
    if(rect.top<Math.max(0,bounds.top)-1||rect.bottom>Math.min(innerHeight,bounds.bottom)+1){
      notice.scrollIntoView({block:'nearest'});return;
    }
    saveSelected();
  };
  function endUndo(){
    clearTimeout(expiry);removed=[];undo.hidden=true;
  }
  window.addEventListener('pagehide',endUndo);
  clear.onclick=async()=>{
    if(editingAlbum||preparing||selected.length||saving||!gallery.open||!photos.length)return;
    editingAlbum=true;albumControls();
    try{
      const records=await NoelAlbum.clearForUndo();
      records.push(...photos.filter(photo=>photo.volatile));
      endUndo();
      photos=[];bag=[];current=null;
      $('#large').removeAttribute('src');$('#caption').textContent='';
      displayList();
      removed=records;
      status.textContent=records.some(p=>p.receipt)?'本机已清空，已上传的照片仍在后台':'';
      expiry=setTimeout(endUndo,8000);
    }catch(e){status.textContent=e.message}
    finally{editingAlbum=false;albumControls()}
  };
  if(undo)undo.onclick=async()=>{
    if(!removed.length||editingAlbum||saving||preparing||selected.length||!gallery.open)return;
    editingAlbum=true;clearTimeout(expiry);albumControls();
    try{
      await NoelAlbum.restore(removed.filter(photo=>!photo.volatile));
      photos=removed;endUndo();status.textContent='';displayList();
    }catch(e){status.textContent=e.message;expiry=setTimeout(endUndo,8000)}
    finally{editingAlbum=false;albumControls()}
  };
  function showPhoto(p,x=innerWidth/2,y=innerHeight/2){
    current=p;
    $('#undoUpload').hidden=!p.receipt;
    const frame=$('#large');
    // Reserve the image's final geometry before its first decoded frame.
    frame.width=p.width;frame.height=p.height;
    frame.style.setProperty('--photo-width',p.width+'px');
    frame.style.setProperty('--photo-ratio',String(p.width/p.height));
    frame.style.aspectRatio=p.width+' / '+p.height;
    frame.src=p.src;$('#caption').textContent=p.wish;
    $('#another').hidden=photos.length<2;
    card.style.setProperty('--x',x-innerWidth/2+'px');card.style.setProperty('--y',y-innerHeight/2+'px');
    if(!card.open)show('#photo');
    NoelMusic.chime();
  }
  scene.openPhoto=showPhoto;
  $('#undoUpload').onclick=async e=>{
    const p=current, b=e.currentTarget;
    if(!e.isTrusted||!p?.receipt||!card.open||b.disabled)return;
    b.disabled=true;
    try{
      await NoelDelivery.withdraw(p.receipt);
      delete p.receipt;
      if(current===p)b.hidden=true;
      if(!p.volatile)await NoelAlbum.forgetReceipt(p.id);
      say('撤回成功');
    }catch{say('暂时无法确认是否撤回，请稍后再试')}
    finally{b.disabled=false}
  };
  function drawOne(){
    if(!photos.length){say('先点「创建圣诞相册」，选几张照片吧');return}
    if(!bag.length){
      bag=photos.slice();
      for(let i=bag.length-1;i>0;i--){
        let j=Math.floor(Math.random()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]];
      }
      if(bag.length>1&&bag[bag.length-1]===current)bag.unshift(bag.pop());
    }
    showPhoto(bag.pop());
  }
  $('#random').onclick=()=>{close(gallery);drawOne()};
  const nextPhoto=step=>{
    if(photos.length>1)showPhoto(photos[(photos.indexOf(current)+step+photos.length)%photos.length]);
  };
  $('#another').onclick=()=>nextPhoto(1);
  let swipe;
  const image=$('#large');
  image.onpointerdown=e=>{
    if(e.pointerType==='touch'&&e.isPrimary)swipe={x:e.clientX,y:e.clientY,id:e.pointerId};
  };
  image.onpointercancel=()=>{swipe=null};
  image.onpointerup=e=>{
    if(!swipe||e.pointerId!==swipe.id)return;
    const dx=e.clientX-swipe.x,dy=e.clientY-swipe.y;swipe=null;
    if(Math.abs(dx)>38&&Math.abs(dx)>1.35*Math.abs(dy))nextPhoto(dx<0?1:-1);
  };
  $('#edit').onclick=()=>{$('#photoText').value=current.wish;show('#editDialog');$('#photoText').focus()};
  $('#update').onclick=async()=>{
    const text=$('#photoText').value.trim();
    if(!text)return say('写一句祝福再保存吧');
    const p=current;
    try{
      if(!p.volatile)await NoelAlbum.saveWish(p.id,text);
      p.wish=text;
      if(current===p)$('#caption').textContent=text;
      close($('#editDialog'));
    }catch(e){say(e.message)}
  };
  function label(button,icon,title){
    button.title=title;button.setAttribute('aria-label',title);
    button.querySelector('use').setAttribute('href','#'+icon);
  }
  function playback(state){
    playing=state;label(player,state?'pause':'sound',state?'暂停音乐':'播放音乐');
    player.setAttribute('aria-pressed',state);
  }
  const bellRecording=new Audio();
  bellRecording.loop=true;
  bellRecording.preload='none';
  let audioRequest=0;
  function stop(){
    audioRequest++;NoelMusic.pause();tune.pause();bellRecording.pause();playback(false);
  }
  function playError(){say(musicFile?'播放失败，请换一首音乐试试':'播放失败，请用支持音频的浏览器打开')}
  function mediaError(e){
    if(playing&&e.currentTarget.getAttribute('src')){stop();playError()}
  }
  tune.addEventListener('error',mediaError);
  bellRecording.addEventListener('error',mediaError);
  async function playBox(request){
    const Engine=window.AudioContext||window.webkitAudioContext;
    if(Engine&&Engine.prototype.createStereoPanner&&Engine.prototype.createConvolver){
      try{return await NoelMusic.play()}catch{NoelMusic.pause()}
    }
    // Same music-box performance for browsers without a Web Audio engine.
    if(request!==audioRequest)return;
    if(!bellRecording.src)bellRecording.src='assets/music-box.mp3';
    await bellRecording.play();
  }
  function setMusic(file){
    stop();
    if(musicFile)URL.revokeObjectURL(tune.src);
    musicFile=file;
    if(file){tune.src=URL.createObjectURL(file);tune.loop=true;tune.volume=.55}
    else tune.removeAttribute('src');
    $('#track').textContent=file?file.name:'平安夜 · 八音盒';
    $('#default').hidden=!file;
  }
  async function storeMusic(file){
    try{await NoelAlbum.saveMusic(file);setMusic(file);close($('#tunes'));say('已切换音乐，点右上角音符播放')}
    catch(e){say(e.message)}
  }
  player.onclick=async()=>{
    if(playing)return stop();
    const request=++audioRequest;
    try{
      if(musicFile)await tune.play();else await playBox(request);
      if(request===audioRequest)playback(true);
    }catch{if(request===audioRequest){stop();playError()}}
  };
  $('#choose').onclick=()=>show('#tunes');
  $('#upload').onclick=()=>$('#audio').click();
  $('#audio').onchange=e=>{
    const file=e.target.files[0];e.target.value='';
    if(file)storeMusic(file);
  };
  $('#default').onclick=()=>storeMusic(null);
  $('#full').onclick=async()=>{
    try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
    catch{say('当前浏览器不支持全屏')}
  };
  document.onfullscreenchange=()=>document.fullscreenElement?label($('#full'),'small','退出全屏'):label($('#full'),'screen','全屏');
  if(!document.fullscreenEnabled)$('#full').hidden=true;
  $('#write').onclick=()=>{$('#greetingInput').value=$('#message').textContent;show('#wish');$('#greetingInput').focus()};
  function applyMessage(){
    const message=$('#greetingInput').value.trim()||defaultGreeting;
    $('#message').textContent=message;scene.fitMessage();
    try{localStorage.setItem('aurora-solstice-2027-message',message)}catch{}
    close($('#wish'));
  }
  $('#apply').onclick=applyMessage;
  $('#greetingInput').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)applyMessage()};
  let postcardFile=null;
  const postImage=$('#postImage'),shareCard=$('#shareCard');
  function downloadPNG(url){
    const a=document.createElement('a');
    a.href=url;a.download='星夜来信.png';document.body.append(a);a.click();a.remove();
  }
  $('#saveCard').onclick=()=>downloadPNG(postImage.src);
  $('#postcard').addEventListener('close',()=>{
    postImage.removeAttribute('src');postcardFile=null;
  });
  shareCard.onclick=async()=>{
    if(!postcardFile)return;
    try{await navigator.share({files:[postcardFile]})}
    catch(e){if(e.name!=='AbortError')say('可以长按上方图片保存到相册')}
  };
  $('#download').onclick=async()=>{
    const phone=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0||innerWidth<=600;
    const button=$('#download');
    button.disabled=true;
    const editing=document.activeElement===$('#greetingInput')||window.visualViewport?.height<innerHeight*.82;
    $('#greetingInput').blur();applyMessage();
    try{
      if(phone&&editing)await new Promise(resolve=>setTimeout(resolve,350));
      await Promise.all([document.fonts.ready,$('#landscape').decode()]);
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
      const url=scene.save();
      if(!phone){downloadPNG(url);return}
      postImage.src=url;
      shareCard.hidden=true;
      show('#postcard');
      if(navigator.share&&navigator.canShare&&window.File){
        const bytes=atob(url.slice(url.indexOf(',')+1)),data=new Uint8Array(bytes.length);
        for(let i=0;i<bytes.length;i++)data[i]=bytes.charCodeAt(i);
        postcardFile=new File([data],'星夜来信.png',{type:'image/png'});
        shareCard.hidden=!navigator.canShare({files:[postcardFile]});
      }
    }catch{say('暂时无法生成贺卡，等画面加载完整后再试')}
    finally{button.disabled=false}
  };
  function pose(p){
    if(modal()){
      if(p==='fist'&&modal()===card)close(card);
      return;
    }
    if(p==='victory'&&scene.spread)drawOne();
    else if(p==='open')scatter(true);
    else if(p==='fist')scatter(false);
  }
  const cam=$('#camera');
  function cameraUI(active){
    monitor.hidden=!active;cam.setAttribute('aria-pressed',active);
    cam.querySelector('span').textContent=active?'关闭手势':'手势互动';
  }
  function stopHand(){NoelHand.stop();cameraUI(false)}
  cam.onclick=()=>monitor.hidden?show('#handInfo'):stopHand();
  $('#stopCam').onclick=stopHand;
  if(matchMedia('(pointer:coarse)').matches){
    $('#privacyNote').textContent='手势只在本机识别。若应用内无法打开摄像头，请用 Safari 或 Chrome 打开链接，也可直接用手指操作。';
  }
  $('#enable').onclick=async()=>{
    close($('#handInfo'));cameraUI(true);
    try{
      await NoelHand.start($('video'),pose,(dx,dy)=>{
        if(scene.spread&&!modal())scene.move(dx,dy);
      },(msg,status)=>{
        $('#tracking').textContent=msg;
        if(status==='stopped'){cameraUI(false);say(msg)}
      });
    }catch(e){if(e.name!=='AbortError'){cameraUI(false);say(e.message)}}
  };
  window.addEventListener('pagehide',()=>{stopHand();stop()});
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden&&navigator.maxTouchPoints>0){stopHand();stop()}
  });
  window.addEventListener('keydown',e=>{
    if(modal()||e.target.closest('button,input,textarea')||e.repeat)return;
    if(e.key===' '){e.preventDefault();shutter.click()}
    if(e.key==='ArrowRight'||e.key==='ArrowLeft')scene.move(e.key==='ArrowRight'?.042:-.042,0);
    if(e.key==='Enter'&&photos.length)drawOne();
  });
  try{
    $('#message').textContent=localStorage.getItem('aurora-solstice-2027-message')||defaultGreeting;
    scene.fitMessage();
  }catch{}
  NoelAlbum.load().then(data=>{
    persistent=data.persistent;
    const loaded=new Set(data.photos.map(p=>p.id));
    photos=data.photos.concat(photos.filter(p=>!loaded.has(p.id)));
    if(gallery.open){displayList();albumControls()}else updateScene();
    setMusic(data.music);
    if(!persistent&&status&&!status.textContent)status.textContent='当前浏览器无法长期保存本机相册和音乐';
  }).catch(e=>{setMusic(null);say(e.message)});
})();
