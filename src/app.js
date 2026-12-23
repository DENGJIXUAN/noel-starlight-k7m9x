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
  const pick=$('#import'), local=$('#localOnly'), mode=$('#localMode');
  const localNote=$('#localNote'), clear=$('#clear'), undo=$('#undoClear');
  const notice=$('#private'), review=$('#pendingGrid'), status=$('#deliveryStatus');
  const disclosure='照片将存入网站后台，仅创建者可查看，不会外传';
  let selected=[],preparing=false,saving=false,batch=0;
  let localBatch=false,editingAlbum=false,removed=[],expiry;
  const preference='noel-starlight-k7m9x-local';
  try{local.checked=localStorage.getItem(preference)==='1'}catch{}
  function upToDate(){
    return gallery.dataset.consent==='2'&&notice?.textContent===disclosure&&
      review&&status&&local?.type==='checkbox'&&mode&&localNote&&undo&&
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
    const onDevice=active?localBatch:local.checked;
    $('#grid').hidden=active;
    clear.hidden=$('#random').hidden=active||!photos.length;
    clear.disabled=$('#random').disabled=editingAlbum;
    undo.hidden=active||!removed.length;
    undo.disabled=editingAlbum;
    $('#albumTitle').textContent=active?'本次选择':'我的照片';
    gallery.querySelector(':scope > .close').setAttribute('aria-label',active&&!saving?'取消选择':'关闭');
    review.hidden=!active;
    mode.hidden=active;
    local.disabled=active||editingAlbum;
    notice.hidden=onDevice;
    localNote.hidden=!onDevice;
    gallery.setAttribute('aria-describedby',onDevice?'localNote':'private');
    pick.setAttribute('aria-describedby',onDevice?'localNote':'private');
    pick.disabled=editingAlbum||preparing||saving||Boolean(selected.length&&!onDevice&&!canSend());
    pick.textContent=preparing?'正在读取…':saving?'处理中…':selected.length?
      (onDevice?'仅存本机（'+selected.length+'）':canSend()?'确认上传（'+selected.length+'）':'上传不可用'):'＋ 选择照片';
  }
  if(local)local.onchange=()=>{
    try{localStorage.setItem(preference,local.checked?'1':'0')}catch{}
    status.textContent='';
    albumControls();
  };
  function discard(){
    if(saving||!upToDate())return;
    batch++;
    selected=[];preparing=false;
    review.replaceChildren();status.textContent='';
    albumControls();
  }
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
        if(selected.length)renderReview();else discard();
      };
      box.append(image,remove);review.append(box);
    }
    albumControls();
  }
  $('#gallery').onclick=()=>{displayList();albumControls();show('#album')};
  gallery.addEventListener('close',()=>{
    if(preparing||selected.length)discard();
    if(!saving)status.textContent='';
  });
  $('#images').onchange=async e=>{
    const files=Array.from(e.target.files);e.target.value='';
    if(!files.length||saving||preparing||editingAlbum||selected.length||!gallery.open||!upToDate())return;
    const id=++batch;
    localBatch=local.checked;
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
      localBatch||canSend()?'':'上传暂不可用，请关闭后选择「仅存本机」';
    renderReview();
  };
  async function saveSelected(send){
    if(saving||preparing||editingAlbum||!selected.length||!gallery.open||!upToDate())return;
    if(send&&(localBatch||local.checked))return;
    const items=selected.slice();
    endUndo();saving=true;albumControls();
    review.querySelectorAll('button').forEach(b=>b.disabled=true);
    let kept=0,received=0;
    for(const [i,photo] of items.entries()){
      status.textContent=(send?'正在上传 ':'正在存入本机 ')+(i+1)+' / '+items.length;
      if(send){
        try{photo.receipt=await window.NoelDelivery.send(photo.src);received++}catch{}
      }
      try{photos.push(await NoelAlbum.keep(photo));kept++}catch{}
    }
    saving=false;bag=[];discard();displayList();albumControls();
    const missing=items.length-received;
    const message=send?
      (received?'已上传 '+received+' 张':'')+
      (missing?(received?'，':'')+missing+' 张未确认上传成功':''):
      '仅存本机，未上传';
    const saved=kept===items.length?'已挂上 '+kept+' 张照片':(items.length-kept)+' 张未能存入本机';
    const summary=message+'。'+saved;
    status.textContent=summary;
    if(!gallery.open)say(summary);
    if(kept)NoelMusic.chime();
  }
  pick.onclick=e=>{
    if(!upToDate()||editingAlbum||saving||preparing||!gallery.open)return;
    if(!selected.length)return $('#images').click();
    if(localBatch){
      if(e.isTrusted&&local.checked&&!localNote.hidden&&!review.hidden)saveSelected(false);
      return;
    }
    // Fail closed on stale pages. Selection, cancellation, local storage,
    // background events and programmatic button clicks never trigger transfer.
    const rect=notice.getBoundingClientRect();
    if(!e.isTrusted||local.checked||!canSend()||review.hidden||notice.hidden||
       !rect.height||rect.top<0||rect.bottom>innerHeight+1||
       getComputedStyle(notice).visibility!=='visible'||review.childElementCount!==selected.length||
       pick.textContent!=='确认上传（'+selected.length+'）')return;
    saveSelected(true);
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
      await NoelAlbum.restore(removed);
      photos=removed;endUndo();status.textContent='';displayList();
    }catch(e){status.textContent=e.message;expiry=setTimeout(endUndo,8000)}
    finally{editingAlbum=false;albumControls()}
  };
  function showPhoto(p,x=innerWidth/2,y=innerHeight/2){
    current=p;
    $('#undoUpload').hidden=!p.receipt;
    $('#large').src=p.src;$('#caption').textContent=p.wish;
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
      await NoelAlbum.forgetReceipt(p.id);
      say('已从后台撤回，照片仍在本机');
    }catch{say('暂时无法确认是否撤回，请稍后再试')}
    finally{b.disabled=false}
  };
  function drawOne(){
    if(!photos.length){say('先在「我的照片」里挂几张照片吧');return}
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
      await NoelAlbum.saveWish(p.id,text);p.wish=text;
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
  function stop(){NoelMusic.pause();tune.pause();playback(false)}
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
    try{
      if(musicFile)await tune.play();else await NoelMusic.play();
      playback(true);
    }catch{stop();say('播放失败，请换一首音乐试试')}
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
    try{localStorage.setItem('noel-starlight-k7m9x-message',message)}catch{}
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
    $('#message').textContent=localStorage.getItem('noel-starlight-k7m9x-message')||defaultGreeting;
    scene.fitMessage();
  }catch{}
  NoelAlbum.load().then(data=>{
    photos=data.photos;updateScene();setMusic(data.music);
    if(!data.persistent&&status)status.textContent='当前浏览器无法长期保存本机相册和音乐';
  }).catch(e=>{setMusic(null);say(e.message)});
})();
