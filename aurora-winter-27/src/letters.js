(() => {
  'use strict';
  const notes = [
    ['Aurora，圣诞快乐！','本想往信封里装一点雪，又怕它化了，干脆送你整片夜空。点一点树顶的星星，猜猜我把你的名字藏在哪儿了？','With love, this Christmas'],
    ['一只装着好梦的红盒子','Aurora，愿你睡前想到的，都是今天的小好事。再给明天留一件，让你一睁眼就有盼头。','Sweet dreams'],
    ['送你一小片极光','Aurora，这片天是照着你的名字调的颜色。愿你有一天站在真的极光下。到时候，我想帮你暖手，再给你拍张照。','Your northern lights'],
    ['金色盒子里，藏着明年','送给 Aurora 一整年的好运。小小的那份用在赶车和抽签上，最大的那份，留给你最想做成的那件事。','A little luck for 2027'],
    ['有颗心，想对你说','Aurora，就算今天什么也没做完，也可以安心休息。希望你一直都知道，平平常常的你，也很值得被喜欢。','Just as you are'],
    ['这颗星，归你啦','如果有一天找不到方向，Aurora，先坐下来看看星星。愿你走得快的时候有风，走得慢的时候有好风景。','Follow your own star'],
    ['把第一个字母挂上树梢','A 是 Aurora 的开头。新的一年，想把好多第一次都留给你。第一束花，第一趟旅行，还有第一声忍不住的笑。','A new beginning'],
    ['新年快乐，Aurora！','新年的第一场烟花，想让你先看。愿 2027 年，我们见面的日子比互相想念的日子还多，开心的事多到记不清。','Happy New Year, Aurora']
  ];
  const box=$('#letters'), n=notes.length;
  let index=0;
  function fill(i){
    index=(i+n)%n;
    const [title,text,sign]=notes[index];
    $('#cardTitle').textContent=title;
    $('#cardText').textContent=index===7&&Date.now()<midnight?text.replace('新年的第一场烟花，想让你先看。','想和你一起倒数，等新年的第一场烟花。'):text;
    box.querySelector('.signature').textContent=sign;
    $('#leafNo').textContent=String(index+1).padStart(2,'0')+'  /  0'+n;
    box.querySelector('.postmark span').textContent=index===7?'JAN':'NOËL';
    box.querySelector('.postmark span:last-child').textContent=index===7?'2027':'2026';
    if(box.open)window.paintLetter?.(index);
    box.scrollTop=0;
  }
  function flip(d){
    fill(index+d);
    try{
      if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
        box.querySelector('.inside').animate([{opacity:.15,transform:'translateX('+(d*10)+'px)'},{opacity:1,transform:'translateX(0)'}],{duration:360,easing:'ease-out'});
    }catch{}
  }
  window.openAuroraLetter = (i=0) => {
    if(document.querySelector('dialog[open]'))return;
    fill(i);
    const env=$('#letterbox').getBoundingClientRect();
    box.style.setProperty('--entry-x',i?'0px':(env.left+env.width/2-innerWidth/2)+'px');
    box.style.setProperty('--entry-y',i?'35px':(env.top+env.height/2-innerHeight/2)+'px');
    box.showModal();scene.hold();
    window.paintLetter?.(index);
    window.NoelMusic?.chime();
  };
  $('#letterbox').onclick=()=>openAuroraLetter();
  $('#nextLeaf').onclick=()=>flip(1);
  $('#backLeaf').onclick=()=>flip(-1);
  box.addEventListener('keydown',e=>{
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();flip(e.key==='ArrowRight'?1:-1)}
  });
  let swipe;
  box.addEventListener('pointerdown',e=>{
    swipe=e.pointerType==='touch'&&e.isPrimary&&!e.target.closest('button')?{x:e.clientX,y:e.clientY,id:e.pointerId}:null;
  });
  box.addEventListener('pointercancel',()=>swipe=null);
  box.addEventListener('pointerup',e=>{
    if(swipe&&swipe.id===e.pointerId){
      const dx=e.clientX-swipe.x,dy=e.clientY-swipe.y;
      if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.3)flip(dx<0?1:-1);
    }
    swipe=null;
  });
  const midnight = Date.parse('2027-01-01T00:00:00+08:00'), clock=$('#clockText');
  const face=$('#midnight'), lastTen=$('#lastTen'), digit=lastTen.querySelector('span');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const two=x=>String(x).padStart(2,'0');
  let waiting=false, canCelebrate=Date.now()<midnight, timer=0;
  function tick(){
    clearTimeout(timer);
    const diff=midnight-Date.now();
    const seconds=Math.max(0,Math.ceil(diff/1000));
    const days=Math.floor(seconds/86400);
    const stamp=(days?days+'天 ':'')+two(Math.floor(seconds/3600)%24)+':'+two(Math.floor(seconds/60)%60)+':'+two(seconds%60);
    const current=diff>0?stamp:'新年快乐';
    if(clock.textContent!==current){
      clock.textContent=current;
      face.title=diff>0?'距离北京时间 2027 年元旦还有 '+stamp+'，点亮跨年烟花':'Aurora，新年快乐！点亮跨年烟花';
    }
    if(diff<=0&&canCelebrate){
      canCelebrate=false;
      waiting=true;
    }
    const visible=!document.hidden&&!document.querySelector('dialog[open]');
    const count=visible&&seconds>0&&seconds<=10;
    lastTen.hidden=!count;
    if(count&&digit.textContent!==String(seconds)){
      digit.textContent=String(seconds);
      if(!reduced.matches&&digit.animate)digit.animate([
        {opacity:.8,transform:'scale(.91)'},{opacity:1,transform:'scale(1.06)',offset:.35},{opacity:1,transform:'scale(1)'}
      ],{duration:540,easing:'ease-out'});
    }
    if(waiting&&visible){
      waiting=false;
      if(diff>-3600000)scene.celebrate('year',true);
    }
    if(diff>0&&!document.hidden)timer=setTimeout(tick,Math.min(1000,Math.max(22,diff-(seconds-1)*1000+8)));
  }
  face.onclick=()=>scene.celebrate('year',true);
  document.addEventListener('visibilitychange',tick);
  window.addEventListener('pageshow',tick);
  window.addEventListener('pagehide',()=>clearTimeout(timer));
  for(const dialog of document.querySelectorAll('dialog')){
    dialog.addEventListener('close',()=>setTimeout(tick,0));
  }
  tick();
})();
