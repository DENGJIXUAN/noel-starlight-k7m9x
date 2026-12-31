'use strict';
const $=s=>document.querySelector(s);
const scene=(()=>{
  const bg=$('#behind'),fg=$('#front'),star=$('#crown');
  let gl=$('#lights');
  const back=bg.getContext('2d'),ctx=fg.getContext('2d'),tree=constellation(gl,next=>{gl=next});
  const {sin,cos,PI,random,pow,abs,min,max,exp}=Math,tau=PI*2;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const touch=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0;
  let w,h,dpr,top,span,base,crown,R,angle=.5,speed=0,tilt=0,t=0,f=0,spread=false;
  let dragging=null,hover=null,footprints=[],album=[],still=false,vx=0,vy=0;
  const show=winterShow(back,ctx,glow,flare,reduce,touch);
  let clock=0,opening=false,mode=null,stopAt=0,yearPending=false;
  let lastTime=0,trail=[],slowFrames=0,lastRatio=0,lightRatio=1,drawCost=0,usingHands=false;
  const preview=$('#monitor');
  function sizeLights(){
    // Render the soft light layer at its own resolution. Keep fine linework,
    // photos, and lettering at the full device resolution.
    const limit=usingHands?680000:slowFrames>=16?950000:1750000;
    lightRatio=min(dpr,touch?1.65:1.35,Math.sqrt(limit/(w*h)));
    const pw=max(1,Math.round(w*lightRatio)),ph=max(1,Math.round(h*lightRatio));
    if(gl.width!==pw)gl.width=pw;
    if(gl.height!==ph)gl.height=ph;
  }
  function resize(){
    w=innerWidth;h=innerHeight;
    lastRatio=devicePixelRatio||1;
    dpr=min(lastRatio,touch?2:2.4,Math.sqrt((touch?1650000:4400000)/(w*h)));
    const portrait=w<=h;
    base=h*(h<610&&!portrait?.82:portrait?.8:.825);
    crown=h*(portrait?.274:.233);
    {
      const lowest=$('.dedication').getBoundingClientRect().bottom;
      const tools=$('nav').getBoundingClientRect().top;
      crown=max(crown,lowest+min(52,h*.058));
      const hint=$('.hint').getBoundingClientRect();
      const limit=hint.height&&w<=1040?hint.top:tools;
      base=max(crown+h*.14,min(base,limit-min(42,h*.05)));
    }
    span=max(65,min(base-crown-h*.042,w*1.027));
    crown+=(base-h*.042-crown-span)*.41;
    top=crown+min(.04*h,.064*span);
    base=top+span*1.028;
    R=min(span*.059,h*.034);
    sizeLights();
    for(const canvas of [bg,fg]){
      if(canvas.width!==Math.round(w*dpr))canvas.width=Math.round(w*dpr);
      if(canvas.height!==Math.round(h*dpr))canvas.height=Math.round(h*dpr);
    }
    fitMessage();
    Object.assign(star.style,{left:w/2+'px',top:crown+'px',width:max(48,2.5*R)+'px',height:max(48,2.5*R)+'px'});
  }
  function fitMessage(){
    const line=$('.dedication');
    line.style.transform='none';
    if(line.offsetWidth>w*.94)line.style.transform='scale('+w*.94/line.offsetWidth+')';
  }
  function glow(c,x,y,rx,ry,color,power=1){
    c.save();c.translate(x,y);c.scale(rx,ry);
    let g=c.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,'rgba('+color+','+power+')');g.addColorStop(.35,'rgba('+color+','+power*.42+')');g.addColorStop(1,'rgba('+color+',0)');
    c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
  }
  const snow=Array.from({length:900},(_,i)=>{
    const z=pow(random(),4);
    return {x:random(),y:random(),p:random()*tau,z,size:random()*(1.35+z*3)+.32,bright:.17+random()*.66};
  });
  function flare(c,x,y,r,len=1){
    c.beginPath();c.moveTo(x,y-len*r);
    for(let i=0;i<4;i++){
      const a=i*PI*.5,s=sin(a),u=cos(a);
      c.quadraticCurveTo(x+(s+u)*r*.062,y+(s-u)*r*.062,x+u*r,y+s*r*len);
    }
    c.fill();
  }
  // Browsers may restore a 2D context with the identity transform. Clear
  // the full backing bitmap, then map the logical scene to its actual size.
  function beginLayer(c){
    const target=c.canvas;
    c.setTransform(1,0,0,1,0,0);
    c.clearRect(0,0,target.width,target.height);
    c.globalAlpha=1;c.globalCompositeOperation='source-over';c.beginPath();
    c.setTransform(target.width/w,0,0,target.height/h,0,0);
  }
  function environment(){
    const c=back;
    beginLayer(c);
    window.AuroraLights?.paint(c,w,h,t,reduce,f);
    c.globalCompositeOperation='lighter';
    glow(c,w*.5,top+span*.645,span*(.63+f*.6),span*.75,'21,101,243',.28);
    glow(c,w*.5,base-.01*span,span*.95,span*.166,'41,137,255',.56*(1-f));
    glow(c,w*.5,base-.02*span,span*.48,span*.042,'104,211,255',.62*(1-f));
    if(f)glow(c,w*.5,h*.53,w*.44,h*.29,'86,95,231',f*.28);
    if(f<1){
      c.save();c.translate(w*.5,base);
      for(let j=0;j<7;j++){
        let rx=span*[.365,.451,.48,.524,.586,.698,.83][j],ry=rx*.104;
        c.strokeStyle=j%2?'#ffe0a4':'#a8deff';
        c.globalAlpha=(1-f)*[.46,.55,.78,.34,.5,.26,.2][j];c.lineWidth=j===2?1.4:.7;
        c.beginPath();c.ellipse(0,0,rx,ry,0,0,tau);c.stroke();
        for(let l=0;l<3;l++){
          c.globalAlpha=(1-f)*(.64-.047*j);c.lineWidth=1;
          const a=t*(j%2?.151:-.172)+l*2.0944+j*1.41;
          c.beginPath();c.ellipse(0,0,rx,ry,0,a-.33,a);c.stroke();
          c.fillStyle=j%2?'#ffe3a5':'#c2efff';flare(c,cos(a)*rx,sin(a)*ry,j%2?4:6);
        }
      }
      for(let i=0;i<480;i++){
        const r=(.33+snow[i].x*.51)*span,a=t*.046+i*2.39996;
        c.fillStyle=i%3?'#a5e7ff':'#ffce88';c.globalAlpha=(1-f)*(.55+.32*sin(snow[i].p+t));
        c.fillRect(r*cos(a),r*sin(a)*.105+snow[i].y*14-10,snow[i].size*1.18,.82);
      }
      c.restore();
    }
    // A soft snowfall at different depths, drifting in the same breeze.
    c.fillStyle='#e8f7ff';
    const count=min(snow.length,Math.floor(260+w*h/2800));
    for(let i=0;i<count;i++){
      const p=snow[i],x=p.x*(w+60)-30+sin(t*(.25+p.z*.24)+p.p)*(9+17*p.z);
      const y=(p.y*(h+30)+t*(9+40*p.z))%(h+30)-15;
      const size=p.size*pow(h/900,.32);
      c.globalAlpha=p.bright*(.75+.22*cos(p.p+t*.9))*(y<.2*h&&abs(x-w*.5)<w*.22?.4:1);
      if(p.z>.8)glow(c,x,y,size*1.78,size*1.78,'206,230,255',.68);
      else if(i%18===0){
        c.globalAlpha*=.72+.27*sin(t*1.8+p.p);
        flare(c,x,y,2+p.size*1.8,1.4);
      }else{
        c.beginPath();c.arc(x,y,size*.55,0,tau);c.fill();
      }
    }
    c.globalAlpha=1;
    // Shooting stars
    for(let i=0;i<2;i++){
      const u=(t+i*4.7+.3)%10;
      if(u>1.7)continue;
      const x=w*(i?.42:.94)-u*.198*w,y=h*(.052+u*.182);
      let tail=c.createLinearGradient(x,y,x+.099*w,y-.091*h);
      tail.addColorStop(0,'#ffecd7');tail.addColorStop(.28,'#9bdfff9e');tail.addColorStop(1,'#7abfff00');
      c.globalAlpha=sin(u/1.7*PI)*.9;
      c.beginPath();c.moveTo(x,y);c.lineTo(x+w*.099,y-h*.091);c.strokeStyle=tail;c.lineWidth=1;c.stroke();
      c.fillStyle='#fff9e2';flare(c,x,y,4);glow(c,x,y,9,9,'175,223,255',.95);
    }
    c.globalAlpha=1;
  }
  function trimmings(){
    if(f>.72)return;
    const c=ctx;
    c.save();
    c.globalCompositeOperation='lighter';
    // Individual spun-gold threads appear only on the near face.
    const opacity=(1-f/.72)**2;
    const steps=slowFrames>=16?175:275;
    for(let line=0;line<4;line++){
      let lastX,lastY,remaining=0;
      c.strokeStyle=line===0?'#fff2bd':'#ffbf52';c.lineWidth=line===0?1.22:.73;
      for(let i=0;i<=steps;i++){
        const u=i/steps,a=27.9*pow(u,.855)+.5,phi=a+angle;
        const z=cos(phi),r=.018+.465*u+(.002+.015*u)*sin(a*2+line*.89);
        const y=.022+.94*u+.015*sin(a*1.042+line*.7);
        const xx=w/2+sin(phi)*r*span*(1+.11*z*r),yy=top+span*(y+z*r*(.105+tilt));
        if(i&&z>-.14){
          if(!remaining){
            c.globalAlpha=opacity*(.13+max(0,z)*.47)*min(1,u*4+.1);
            c.beginPath();c.moveTo(lastX,lastY);remaining=4;
          }
          c.lineTo(xx,yy);
          if(!--remaining)c.stroke();
        }else if(remaining){c.stroke();remaining=0}
        lastX=xx;lastY=yy;
      }
      if(remaining)c.stroke();
    }
    c.restore();
    // Hanging ornaments on alternate branch tips.
    for(let i=0;i<53;i++){
      const u=.19+.755*pow((i+.5)/53,.72),a=i*2.399963+angle,z=cos(a);
      if(z<-.09)continue;
      const d=(.43+.035*sin(i*3.67))*u+.012;
      const x=w/2+span*d*sin(a)*(1+.11*z*d);
      const y=top+span*(u+z*d*(.105+tilt));
      const r=(.006+.0064*(sin(i*4.51)+1)/2)*span*(1+.1*z);
      const gold=i%4!==0;
      c.save();c.translate(x,y);c.globalAlpha=opacity*min(1,(z+.09)*3.8);
      glow(c,0,0,r*4.1,r*4.1,gold?'255,178,57':'110,201,255',.55);
      c.strokeStyle='#ffe3acb8';c.lineWidth=.72;c.beginPath();c.moveTo(0,0);c.lineTo(0,-r*3);c.stroke();
      if(i%3===1){
        c.fillStyle='#fff4c3';flare(c,0,0,r*1.13,1.33);
      }else{
        c.fillStyle='#ffe1a4';c.fillRect(-r*.26,-r*1.24,r*.52,.5*r);
        const g=c.createRadialGradient(-r*.34,-r*.42,0,-r*.16,-r*.19,r*1.28);
        g.addColorStop(0,'#fffcf5');g.addColorStop(.2,gold?'#ffe696':'#eaffff');
        g.addColorStop(.56,gold?'#f5a82d':'#72c6fd');g.addColorStop(.73,gold?'#b45d16':'#2454b0');
        g.addColorStop(1,gold?'#ffeda0':'#c1ecff');
        c.beginPath();c.arc(0,0,r,0,tau);c.fillStyle=g;c.fill();c.stroke();
        c.fillStyle='#fff';flare(c,-.38*r,-.45*r,r*.68);
      }
      c.restore();
    }
  }
  function topper(){
    const c=ctx;
    c.save();c.translate(w/2,crown);c.scale(R,R);c.globalAlpha=pow(1-f,3);
    glow(c,0,0,4.6,4.5,'255,166,61',.23);
    c.globalCompositeOperation='lighter';
    glow(c,0,0,2.28,2.28,'255,165,52',.62+.08*sin(t*1.73));
    glow(c,0,0,3.6,.065,'255,212,122',.86);
    glow(c,0,0,.074,2.01,'255,237,133',.92);
    for(let i=0;i<10;i++){
      c.rotate(PI*.2);
      c.fillStyle='#ffda7c';
      c.beginPath();c.moveTo(-.018,.32);c.lineTo(0,1.19+.22*sin(t*1.18+i*5));c.lineTo(.018,.32);c.fill();
    }
    c.globalCompositeOperation='source-over';
    const pts=Array.from({length:10},(_,i)=>[sin(i*PI*.2)*(i%2?.45:1.03),-cos(i*PI*.2)*(i%2?.45:1.03)]);
    for(let i=0;i<10;i++){
      const v=pts[i],b=pts[(i+1)%10],p=pts[2*Math.ceil(i/2)%10];
      const g=c.createLinearGradient(0,0,...p);g.addColorStop(0,'#fffde2');g.addColorStop(.55,i%2?'#ffcf57':'#fff8b8');g.addColorStop(1,i%2?'#f29229':'#ffda64');
      c.fillStyle=g;c.beginPath();c.moveTo(0,0);c.lineTo(...v);c.lineTo(...b);c.closePath();c.fill();
      c.strokeStyle='#fff5be';c.lineWidth=.022;c.stroke();
    }
    glow(c,0,0,.48,.48,'255,254,222',1);
    c.restore();
  }
  function effects(){
    ctx.save();ctx.globalCompositeOperation='lighter';
    trail=trail.filter(p=>t-p.start<.68);
    for(const p of trail){
      const u=(t-p.start)/.68;
      ctx.globalAlpha=(1-u)**2;
      ctx.fillStyle=p.tint;
      flare(ctx,p.x+p.v*u,p.y+u*21,p.r*(1-u),1.43);
    }
    ctx.restore();
  }
  function drawCards(){
    const k=f*f*(3-2*f),n=album.length;
    footprints=album.map((item,i)=>{
      const a=angle+2.39996*i,u=.242+.662*(i+.5)/n,dist=.44*u+.026,z=cos(a);
      const gy=(i*.618034+.2)%1,r=.24+.68*Math.sqrt((i+.65)/n);
      let x=w*.5+sin(a)*(span*dist*(1-k)+w*.416*k*r);
      let y=(top+span*(u+dist*z*(.105+tilt)))*(1-k)+k*h*(.535+.19*z*r+(.44+tilt)*(gy-.5)-.045*sin(a));
      const width=(max(touch?32:24,span*.066)*(1-k)+min(w*.16,max(touch?54:48,span*.132))*k)*(1+z*.21)*(hover===item?1.25:1);
      if(touch){
        x=max(width*.61,min(w-width*.61,x));
        y=max(crown+width*.48,min(base-width*.51,y));
      }
      return {x,y,width,height:width*1.23,z,item,rot:sin(i*445+1)*.136};
    }).sort((a,b)=>a.z-b.z);
    for(const {item,x,y,width:s,height:sy,z,rot} of footprints){
      if(!item.icon?.complete||!item.icon.naturalWidth)continue;
      ctx.save();ctx.translate(x,y);ctx.rotate(rot);
      ctx.globalAlpha=hover===item?1:.76+z*.21;
      ctx.shadowColor=hover===item?'#ffd062':'#7cbaff';ctx.shadowBlur=hover===item?28:9;
      ctx.fillStyle=hover===item?'#ffdd88':'#fff9eb';ctx.fillRect(-s/2,-sy/2,s,sy);ctx.shadowBlur=0;
      let pic=item.icon,side=min(pic.naturalWidth,pic.naturalHeight);
      ctx.drawImage(pic,(pic.naturalWidth-side)/2,(pic.naturalHeight-side)/2,side,side,-s*.447,-sy/2+s*.056,s*.894,s*.95);
      ctx.restore();
    }
  }
  function frame(now){
    requestAnimationFrame(frame);
    const elapsed=min(.18,max(0,(now-lastTime)*.001));
    const dt=min(.065,elapsed);
    if(now-lastTime<(still?60:usingHands?32:touch&&slowFrames>=16&&!dragging?29:12))return;
    lastTime=now;
    if(document.hidden)return;
    if(innerWidth<1||innerHeight<1)return;
    if(lastRatio!==(devicePixelRatio||1)||w!==innerWidth||h!==innerHeight)resize();
    if(usingHands!==!preview.hidden){
      usingHands=!preview.hidden;
      sizeLights();
    }
    if(slowFrames<16&&!still&&!usingHands){
      const late=dt>.021||drawCost>17;
      slowFrames=max(0,slowFrames+(late?2:-1));
      if(slowFrames>=16)sizeLights();
    }
    const started=performance.now();
    t+=dt*(reduce?.45:1);
    if(opening&&!still){
      if(!armed&&window.AuroraSky){
        stopAt=window.AuroraSky.start(mode,stopAt,reduce);
        armed=true;
      }
      if(armed||clock<stopAt)clock+=elapsed;
      else skyWait+=elapsed;
      if(clock>=stopAt&&(armed||!loadingSky||skyWait>=4))endShow();
    }
    const target=spread?1:0;
    const rate=spread?.588:.69;
    f+=max(-dt*rate,min(dt*rate,target-f));
    speed+=((hover||dragging||still||reduce?0:.137)-speed)*(1-exp(-dt*6));
    vx*=exp(-dt*8);vy*=exp(-dt*11);
    if(!still)angle+=dt*(speed+vx);
    tilt=max(-.19,min(.19,tilt*(dragging?1:exp(-dt*3.3))+vy*dt));
    environment();
    beginLayer(ctx);
    tree.render({w,h,dpr:lightRatio,top,span,base,t,clock,angle,tilt,f,spread,quiet:reduce,low:usingHands||slowFrames>=16},show.render);
    if(f<1){trimmings();topper()}
    window.AuroraGifts?.draw(ctx,{w,h,t,top,span,base,angle,tilt,f,reduce,touch});
    if(trail.length)effects();
    drawCards();
    if(opening&&armed)window.AuroraSky.draw(ctx,{w,h,base,crown,clock,low:usingHands||slowFrames>=16});
    drawCost=performance.now()-started;
  }
  function hit(x,y){
    const ordered=footprints.slice().reverse();
    const direct=ordered.find(a=>abs(x-a.x)<=a.width*.54+2&&abs(y-a.y)<=a.height*.54+2);
    if(direct||!touch)return direct;
    let best,limit=26;
    for(const p of ordered){
      const d=Math.hypot(x-p.x,y-p.y);
      if(d<limit){limit=d;best=p}
    }
    return best;
  }
  function stopHover(){hover=null;fg.style.cursor=''}
  let tapAction=null;
  fg.onpointerdown=e=>{
    if(e.button!==0||dragging)return;
    tapAction=null;
    fg.setPointerCapture(e.pointerId);
    dragging={x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,len:0,id:e.pointerId,
      threshold:e.pointerType==='touch'?10:5,charm:(window.AuroraGifts?.hit(e.clientX,e.clientY)??-1),photo:hit(e.clientX,e.clientY)};
    vx=vy=0;
  };
  fg.onpointermove=e=>{
    if(!reduce&&trail.length<76)trail.push({x:e.clientX,y:e.clientY,start:t,v:random()*24-12,r:random()*3.6+1.1,tint:random()>.5?'#ffc579':'#d5fcff'});
    if(!dragging){
      hover=hit(e.clientX,e.clientY)?.item||null;fg.style.cursor=hover||(window.AuroraGifts?.hit(e.clientX,e.clientY)??-1)>=0?'pointer':'';return
    }
    if(e.pointerId!==dragging.id)return;
    const dx=e.clientX-dragging.x,dy=e.clientY-dragging.y;
    dragging.len=max(dragging.len,Math.hypot(e.clientX-dragging.sx,e.clientY-dragging.sy));
    if(dragging.len>=dragging.threshold){
      dragging.x=e.clientX;dragging.y=e.clientY;
      stopHover();vx+=dx/min(w,span*2)*59;vy+=dy/h*12;
    }
  };
  fg.onpointerup=e=>{
    if(!dragging||dragging.id!==e.pointerId)return;
    if(dragging.len<dragging.threshold){
      const target=dragging.photo||hit(e.clientX,e.clientY);
      const charm=dragging.charm;
      if(target)tapAction=()=>api.openPhoto?.(target.item,target.x,target.y);
      else if(charm>=0&&f<.1)tapAction=()=>window.openAuroraLetter?.(charm+1);
    }
    dragging=null;
  };
  // A touch generates a click after pointerup. Resolve it on the scene first
  // so that it cannot also turn a page or dismiss the newly opened card.
  fg.onclick=()=>{
    const open=tapAction;tapAction=null;
    if(open&&!document.querySelector('dialog[open]'))open();
  };
  fg.onlostpointercapture=fg.onpointercancel=e=>{if(e.pointerId===dragging?.id)dragging=null};
  fg.onpointerleave=stopHover;
  // Recover a single interrupted static asset without replaying the early fireworks.
  let loadingSky=false, armed=false, skyWait=0;
  function prepareSky(){
    if(window.AuroraSky||loadingSky)return;
    const entry=document.querySelector('script[src^="src/sky-writing.js"]');
    if(!entry)return;
    const retry=document.createElement('script');
    const url=new URL(entry.src);
    url.searchParams.set('retry','1');
    loadingSky=true;retry.src=url.href;
    retry.onload=retry.onerror=()=>{loadingSky=false;retry.remove()};
    document.head.appendChild(retry);
  }
  prepareSky();
  function endShow(){
    show.clear();window.AuroraSky?.cancel();
    opening=false;mode=null;
    document.body.classList.remove('sparkling');
    if(yearPending){yearPending=false;celebrate('year')}
  }
  function celebrate(type){
    // A second tap never rewinds the current launch. At midnight finish the
    // current signature first, then give the New Year its own turn.
    if(opening){
      if(type==='year'&&mode==='name')yearPending=true;
      return;
    }
    mode=type;opening=true;clock=0;
    const ordinaryEnd=show.launch({t:0,w,h,crown});
    stopAt=ordinaryEnd;
    armed=false;skyWait=0;
    prepareSky();
    window.NoelMusic?.chime();
    document.body.classList.add('sparkling');
  }
  star.onclick=()=>celebrate('name');
  const api={
    celebrate,
    get spread(){return spread},
    move(dx,dy){vx=max(-6,min(6,vx+dx*85));vy+=dy*15},
    toggle(on){spread=on;document.body.classList.toggle('galaxy',on);star.hidden=on;stopHover()},
    reset(){stopHover();still=false},
    hold(){still=true},
    photos(items){album=items.slice();stopHover()},
    fitMessage,
    save(){
      const out=document.createElement('canvas');out.width=fg.width;out.height=fg.height;
      const c=out.getContext('2d');c.scale(dpr,dpr);
      const image=$('#landscape');
      c.drawImage(image,0,0,w,h);
      c.globalCompositeOperation='screen';c.drawImage(bg,0,0,w,h);c.drawImage(gl,0,0,w,h);
      c.globalCompositeOperation='source-over';c.drawImage(fg,0,0,w,h);
      c.textAlign='center';c.textBaseline='middle';c.fillStyle='#ffefcc';c.shadowColor='#ffb3497f';c.shadowBlur=15;
      for(let elem of [$('h1'),$('#message')]){
        let css=getComputedStyle(elem),box=elem.getBoundingClientRect();
        c.font=css.fontSize+' '+css.fontFamily;c.letterSpacing=css.letterSpacing==='normal'?'0px':css.letterSpacing;
        c.fillText(elem.textContent,w/2,box.top+box.height*(elem=== $('h1')?.59:.52),w*.93);
      }
      const url=out.toDataURL('image/png');
      out.width=out.height=1;
      if(url==='data:,')throw new Error('没有生成贺卡');
      return url;
    }
  };
  let pending=0;
  function layout(){
    cancelAnimationFrame(pending);
    pending=requestAnimationFrame(resize);
  }
  resize();window.addEventListener('resize',layout);document.fonts.ready.then(layout);
  for(const layer of [bg,fg])layer.addEventListener('contextrestored',layout);
  document.addEventListener('visibilitychange',()=>{lastTime=performance.now();if(!document.hidden)layout()});
  window.addEventListener('pageshow',layout);
  window.addEventListener('orientationchange',()=>{dragging=null;setTimeout(layout,260)});
  requestAnimationFrame(frame);
  return api;
})();
