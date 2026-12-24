// Lake fireworks and the foreground of the rotating star field.
// All coordinates in the choreography are relative so a phone can turn mid-show.
function winterShow(back,front,glow,flare,quiet,touch){
  const TAU=Math.PI*2, {abs,sin,cos,sqrt,exp,pow,min,max}=Math;
  const limit=x=>min(1,max(0,x));
  const smooth=x=>{x=limit(x);return x*x*(3-2*x)};
  function seeded(seed){
    return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
  }
  const random=seeded(25311);
  const ink=['83,162,255','146,227,255','213,245,255','139,154,255','255,176,66','255,221,146',
    '255,117,38','75,238,255','255,250,223','255,60,91','255,115,177','185,117,255','65,255,193',
    '66,126,255','255,92,21','255,187,226'];
  const rgba=(i,a)=>'rgba('+ink[i]+','+a+')';
  const palette=[[4,5,6,8],[7,1,12,8],[9,10,5,15],[11,3,10,2],[4,5,9,8],[12,7,2,5]];
  let sky=[],iteration=0,firstLight=-100;
  function launch({t,w,h,crown}){
    const phone=w<h;
    firstLight=t;
    const roll=seeded(20261225+(iteration++)*1301);
    // Delay to burst, position, radius, palette and type.
    // The same two shores launch the display, in staggered phrases.
    const score=phone?[
      [0,.5,crown/h,.175,0,0],
      [.60,.205,.37,.334,1,1],[.93,.82,.315,.345,2,0],
      [1.50,.18,.56,.258,3,2],[1.75,.89,.515,.238,5,2],
      [2.25,.255,.354,.405,4,3],[2.57,.83,.43,.39,1,1],
      [3.40,.12,.38,.36,2,0],[3.57,.9,.37,.36,3,0],
      [3.92,.50,.36,.51,0,3],
      [4.37,.08,.49,.251,5,2],[4.56,.93,.468,.272,4,2]
    ]:[
      [0,.5,crown/h,.165,0,0],
      [.57,.235,.353,.240,1,1],[.87,.785,.319,.235,2,0],
      [1.26,.11,.49,.135,3,2],[1.46,.901,.477,.134,5,2],
      [1.86,.312,.42,.174,2,0],[2.12,.703,.435,.206,1,1],
      [2.48,.18,.34,.293,0,3],[2.73,.833,.36,.290,4,3],
      [3.28,.095,.555,.158,1,2],[3.46,.925,.547,.172,2,2],
      [3.71,.295,.293,.214,3,1],[3.83,.702,.292,.223,5,1],
      [4.04,.5,.363,.334,0,3],
      [4.29,.137,.406,.221,4,0],[4.48,.861,.401,.243,0,0],
      [4.69,.344,.525,.124,2,2],[4.78,.67,.518,.123,1,2]
    ];
    sky=sky.filter(s=>s.at<t&&s.at+2.4>t&&!s.stop);
    for(const s of sky)s.stop=t+.52;
    for(let j=0;j<score.length;j++){
      let [at,x,y,r,pal,kind]=score[j];
      if(quiet&&j>2)break;
      if(iteration%2===0&&j>0)x=1-x;
      if(iteration>1&&pal!==0&&pal!==4)pal=[1,2,5,3][(iteration+j)%4];
      const hues=palette[pal],willow=kind===3;
      const parts=[],count=(j===0?76:willow?203:kind===2?114:166);
      const az=roll()*TAU;
      for(let i=0;i<count;i++){
        const theta=az+i*2.399963+roll()*.087;
        const ring=kind===1&&i%3===2, inner=i%7===1;
        const z=ring?0:1-2*(i+.5)/count;
        const distance=(inner?.43:1)*sqrt(1-z*z)*(ring?1.08:willow?.68+.52*roll():.84+.21*roll());
        const a=ring?az+TAU*i/count:theta;
        const tint=hues[inner?2:roll()<.54?0:roll()<.85?1:2];
        parts.push({
          dx:distance*cos(a), dy:distance*sin(a)*(ring?.44:1)+(ring?.37*cos(a):0),
          tint,hot:ring?8:inner?hues[1]:roll()<.25?hues[3]:tint,
          thickness:.65+roll()*.92, speed:willow?1.67+roll()*.55:1.98+roll()*.75,
          duration:(willow?2.14:kind===2?1.23:1.68)*(.71+.55*roll()),
          gravity:(willow?.26:.192)*(.71+roll()*.53),shine:roll()*TAU,
          breeze:.028+roll()*.052,
          stream:willow||i%4!==0
        });
      }
      sky.push({at:t+at,x,y,r,kind,hues,parts,delay:min(.85,.36+at*.19),
        foot:x<.5?.23+roll()*.084:.684+roll()*.094,
        curve:(roll()-.5)*.088,life:willow?2.83:2.05});
    }
  }
  function firelight(S,emit,gpu){
    const {w,h,t,f}=S,phone=w<h,scale=phone?w:h,unit=pow(scale/770,.43);
    if(f>.65){sky=[];return}
    sky=sky.filter(e=>t<e.at+e.life&&(!e.stop||e.stop>t));
    if(!sky.length)return;
    const c=back,weight=(1-smooth(f*1.8))*(quiet?.55:1);
    c.save();c.globalCompositeOperation='lighter';
    if(!quiet){
      const phase=t-firstLight;
      for(const side of [-1,1]){
        fan(c,emit,w,h,side,phase-1.48,weight*.77,unit,false);
        fan(c,emit,w,h,side,phase-3.98,weight,unit,true);
      }
    }
    for(const e of sky){
      const age=t-e.at, fade=weight*(e.stop?limit((e.stop-t)/.52):1);
      if(age < -e.delay||fade<.01)continue;
      const x=w*e.x,y=h*e.y,r=e.r*scale;
      const color=e.hues[0],willow=e.kind===3;
      // Ascending comets leave short, wavering golden tails.
      if(age<.21&&e.delay>.36){
        const u=1+age/e.delay;
        let lastX,lastY;
        for(let i=0;i<42;i++){
          let q=u-i*.009;
          if(q<0||q>1)continue;
          const xx=w*(e.foot+(e.x-e.foot)*q+sin(q*Math.PI)*e.curve);
          const yy=h*(.81-(.81-e.y)*q*(1.34-.34*q));
          const a=(1-i/42)**1.4*fade;
          if(i===0){
            emit(xx,yy,unit*4.6,a*1.6,5,1);
            emit(xx,yy,unit*35,.38*a,6,2);
          }else if(lastX!==undefined){
            c.globalAlpha=a;c.strokeStyle=i<10?'#ffeab1':'#ffae55';c.lineWidth=max(.55,unit*(1.6-i*.035));
            c.beginPath();c.moveTo(lastX,lastY);c.lineTo(xx,yy);c.stroke();
          }
          const side=(i*.19)*sin(i*157+q*10);
          emit(xx+side,yy,1.75*unit,a,4,0);
          lastX=xx;lastY=yy;
        }
      }
      if(age<0)continue;
      const flash=exp(-age*6.65),falloff=limit(1-age/e.life);
      const veil=fade*falloff,ignition=.05+.95*smooth(age*4.7);
      c.globalAlpha=veil;
      glow(c,x,y,r*(.72+age*.46),r*(.64+age*.51),ink[color],.28+flash*.5);
      glow(c,x,y,r*.51,r*.51,ink[e.hues[1]],.22);
      if(flash>.01){
        glow(c,x,y,r*.37,r*.37,ink[5],.93*flash);
        glow(c,x,y,r*.76,r*.021,ink[8],.79*flash);
        emit(x,y,max(1,r*.105*flash),1.4*veil,8,1);
      }
      // Colored light shimmering across water below each shell.
      const water=veil*(.37+flash*.58);
      glow(c,x,.836*h,r*.8,h*.065,ink[color],water*.58);
      for(let i=0;i<65;i++){
        const d=i/65;
        c.globalAlpha=water*(.36+.29*sin(i*4+t*3))*(1-d*.8);
        c.fillStyle=rgba(i%3?color:e.hues[1],1);
        c.fillRect(x+sin(i*137.55)*r*.18+cos(i*43+t*2)*6-r*.07*(1-d),h*(.807+.18*d),r*(.03+.22*(1-d)*abs(cos(i*.35))),.55+unit*.42);
      }
      // Each burning fragment follows its own drag and gravity curve.
      const stride=gpu?1:2;
      const samples=gpu?(touch?14:20):6;
      const skyFloor=h*.799;
      // Short-lived secondary stars fill the inner crown of each shell.
      const core=fade*smooth(age*6)*smooth((1.37-age)*1.4);
      if(core>.01){
        const k=1-exp(-2.9*age);
        const count=touch?120:240;
        for(let i=0;i<count;i++){
          const q=dust[i],l=r*(.14+.63*q.phase)*k;
          const xx=x+l*q.dx,yy=y+l*q.dy+r*.13*age*age;
          const shine=core*(.42+.41*sin(q.s+age*14));
          const tint=i%3===0?5:e.hues[i%2];
          emit(xx,yy,unit*(.65+q.size*1.36),shine,tint,i%23===0?1:0);
        }
      }
      for(let n=0;n<e.parts.length;n+=stride){
        const p=e.parts[n];
        if(age>p.duration+.34)continue;
        const live=limit(1-age/p.duration),a=fade*smooth(live*2.5);
        const k=1-exp(-age*p.speed);
        const breeze=p.breeze*age*age;
        const xx=x+r*(p.dx*k+breeze),yy=y+r*(p.dy*k+p.gravity*age*age);
        const blink=.78+.22*sin(p.shine+age*13);
        const width=unit*p.thickness*(.58+.42*ignition);
        let cover=1;
        if(abs(xx/w-.5)<(phone?.4:.18)&&yy<h*.205)cover=.12+.88*smooth((yy/h-.127)/.078);
        const ground=limit((skyFloor-yy)/(h*.11));
        const bright=a*cover*blink*ground*ignition;
        if(bright>.016){
          emit(xx,yy,2.33*width,bright*1.5,p.hot,0);
          if(n%5===0)emit(xx,yy,width*3.24,bright*1.15,p.hot,1);
          if(gpu||n%3===0)emit(xx,yy,width*16,bright*.214,p.tint,2);
        }
        if(!p.stream)continue;
        const tail=min(age,willow?.63+age*.123:.415+age*.125);
        const q=max(0,age-tail),b=1-exp(-q*p.speed);
        const oldX=x+r*(p.dx*b+p.breeze*q*q),oldY=y+r*(p.dy*b+p.gravity*q*q);
        if(bright>.02&&n%3!==0){
          c.strokeStyle=rgba(willow?4:p.tint,1);
          c.globalAlpha=bright*(willow?.51:.59)*min(1,age*3.15)*smooth((1.6-age)*1.7);
          c.lineWidth=max(.65,width*.93);
          c.beginPath();c.moveTo(oldX,oldY);
          const mid=(age+q)*.5, bm=1-exp(-mid*p.speed);
          c.quadraticCurveTo(2*(x+r*(p.dx*bm+p.breeze*mid*mid))-.5*(oldX+xx),2*(y+r*(p.dy*bm+p.gravity*mid*mid))-.5*(oldY+yy),xx,yy);
          c.stroke();
        }
        for(let j=1;j<=samples;j++){
          const fract=(j+.31*sin(j*43+n*337))/samples;
          const dt=tail*fract,dt0=max(0,age-dt),ph=1-exp(-dt0*p.speed);
          const twinkle=sin(n*54+j*128+age*4.6);
          const alpha=fade*cover*(1-fract*.91)*smooth((1-dt0/p.duration)*1.95)*(.57+.41*twinkle)*ignition;
          if(alpha<.022)continue;
          const drift=dt*unit*(6+age*4);
          const dx=x+r*(p.dx*ph+p.breeze*dt0*dt0)+drift*sin(j*53+n);
          const dy=y+r*(p.dy*ph+p.gravity*dt0*dt0)+drift*cos(j*253+n*83);
          if(dy>skyFloor)continue;
          const sparkle=twinkle>.935&&j%3===0;
          emit(dx,dy,width*(sparkle?2.7:1.53),alpha*limit((skyFloor-dy)/(.107*h))*(willow?1.48:1.24),sparkle?8:(willow&&fract>.35?4:p.tint),sparkle?1:0);
        }
      }
    }
    c.restore();
  }

  function fan(c,emit,w,h,side,elapsed,weight,unit,finale){
    if(elapsed<0||elapsed>1.88)return;
    const portrait=w<h;
    const origin=w*(.5+side*(portrait?.402:.235));
    const height=min(h*.289,w*.33)*(finale?1:.69);
    const floor=h*.793, beams=finale?9:6;
    for(let n=0;n<beams;n++){
      const s=n/(beams-1)-.5;
      const u=elapsed-(n%3)*.075-Math.abs(s)*.19;
      if(u<=0||u>1.46)continue;
      const alpha=smooth(1.5-u*1.25)*weight;
      const width=(s*1.65+.086)*height*side;
      const lift=height*(1.02-.87*s*s)*(n%2?.72:1);
      const hue=n%3===1?5:4;
      let lastX,lastY;
      for(let j=0;j<43;j++){
        const q=u-j*.018;
        if(q<0)break;
        const k=1-exp(-2*q);
        const x=origin+width*k, y=floor-lift*(1.16*k-.23*q*q);
        const a=alpha*(1-j/43)*smooth(1.45-q);
        if(j===0){
          emit(x,y,unit*3,a,5,1);
          emit(x,y,unit*24,a*.22,6,2);
        }else{
          c.globalAlpha=a*.75;c.strokeStyle='#ffc065';c.lineWidth=max(.54,1.4*unit*(1-j/46));
          c.beginPath();c.moveTo(lastX,lastY);c.lineTo(x,y);c.stroke();
        }
        const sc=unit*(.5+j*.3);
        emit(x+sc*sin(n*3+j*21),y+sc*cos(n+j*71),unit*(j%4?1.5:2.8),a*1.3,hue,j%7===0?1:0);
        lastX=x;lastY=y;
      }
    }
    c.globalAlpha=weight*smooth((1.23-elapsed)*1.65);
    glow(c,origin,floor,height*.4,height*.14,ink[4],.66);
  }

  // Reusable hand-cut ice crystals, seen at varying depths.
  const shards=Array.from({length:4},(_,i)=>{
    const c=document.createElement('canvas');c.width=c.height=112;
    const g=c.getContext('2d');g.translate(56,56);
    g.lineCap='round';g.strokeStyle=i%2?'#ffe2a4':'#d2f4ff';g.lineWidth=2.35;
    g.shadowColor=i%2?'#ffbd61':'#65baff';g.shadowBlur=6;
    for(let j=0;j<6;j++){
      g.beginPath();g.moveTo(0,0);g.lineTo(0,45);
      for(const k of [-1,1]){
        g.moveTo(0,27);g.lineTo(k*10,36);
        g.moveTo(0,18);g.lineTo(k*9,25);
        if(i>1){g.moveTo(0,11);g.lineTo(k*9,15.5);g.lineTo(k*11,6)}
        else{g.moveTo(0,9);g.lineTo(k*10,6)}
      }
      g.stroke();g.rotate(TAU/6);
    }
    g.fillStyle='#fffef7';flare(g,0,0,7);
    return c;
  });
  const dust=Array.from({length:740},(_,i)=>{
    const theta=random()*TAU;
    return {dx:cos(theta),dy:sin(theta),phase:random(),delay:random()*.36,angle:theta,
      hue:[8,5,4,1,2,7,11,2][i%8],size:random(),s:random()*TAU};
  });
  function passage(S,emit,gpu){
    const {w,h,t,f}=S;
    const u=limit((f-.105)/.895);
    const mood=sin(Math.PI*u)**2;
    const x=w*.5,y=h*.535,unit=pow(min(w,h)/760,.53);
    if(!(mood>.001)||quiet)return;
    const c=front;
    c.save();c.globalCompositeOperation='lighter';
    // Expanding wave of light and the crest of the corona.
    const energy=exp(-(((u-.26)/.135)**2));
    glow(c,x,y,w*(.25+.22*u),h*.23,'255,164,61',energy*.29);
    glow(c,x,y,w*.365,h*.009,'255,220,162',energy*.55);
    glow(c,x,y,w*.38,h*.082,'114,216,255',mood*.165);
    for(let j=0;j<3;j++){
      const progress=limit((u-.096-j*.044)*1.44);
      if(progress<=0||progress>=1)continue;
      const fade=sin(progress*Math.PI)**1.5;
      c.save();c.translate(x,y);c.rotate(-.21+j*.08);
      c.scale(w*progress*.82,h*progress*(.506-j*.065));
      c.lineWidth=(j===1?2:1)/max(1,progress*h);
      c.strokeStyle=j===1?'#ffdc99':'#6edaff';c.globalAlpha=fade*.46;
      for(let i=0;i<4;i++){
        const a=i*TAU/4+j*1.57+progress*1.6;
        c.beginPath();c.arc(0,0,1,a,a+1.15);c.stroke();
      }
      c.restore();
    }
    // Star paths accelerate as they pass the lens. A handful of parcels follow
    // the same trajectories so the transition continues beyond the viewport.
    for(let i=0;i<(touch?400:710);i++){
      const p=dust[i],a=limit((u-.46*p.delay)*(.95+p.phase*.65));
      if(a===0||a>=.97)continue;
      const z=.28+.69*(1-a);
      const d=.43*a/z;
      const X=x+w*p.dx*d,Y=y+h*p.dy*d;
      if(X<-80||X>w+80||Y<-80||Y>h+80)continue;
      const roof=abs(X/w-.5)<(w<h?.43:.21)?smooth((Y/h-.115)*9):1;
      const v=sin(a*Math.PI)**.82*mood*(.13+.87*roof);
      const s=unit*(.6+p.size*1.8)/z;
      if(i%83===0){
        c.save();c.globalCompositeOperation='source-over';c.globalAlpha=v*.90;
        drawParcel(c,X,Y,s*10,p.s+t*.87,.43+.26*sin(p.s+t*2),p.angle+.67*t,i%4);
        c.restore();continue;
      }
      if(i%29===0){
        c.save();c.globalAlpha=v*.81;c.translate(X,Y);c.rotate(t+p.angle);
        const side=s*8;c.drawImage(shards[i%4],-side/2,-side/2,side,side);
        c.restore();
      }
      if(i%8===0){
        emit(X,Y,s*10,v*.19,p.hue,2);
        emit(X,Y,s*1.3,v,p.hue,1);
      }else{
        const stretch=min(.24,(.029+p.phase*.083)/z);
        const tx=(X-x)*stretch,ty=(Y-y)*stretch;
        const alpha=v*(.41+p.size*.44);
        if(i%3){
          c.strokeStyle=rgba(p.hue,1);c.globalAlpha=alpha*.56;c.lineWidth=unit*(.35+p.size*.87);
          c.beginPath();c.moveTo(X,Y);c.lineTo(X-tx,Y-ty);c.stroke();
        }
        emit(X,Y,s,alpha,p.hue,0);
        if(gpu)for(let j=1;j<8;j++)emit(X-tx*j/10,Y-ty*j/10,s*(1-j*.09),alpha*(1-j*.12)*.54,p.hue,0);
      }
    }
    c.restore();
    // Objects moving through the near plane at separate times and depths.
    const lanes=[[-1,-.24,0,0],[1,.23,.052,1],[-1,.28,.163,2],[1,-.25,.214,0]];
    for(const [side,dy,delay,color] of lanes){
      const progress=(u-.24-delay)*1.62;
      if(progress<=0||progress>=1)continue;
      const zoom=1/(1.15-progress*.97);
      const reach=progress*zoom;
      const X=x+w*side*(.12+.284*reach),Y=y+h*(dy*(.55+.48*reach)+.04*sin(progress*5+side));
      const size=unit*(13+18*progress)*zoom;
      const alpha=smooth(progress*3.5)*(1-smooth((progress-.78)/.22));
      if(X+size<0||X-size>w)continue;
      c.save();c.globalAlpha=alpha*.97;
      drawParcel(c,X,Y,size,.8+side*progress*2,.38+.19*sin(TAU*progress),side*(progress*1.46-.85),color);
      c.restore();
    }
  }
  // Flowing light through the arms of the galaxy, with depth-dependent color.
  function halo(S,emit,gpu){
    const {w,h,t,f,angle,tilt}=S;
    const light=smooth((f-.19)/.77);
    if(!light)return;
    const cx=w*.5,cy=h*.533;
    const rhythm=quiet?0:sin(Math.PI*f)**2;
    const scale=pow(min(w,h)/800,.63);
    const spin=angle+1.6*(1-f*f*(3-2*f))**2;
    const crowd=limit(1-w/h/1.42);
    const c=back;
    c.save();c.globalCompositeOperation='lighter';c.globalAlpha=light;
    glow(c,cx,cy,min(w*.51,h*.55),h*.31,'27,64,174',.39);
    glow(c,cx,cy,w*.19,h*.135,'249,139,44',.38);
    glow(c,cx,cy,w*.094,h*.045,'255,195,107',.72);
    c.save();c.translate(cx,cy);c.rotate(-.19);
    glow(c,0,0,w*.301,1.35*scale,'255,227,164',.9);
    glow(c,0,0,w*.226,7.55*scale,'255,209,153',.45);c.restore();
    // Irregular filaments run inside the particulate arms.
    const cp=cos(spin),sp=sin(spin),slant=.155-crowd*.065,lean=.248+sin(tilt)*.67;
    const count=touch?168:253;
    for(let j=0;j<12;j++){
      const arm=j%4,hue=[7,11,0,10][arm];
      let previous;
      for(let i=1;i<=count;i++){
        const r=1.13*i/count;
        const a=arm*1.570796+6.12*pow(r,.74)+.09*sin(j*194+r*18+t*.24)+(j/4-1.33)*.085;
        const u=r*sin(a),v=r*cos(a),X=u*cp+v*sp,Z=v*cp-u*sp;
        const lens=(1+rhythm*.48)/(1-.22*Z);
        const x=cx+w*.598*X*lens,y=cy+h*(Z*lean+.033*sin(a*2+r*3)-X*slant+.012*sin(j*2.3+r*13+t*.37))*lens;
        const shine=light*limit((1.17-r)*2)*(.62+Z*.28)*(1-.45*crowd);
        if(previous){
          c.strokeStyle=rgba(j>=8?5:hue,1);
          c.lineWidth=j>=8?.82:1.21;c.globalAlpha=shine*(j>=8?.4:.36);
          c.beginPath();c.moveTo(previous[0],previous[1]);c.lineTo(x,y);c.stroke();
        }
        previous=[x,y];
        if(i%4===1&&j<6){
          const fogSize=scale*(68+42*cos(i*.22+t*.3+j));
          emit(x,y,fogSize,.038*shine,hue,2);
        }
        if(gpu&&i%2){
          const p=dust[i+j*23];
          emit(x+p.dx*5,y+p.dy*5,scale*(.96+p.phase),shine*(.49+p.size*.65),j>=8?5:hue,0);
        }
      }
    }
    c.restore();
  }

  function ornaments(S,emit){
    const {w,h,t,angle,tilt,f}=S;
    const alive=smooth((f-.34)/.62);
    if(!alive)return;
    const c=front,cx=w*.5,cy=h*.534,unit=pow(min(w,h)/800,.65);
    const flight=[],phone=w<h;
    const unroll=1-smooth((f-.36)/.64);
    const cnt=phone?72:108;
    for(let i=0;i<cnt;i++){
      const p=dust[i+131],r=.24+.85*sqrt(p.phase);
      const a=i*2.399963+angle*(1.08+.12*p.size)+unroll*.61;
      const z=cos(a),xoff=r*sin(a);
      const lens=1/(1-.33*r*z);
      const yoff=.19*r*z+.46*p.dy*(.35+p.size*.47)-xoff*.128+tilt*z*.59;
      const drift=(1-unroll*.72)*lens;
      const x=cx+w*.515*xoff*drift,y=cy+h*yoff*drift+unit*7*sin(t*.64+p.phase*18);
      const edge=limit((.55-abs(y/h-.5))*7);
      const opacity=alive*edge*(.61+.35*z);
      if(opacity<.022||x< -100||x>w+100||y< -100||y>h+100)continue;
      const amount=opacity*smooth((y/h-.14)*10+max(0,abs(xoff)-.38));
      const size=unit*(10+p.size*(phone?21:18))*lens*(1+.47*z)*(.47+.53*alive);
      flight.push({i,x,y,p,z,size,amount});
    }
    flight.sort((a,b)=>a.z-b.z);
    // Fade the distant ornament where a nearer parcel crosses it.
    for(let j=flight.length-1;j>=0;j--){
      const p=flight[j];
      if(p.i%5!==1||p.size<12)continue;
      for(let n=0;n<j;n++){
        const q=flight[n];
        const d=Math.hypot(p.x-q.x,p.y-q.y)/(p.size+q.size);
        if(d<.91)q.amount*=1-min(1,p.amount*1.1)*(1-smooth((d-.5)/.41));
      }
    }
    c.save();
    for(const {i,x,y,p,z,size:s,amount:alpha} of flight){
      c.globalAlpha=alpha;
      if(i%5===1){
        const hue=[0,1,2,0,3,1][Math.floor(i/5)%6];
        emit(x,y,s*2.8,alpha*.145,hue===0?9:hue===1?12:hue===2?11:4,2);
        drawParcel(c,x,y,s,.58*t+p.s+angle,.4+.21*sin(t*1.04+p.s),p.dy*.58+.35*cos(t+p.s),hue);
      }else if(i%5===2||i%5===4){
        c.save();c.translate(x,y);c.rotate(p.s+t*.27*(i%2?1:-1));
        c.globalCompositeOperation='lighter';
        const side=s*1.33;c.drawImage(shards[i%4],-side/2,-side/2,side,side);
        c.restore();
        emit(x,y,s*.29,alpha,i%4===1?5:2,1);
      }else{
        const hue=[4,5,7,2,1,5,10][i%7];
        emit(x,y,s*2.87,alpha*.127,hue,2);
        emit(x,y,s*.354,alpha,hue,i%4===0?3:1);
      }
    }
    // Outer rim: near-field crystal bokeh slowly drifts in and out of frame.
    for(let i=0;i<50;i++){
      const p=dust[i+412],a=p.angle+angle*.34;
      const x=cx+w*(.42+.185*p.size)*cos(a);
      const y=cy+h*(.359+.148*p.phase)*sin(a);
      const fade=alive*(.6+.37*sin(t*.59+p.s));
      emit(x,y,unit*(22+p.phase*61),fade*.18,p.hue,2);
      if(p.phase<.54)emit(x,y,unit*(1+p.size*6),fade*.84,p.hue,1);
    }
    c.restore();
  }
  function render(state,emit,gpu){
    if(sky.length)firelight(state,emit,gpu);
    if(state.f>0){
      halo(state,emit,gpu);
      ornaments(state,emit);
      passage(state,emit,gpu);
    }
  }
  return {launch,render};
}
