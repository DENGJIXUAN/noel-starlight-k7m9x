// One shell, one ignition point. These curves describe the velocity field
// of the stars. Only burning grains and their moving tails are ever drawn.
(() => {
  'use strict';
  const {PI,sin,cos,min,max,exp,sqrt,pow} = Math, tau=PI*2;
  const clamp=x=>min(1,max(0,x));
  const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
  // Cubic curves in the hand of the dedication, from left to right.
  // The second component is the weight of the pen on a downstroke.
  const signature=[
    [1,[12,185, 4,232,60,227,99,155, 128,103,167,18,219,18,
       266,18,222,81,145,81, 94,81,68,49,100,30]],
    [1.3,[214,20, 187,64,145,178,163,201, 179,220,211,171,231,130]],
    [.66,[49,160, 65,129,150,150,202,119]],
    [1.05,[231,130, 202,179,198,206,222,206, 246,206,276,160,290,125,
       275,156,253,207,274,206, 298,205,327,142,331,123]],
    [.94,[331,123, 336,99,307,116,323,136, 333,148,359,128,365,126,
       344,159,322,207,348,206, 362,205,377,186,392,161]],
    [1.1,[439,136, 420,102,374,155,380,191, 389,230,439,190,446,145,
       451,116,420,119,425,140, 433,165,477,133,484,113]],
    [.98,[484,113, 485,99,459,121,475,136, 488,147,510,127,521,124,
       493,171,481,208,501,205, 517,204,534,176,548,155]],
    [1.08,[596,140, 591,102,534,146,534,190, 534,227,583,190,607,125,
       588,163,566,210,603,203, 634,198,665,180,684,152]],
    [.38,[695,185, 644,220,541,225,410,227, 298,229,209,218,161,233]]
  ];
  const year=[
    [1,[29,98, 27,44,107,-2,143,50, 184,107,54,157,18,206,
        69,179,99,229,155,191]],
    [1,[267,30, 198,18,143,207,213,207, 288,207,334,25,267,30]],
    [1,[340,95, 333,42,422,3,452,45, 499,112,368,157,326,206,
       386,179,406,229,466,191]],
    [1,[504,75, 524,3,586,76,643,27, 570,100,555,136,520,210]],
    [.58,[506,125, 540,124,565,121,605,116]]
  ];
  const signatures = new Map();
  function sample(mode) {
    if(signatures.has(mode))return signatures.get(mode);
    let seed=270253;
    function rand(){return (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296}
    const sparks=[], name=mode==='name', width=name?726:661;
    const make=(x,y,scale,alpha,kind)=>{
      sparks.push({x,y,scale,alpha,kind,seed:rand(),lag:rand()*.14,
        drag:3.47+rand()*.74,phi:tau*rand(),pitch:rand()*6+6,
        drift:rand()-.5,life:rand(),rise:rand()});
    };
    for(const [weight,a] of name?signature:year){
      let ax=a[0],ay=a[1],carry=0;
      for(let j=2;j<a.length;j+=6){
        const [bx,by,cx,cy,dx,dy]=a.slice(j,j+6);
        let px=ax,py=ay;
        for(let k=1;k<=170;k++){
          const v=k/170,u=1-v;
          const x=u*u*u*ax+3*u*u*v*bx+3*u*v*v*cx+v*v*v*dx;
          const y=u*u*u*ay+3*u*u*v*by+3*u*v*v*cy+v*v*v*dy;
          const len=Math.hypot(x-px,y-py);
          carry+=len;
          if(carry>=2.92){
            carry-=2.92;
            const pressure=weight*(.57+.51*max(0,(y-py)/(len||1)));
            const w=(x-width/2)/width;
            const h=(y-(name?130:118))/width-(name?.064:0)*w;
            make(w+(rand()-.5)*.003,h+(rand()-.5)*.003, .75+rand()*.61, min(1,.54+.7*pressure),0);
            if(rand()<pressure*.85){
              const q=(rand()+rand()-1)*.018*pressure;
              make(w+(y-py)*q/(len||1),h-(x-px)*q/(len||1),.6+rand()*.65,.48+rand()*.34,1);
            }
            if(rand()<.47){
              const r=(.004+.032*rand()),theta=rand()*tau;
              make(w+sin(theta)*r,h+cos(theta)*r,.5+rand()*.6,.32+rand()*.4,2);
            }
          }
          px=x;py=y;
        }
        ax=dx;ay=dy;
      }
    }
    // Wider, slower stars in the same shell form its outer willow.
    for(let i=0;i<172;i++){
      const angle=i*2.399963+rand()*.016;
      const r=(i%3===0?.66:.80)+rand()*.23;
      make(r*cos(angle),r*sin(angle),.65+rand()*.8,.67+rand()*.33,3);
    }
    signatures.set(mode,sparks);
    return sparks;
  }

  // Bake the optical bloom once. One draw call for a pinprick and its halo.
  const palettes=['255,183,74','255,226,152','255,133,74','154,223,255','98,222,242','255,142,175'];
  const sprites=palettes.map((color,i)=>{
    const pic=document.createElement('canvas');pic.width=pic.height=40;
    const ctx=pic.getContext('2d');
    const g=ctx.createRadialGradient(20,20,0,20,20,20);
    g.addColorStop(0,'#fffef5');
    g.addColorStop(.094,i===3||i===4?'#e4fbff':'#fff5cd');
    g.addColorStop(.166,'rgba('+color+',.78)');
    g.addColorStop(.28,'rgba('+color+',.27)');
    g.addColorStop(.53,'rgba('+color+',.079)');
    g.addColorStop(1,'rgba('+color+',0)');
    ctx.fillStyle=g;ctx.fillRect(0,0,40,40);return pic;
  });
  const tint=palettes.map(v=>'rgb('+v+')');
  function star(c,x,y,size,gain,hue){
    if(gain<=.009)return;
    c.globalAlpha=clamp(gain);
    c.drawImage(sprites[hue],x-size*.5,y-size*.5,size,size);
  }
  function trail(c,x,y,ex,ey,width,energy,colour){
    if(energy<.014)return;
    c.globalAlpha=clamp(energy);c.lineWidth=width;c.strokeStyle=tint[colour];
    c.beginPath();c.moveTo(x,y);c.lineTo(ex,ey);c.stroke();
  }
  function fountain(c,x,y,distance,age,unit,short,h){
    const q=age/distance+1;
    const rx=k=>x+(-1+k)*(.55-.31*k)*x*.69+unit*.84*sin(26*k)*sin(PI*k);
    const ry=k=>y+(1-k)*(1-.57*k)*(.805*h-y);
    let lastX=0,lastY=0;
    for(let i=0;i<(short?49:99);i++){
      const dt=i*(short?.0104:.0052),k=q-dt;
      if(k<0)break;
      if(k>1)continue;
      const power=(1-dt*1.9)**2;
      const px=rx(k),py=ry(k);
      if(lastY)trail(c,px,py,lastX,lastY,unit*(1.7-dt*1.94),power*.94,1);
      if(!i){
        star(c,px,py,unit*96,.5,0);star(c,px,py,unit*25,1,1);
      }
      const j=dt*dt*unit*48;
      star(c,px+sin(i*223+k*7)*j,py+j*.87,unit*(3+3*cos(i*81)+7*power),power*(.6+.35*cos(33*k+i)),i%3===1?2:0);
      lastX=px;lastY=py;
    }
  }

  function willow(c,p,a,x,y,rx,ry,unit,i,subtle,low){
    const drag=2.15+p.seed*.57;
    const life=1.85+p.life*1.23;
    const live=ease((life-a)/.91)*ease(a*9)*p.alpha*subtle;
    if(live<.02)return;
    const colour=(i%9===0||i%9===1)?3:i%4===1?2:i%4===2?1:0;
    const g=ry*(.053+.066*p.rise);
    const dx=p.x*rx,dy=p.y*ry;
    const count=low?6:10;
    let lx,ly;
    for(let j=0;j<=count;j++){
      const u=j/count;
      const dt=a-u*min(.34+a*.22,a*.84);
      const travel=1-exp(-drag*dt);
      const xx=x+dx*travel+g*(.038+p.drift*.18)*dt*dt;
      const yy=y+dy*travel+g*dt*dt;
      const gain=live*(1-.91*u)*(.67+.33*cos(dt*10+p.phi));
      if(!j){
        star(c,xx,yy,11*unit*p.scale,gain*1.4,colour);
        if(i%5===0)star(c,xx,yy,32*unit*p.scale,gain*.45,colour);
      }else{
        const fleck=sin(p.phi+j*39+a*4);
        trail(c,lx,ly,xx,yy,unit*(.42+.65*p.scale)*(1-.6*u),gain*(.72-.24*a),colour);
        star(c,xx+unit*u*4*fleck,yy+unit*u*3*cos(47*j+i),
          unit*p.scale*(4+3*(1-u)),gain*(.61+.54*fleck),colour);
      }
      lx=xx;ly=yy;
    }
  }
  // The name always closes the show. On New Year's Eve a shorter blue
  // 2027 shell leads into the same gold signature.
  let cues=[];
  const hold=1.88;
  function start(mode,ordinaryEnd,quiet){
    const ignition=ordinaryEnd+(quiet?.14:.86);
    cues=[];
    function shell(type,time){
      const last=time+4.12+(type==='name'?hold:0);
      cues.push({mode:type,sparks:sample(type),ignition:time,quiet,
        launch:time-(quiet?.07:1.12),last});
      return last;
    }
    if(mode==='year')shell('year',ignition);
    return shell('name',ignition+(mode==='year'?3.98:0))+.1;
  }
  function draw(c,state){
    for(const cue of cues){
      if(state.clock>=cue.launch&&state.clock<cue.last)paint(c,state,cue);
    }
  }
  function paint(c,{w,h,base,crown,clock,low},cue){
    const {ignition,launch,quiet,sparks,mode}=cue;
    const age=clock-ignition;
    const name=mode==='name';
    const size=min(w*(name?.945:.79),h*(name?1.12:.87));
    const letterHeight=min(size,h*(w<h?.74:.665));
    const unit=max(.64,min(1.9,pow(size/565,.65)));
    const x=w*.5, y=max(.163*letterHeight+max(12,h*.03),min(h*.191,crown-letterHeight*.165));
    c.save();c.globalCompositeOperation='lighter';c.lineCap='round';
    if(age<.48&&!quiet)fountain(c,x,y,ignition-launch,age,unit,low,h);
    if(age<0){c.restore();return}
    const rx=min(w*.471,size*.623),ry=min(h*.214,size*.44);
    const fire=exp(-age*5.7), k=quiet?.52:1, salt=name?0:4;
    if(fire>.012){
      star(c,x,y,size*.64,fire*.89*k,salt);
      star(c,x,y,size*.20,fire*k,1);
      trail(c,x-size*.21,y,x+size*.21,y,.95*unit,fire*.63*k,1);
    }
    const ripple=k*max(0,1-age/3.4);
    const floor=max(base,h*.81);
    for(let i=0;i<110&&ripple>0;i++){
      const q=i/110;
      const xx=x+sin(i*41+age*.54)*size*(.055+.31*q), yy=floor+h*.16*q;
      const opacity=ripple*(.26+.32*fire)*(.65+.35*cos(i*2233+age*8));
      trail(c,xx,yy,xx+(1-q)*(.012+sin(i*11)*.041)*size,yy,.76*unit,opacity,i%3===0?salt:1);
    }
    // All trajectories depart from the same flash. Exponential drag slows
    // each star, then gravity, wind and independent burn times break the form.
    for(let i=0;i<sparks.length;i++){
      const p=sparks[i], halo=p.kind===3;
      if(low&&p.kind===2&&i%2)continue;
      const elapsed=age-p.lag;
      if(elapsed<=0)continue;
      if(halo){
        if(!quiet||i%3===0)willow(c,p,elapsed,x,y,rx,ry,unit,i,k,low);
        continue;
      }
      // Let the name sparkle at the apex before the individual stars fall.
      const a=elapsed-(name?min(hold,max(0,elapsed-1.13)*.8):0);
      const fuel=2.64+p.life*1.28;
      if(a>fuel)continue;
      const end=ease((fuel-a)/.84);
      const travel=1-exp(-p.drag*a);
      const y0=p.y-.022;
      const gravity=.008;
      const decay=max(0,a-1.82-p.rise*.46);
      const offset=decay*decay;
      const wind=.004*a*a+.017*p.drift*offset;
      const height=gravity*a*a+offset*(.038+.082*p.rise);
      const xx=x+size*(p.x*travel+wind);
      const yy=y+letterHeight*(y0*travel+height);
      const shimmer=quiet?.95:.83+.17*cos(p.phi+elapsed*p.pitch);
      const bright=p.alpha*end*shimmer*ease((a-.05)*1.54)*(p.kind===0?1:k);
      const hue=name?(i%11===0?3:i%9===0?2:i%4===1?1:0):(i%5===0?1:i%3===0?3:4);
      const lens=unit*p.scale;
      const tail=min(a,.21+.06*decay);
      const q=a-tail,old=1-exp(-p.drag*q);
      const rem=max(0,decay-tail)**2;
      const oldX=x+size*(p.x*old+.004*q*q+.017*p.drift*rem);
      const oldY=y+letterHeight*(y0*old+gravity*q*q+rem*(.038+.082*p.rise));
      const moving=clamp(1-a*.99)+.56*clamp(decay);
      if(moving>.04&&i%(low?4:3)===0){
        const energy=bright*moving*.41;
        trail(c,oldX,oldY,xx,yy,max(.46,lens*.88),energy,hue);
        const count=low?3:6;
        for(let j=1;j<=count;j++){
          const r=j/(count+1), flick=.58+.42*sin(i*311+a*19+j*73);
          star(c,xx+r*(oldX-xx)+sin(j*41+i)*r*unit,yy+r*(oldY-yy)+r*r*unit*1.84,
            lens*5.85,energy*(1-r)*flick,hue);
        }
      }
      const power=bright*1.16;
      star(c,xx,yy,(p.kind===0?11.65:8.35)*lens,power,hue);
      if(i%14===0&&shimmer>.82){
        const radius=lens*(2+(shimmer-.82)*25);
        star(c,xx,yy,radius*5,power*.48,hue);
        trail(c,xx-radius,yy,xx+radius,yy,.65*unit,power*.76,1);
        trail(c,xx,yy-radius*1.32,xx,yy+radius*1.32,.58*unit,power*.85,1);
      }
    }
    c.restore();
  }
  window.AuroraSky={start,draw,cancel(){cues=[]}};
})();