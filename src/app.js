'use strict';
(()=>{
  const gallery=$('#album'),card=$('#photo'),monitor=$('#monitor'),hint=$('#tip');
  const toast=$('#toast'),tune=new Audio(),player=$('#listen'),shutter=$('#scatter');
  const defaultGreeting=$('#message').textContent;
  let photos=[],bag=[],current=null,musicFile=null,playing=false,importing=false;
  let toastTimer,notice=false;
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
    $('#clear').hidden=$('#random').hidden=!photos.length;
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
      view.onclick=()=>{close(gallery);showPhoto(p)};
      remove.innerHTML='<svg><use href="#exit"/></svg>';remove.setAttribute('aria-label','移除照片');
      remove.className='close';
      remove.onclick=async()=>{
        try{
          await NoelAlbum.remove(p.id);
          photos=photos.filter(x=>x!==p);bag=bag.filter(x=>x!==p);displayList();
        }catch(e){say(e.message)}
      };
      box.append(view,remove);grid.append(box);
    }
  }
  $('#gallery').onclick=()=>{displayList();show('#album')};
  $('#import').onclick=()=>$('#images').click();
  $('#images').onchange=async e=>{
    const files=Array.from(e.target.files);e.target.value='';
    if(importing||!files.length)return;
    importing=true;
    const add=$('#import');add.disabled=$('#clear').disabled=true;
    let count=0,error='';
    for(const [i,file] of files.entries()){
      add.textContent='正在添加 '+(i+1)+'/'+files.length;
      try{photos.push(await NoelAlbum.add(file));count++}
      catch(e){error=e.message}
    }
    add.disabled=$('#clear').disabled=false;add.textContent='＋ 添加照片';importing=false;
    bag=[];displayList();
    if(error)return say((count?'已添加 '+count+' 张。':'')+error);
    close(gallery);say('已挂上 '+count+' 张照片，点照片就能看祝福');
    NoelMusic.chime();
  };
  $('#clear').onclick=()=>show('#ask');
  $('#confirm').onclick=async()=>{
    try{await NoelAlbum.clear();photos=[];bag=[];close($('#ask'));displayList()}
    catch(e){say(e.message)}
  };
  function showPhoto(p,x=innerWidth/2,y=innerHeight/2){
    current=p;
    $('#large').src=p.src;$('#caption').textContent=p.wish;
    $('#another').hidden=photos.length<2;
    card.style.setProperty('--x',x-innerWidth/2+'px');card.style.setProperty('--y',y-innerHeight/2+'px');
    if(!card.open)show('#photo');
    NoelMusic.chime();
  }
  scene.openPhoto=showPhoto;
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
    if(!data.persistent)$('#private').textContent='当前浏览器无法保存，刷新后照片和音乐会消失';
  }).catch(e=>{setMusic(null);say(e.message)});
})();
