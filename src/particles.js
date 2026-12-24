// The same projected geometry feeds the GPU and the software renderer.
function constellation(canvas,onFallback) {
  const tau = Math.PI*2, {sin,cos,pow,sqrt,max,min,abs}=Math;
  let seed=210241225;
  function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  const gauss=()=>random()+random()+random()-1.5;
  const colors=[[.27,.65,1],[.53,.87,1],[.78,.94,1],[.42,.48,1],[1,.68,.25],[1,.86,.52],[1,.44,.12],[.21,.91,1],[1,.98,.89],
    [1,.17,.27],[1,.4,.66],[.65,.38,1],[.05,1,.67],[.16,.4,1],[1,.31,.08],[.99,.66,.88]];
  const cool=()=>[0,0,1,1,1,2,2,2,3,7][random()*10|0];
  const warm=()=>[4,4,4,5,5,6][random()*6|0];
  const dots=[];
  function dot(angle,radius,h,size,brightness,tint,shape=0,kind=0) {
    const p=random(), seed=random()*tau;
    // A spiral nebula with billowing arms and tilted tidal streams.
    const arm=random()*4|0, radiusG=.012+pow(random(),.74)*1.065;
    const wing=arm*1.570796+6.12*pow(radiusG,.74)+gauss()*(p<.52?.24:p<.8?.69:2.9);
    const high=(p<.74?.069:.34)*gauss()*(.96-radiusG*.46)+.033*sin(wing*2+radiusG*3);
    const hue=radiusG<.16?(p<.6?5:8):[7,11,0,10][arm];
    dots.push({x:sin(angle)*radius,z:cos(angle)*radius,h,size,brightness,tint,shape,seed,kind,
      hue:(p<.43||shape===2)?hue:tint,
      gx:sin(wing)*radiusG,gz:cos(wing)*radiusG,gy:high,
      freq:1.1+random()*2.5,delay:random()*.22});
  }
  // Layered boughs. Each one bends out from the trunk and splits into sprays.
  const tiers=[.076,.138,.202,.278,.36,.448,.54,.641,.75,.862,.979];
  tiers.forEach((t,j)=>{
    const count=10+j*2;
    for(let n=0;n<count;n++){
      const a=(n+random()*.65)*tau/count+j*2.39996;
      const reach=(.016+.428*pow(t,1.07))*(.86+random()*.19);
      const height=t+gauss()*(.019+.022*t);
      const rise=min(height*.83,.082+.116*t)*(.85+random()*.25);
      const twist=gauss()*.52+.18, tint=cool();
      const light=.61+random()*.53;
      for(let k=0;k<13+j*1.9;k++){
        const u=.06+.92*random(), fork=(k%2?1:-1);
        const width=(.15+.84*(1-u))*(.26+random()*.44);
        const hue=random()<.45?tint:cool();
        const fuzz=gauss()*.025;
        for(let m=0;m<4;m++){
          const v=random(), q=u+v*(1-u)*.49;
          const r=reach*q;
          const angle=a+twist*(1-q)+fork*width*v/(.68+t)+gauss()*.026;
          let y=height-rise*(1-q)*(1-q)+.012*sin(q*5)+fuzz-.041*v*(1-u)+gauss()*.01;
          let s=.35+pow(random(),2.3)*1.77;
          dot(angle,r,y,s,(.38+.64*q)*light,hue);
        }
      }
      // icy spears, fairy lights and glass baubles
      for(let k=0;k<14;k++){
        const u=k/13;
        dot(a+twist*(1-u),reach*u,height-rise*(1-u)*(1-u)+.012*sin(u*5),.6+random()*.55,.64,tint);
      }
      dot(a,reach*.78,height-.025,27+42*random(),.091,random()<.3?1:0,2);
      const gem=random();
      if(gem<.58){
        let sz=1.9+random()*3.15, c=gem<.25?warm():cool();
        dot(a,reach,height-.012,sz,1.34,c,gem<.23?3:1);
        dot(a,reach,height-.012,sz*9,.18,c,2);
      }
    }
  });
  // Loose fairy dust around the silhouette and between branches.
  for(let i=0;i<3650;i++){
    const t=pow(random(),.73),a=random()*tau;
    const radius=(.012+.44*t)*(.33+random()*.72)+gauss()*.038;
    const bright=random();
    dot(a,radius,t,bright>.97?2+random()*2:.35+random()*1.43,.32+random()*.72,random()<.25?warm():cool(),bright>.97?1:0);
  }
  // Spun-gold filaments: the outside tracks carry sparks and glowing knots.
  for(let i=0;i<9100;i++){
    const t=random(), a=27.9*pow(t,.855)+.5;
    const strand=i%6, loose=strand>1;
    const d=loose?gauss()*(.008+.016*t):.0025*gauss();
    const r=.018+.465*t+(.002+.015*t)*sin(a*2+strand*.54)+d;
    const y=.022+.94*t+.015*sin(a*1.042+strand*.43)+d*1.17;
    const tint=random()<.12?8:warm(), sz=.46+pow(random(),3)*1.59;
    dot(a,r,y,sz,(loose?.71:1.1)*min(1,.13+t*2.13),tint,0,1);
    if(i%57===0) dot(a,r,y,21+random()*18,.088,4,2,1);
    if(i%125===0) dot(a,r,y,2.2+random()*3.6,1.5,5,1,1);
    if(i%237===0) dot(a,r,y,3.3+random()*3.6,1.12,4,3,1);
  }
  // Pinpricks that float clear of the tree.
  for(let i=0;i<720;i++){
    let h=random();
    dot(random()*tau,(.45*h+.08+random()*.23),h+gauss()*.04,.55+random()*1.65,random()*.72+.08,random()<.53?warm():cool(),random()<.09?1:0,2);
  }
  const N=dots.length;
  // A soft point, a diffraction star, a diffuse glow, a round glass light and a water glint.
  const widthFactor=[5,7.5,1.8,3.1,6];
  function sprite(type,col){
    const n=96,c=document.createElement('canvas');c.width=c.height=n;
    const ctx=c.getContext('2d'),img=ctx.createImageData(n,n),rgb=colors[col],ex=Math.exp;
    for(let i=0;i<n*n;i++){
      const x=(i%n+.5-n/2)*widthFactor[type]/n,y=((i/n|0)+.5-n/2)*widthFactor[type]/n;
      let q=x*x+y*y,r=sqrt(q),v=0,w=0;
      if(type===2){v=ex(-q*7.2)}
      else if(type===4){v=ex(-x*x*.6-y*y*15)}
      else if(type===3){
        v=r<.49?.46+.53*r+max(0,y)*.45:ex(-q*2.6)*.54;
        w=ex(-((x+.15)**2+(y+.185)**2)*64)*1.75+.48*ex(-((r-.43)**2)*330);
      }else{
        v=ex(-q*3.9)+.225*ex(-q*1.18)+.066*ex(-q*.57);
        w=ex(-q*10.4)*.53;
        if(type===1){
          v+=.78*ex(-r*.89)*(ex(-abs(x)*11)+ex(-abs(y)*11))+.2*ex(-r*1.5);
          w+=ex(-q*7)*.64;
        }
      }
      const val=rgb.map(b=>min(1,b*v+w)),alpha=max(...val);
      img.data.set([255*val[0]/alpha,255*val[1]/alpha,255*val[2]/alpha,255*alpha],i*4);
    }
    ctx.putImageData(img,0,0);return c;
  }
  const atlas=document.createElement('canvas');atlas.width=96*colors.length;atlas.height=96*5;
  const ac=atlas.getContext('2d',{willReadFrequently:true});
  function buildAtlas(){
    ac.clearRect(0,0,atlas.width,atlas.height);
    for(let j=0;j<5;j++)for(let i=0;i<colors.length;i++)ac.drawImage(sprite(j,i),96*i,96*j);
  }
  buildAtlas();
  atlas.addEventListener('contextrestored',buildAtlas);
  const buffer=new Float32Array((N*2+46500)*6);
  let gpu,program,position,ctx,retryAt=Infinity,retries=0;
  const glOptions={alpha:false,antialias:false,depth:false,preserveDrawingBuffer:true,premultipliedAlpha:true};
  function setup(){
    let gl=gpu;
    program=gl.createProgram();
    function compile(type,src){
      const shader=gl.createShader(type);
      if(!shader)throw Error('Shader unavailable');
      gl.shaderSource(shader,src);gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program,shader);
    }
    compile(gl.VERTEX_SHADER,`
      attribute vec4 v;
      attribute vec2 cell;
      uniform vec3 res;
      varying vec2 addr;
      varying float power;
      void main(){
        gl_Position=vec4(v.xy/res.xy*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
        gl_PointSize=max(1.,v.z*res.z);
        power=v.w;
        addr=cell;
      }`);
    compile(gl.FRAGMENT_SHADER,`
      precision mediump float;
      varying vec2 addr;
      varying float power;
      uniform sampler2D atlas;
      void main() {
        vec4 color=texture2D(atlas,(addr+gl_PointCoord*0.98+0.01)/vec2(${colors.length}.0,5.));
        gl_FragColor=vec4(color.rgb*power,0.);
      }`);
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Shader link failed');
    gl.useProgram(program);
    position=gl.getUniformLocation(program,'res');
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,buffer.byteLength,gl.DYNAMIC_DRAW);
    for(const [name,count,offset] of [['v',4,0],['cell',2,16]]){
      let id=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(id);
      gl.vertexAttribPointer(id,count,gl.FLOAT,false,24,offset);
    }
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,atlas);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.clearColor(0,0,0,1);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
  }
  // A canvas with a lost WebGL context cannot acquire a 2D context.
  function software(){
    if(ctx)return;
    if(gpu){
      canvas.removeEventListener('webglcontextlost',software);
      const next=canvas.cloneNode(false);
      canvas.replaceWith(next);
      canvas=next;onFallback(next);gpu=null;
      retryAt=performance.now()+1100;
    }
    ctx=canvas.getContext('2d');
    canvas.addEventListener('contextrestored',buildAtlas);
  }
  // Show the fallback immediately during driver reset. Only swap back once
  // a fresh context has successfully prepared all shaders and textures.
  function recover(){
    const next=canvas.cloneNode(false);
    retryAt=performance.now()+Math.min(20000,1800*2**Math.min(++retries,4));
    try{
      gpu=next.getContext('webgl',glOptions);
      if(!gpu)return;
      setup();
      if(gpu.isContextLost()){gpu=null;return}
    }catch{gpu=null;return}
    canvas.removeEventListener('contextrestored',buildAtlas);
    canvas.replaceWith(next);
    canvas=next;onFallback(next);ctx=null;
    canvas.addEventListener('webglcontextlost',software,{once:true});
    retryAt=Infinity;retries=0;
  }
  try{
    gpu=canvas.getContext('webgl',glOptions);
    if(gpu){
      setup();
      canvas.addEventListener('webglcontextlost',software,{once:true});
    }else software();
  }catch{software()}
  let ptr=0;
  function emit(x,y,s,v,c,type){
    if(ptr>=buffer.length||s<=0||v<=.004)return;
    buffer[ptr++]=x;buffer[ptr++]=y;buffer[ptr++]=s*widthFactor[type];
    buffer[ptr++]=v;buffer[ptr++]=c;buffer[ptr++]=type;
  }
  function render(state,extra){
    const {w,h,dpr,top,span,base,t,angle,tilt,f,quiet}=state;
    if(gpu&&gpu.isContextLost())software();
    if(!gpu&&performance.now()>=retryAt)recover();
    ptr=0;
    const ca=cos(angle),sa=sin(angle),rise=sin(tilt),mix=f*f*(3-2*f),unit=pow(span/530,.68);
    const center=w/2,orbit=w*.598,galH=h*.533,spin=angle+1.6*(1-mix)**2;
    const cb=cos(spin),sb=sin(spin),depth=span*(.105+rise);
    const stride=gpu?(state.low?2:1):(state.low?6:3);
    const modest=gpu?(state.low?1.18:1):(state.low?1.41:1.16);
    const pulse=quiet?0:sin(f*Math.PI)**2;
    const press=quiet?0:.078*max(0,sin(min(1,f/.29)*Math.PI));
    const crowd=max(0,1-min(1,w/h/1.42));
    const dip=.248+rise*.67,slant=.155-crowd*.065;
    for(let i=0;i<N;i+=stride){
      const p=dots[i],x=p.x*ca+p.z*sa,z=p.z*ca-p.x*sa;
      const a=min(1,max(0,(f-.09-p.delay*.88)*1.405)),k=a*a*(3-2*a);
      let sx=center+x*span*(1+.11*z)*(1-press),sy=top+span*(p.h+(.5-p.h)*press)+z*depth;
      const front=z/(p.h+.146);
      let intensity=p.kind===1?.54+1.49*front:.64+front*1.07;
      intensity=max(p.kind===1?.046:.18,intensity);
      intensity*=1-(1-k)*.49*max(0,1-p.h*3.45);
      let size=unit*p.size*(1+z*.46),type=p.shape;
      if(p.kind===2){sx+=sin(t*.54+p.seed)*8;sy+=sin(t*.78+p.freq)*15}
      if(k>0){
        const u=p.gx*cb+p.gz*sb,v=p.gz*cb-p.gx*sb;
        const lens=(1+pulse*(.53+p.delay*2.6))/(1-.22*v);
        const dx=u*orbit*lens,dy=h*(v*dip+p.gy-u*slant)*lens;
        sx+=(center+dx-sx)*k;
        sy+=(galH+dy-sy)*k;
        size*=1+k*(v*.37+.32)+pulse*.29;
        intensity+=(.68+v*.31-intensity)*k;
        if(type===2)intensity*=1+k*1.05;
        intensity*=1-k*crowd*.71;
        if(p.gx*p.gx+p.gz*p.gz<.028)intensity*=1-.34*k;
        size*=1-k*crowd*.16;
        if(type===0&&p.size>1.51&&p.delay<.038&&k>.58)type=1;
        if(sy<h*.215&&abs(sx-center)<w*.27)intensity*=max(.06,min(1,(sy/h-.126)*11));
        if(sx<-40||sx>w+40||sy<-40||sy>h+40)continue;
      }
      const flicker=sin(t*p.freq+p.seed);
      intensity*=p.brightness*((type===1?.93:.89)+flicker*(type===1?.65:.29));
      if(type===1&&flicker>.84)size*=1+(flicker-.84)*2.3;
      if(type!==2&&size<.69){intensity*=size/.69;size=.69}
      if(intensity>.01)emit(sx,sy,size*modest,intensity*modest,k>p.delay*4+.05?p.hue:p.tint,type);
      if(p.h>.66&&mix<.96&&i%3!==1&&type!==2){
        const d=base-sy;
        if(d>0 && d<span*.33){
          const ry=base+d*.96;
          const dx=(sin(ry*2.45+t*1.54)+sin(ry*.62-t*1.24)+gaussFixed(i))*min(1,d/65)*span*.027;
          emit(sx+dx,ry,max(1.5,size*1.38),intensity*(1-mix)*max(.01,.38-d/span)*1.33,p.tint,4);
        }
      }
    }
    if(extra)extra(state,emit,!!gpu&&!state.low);
    if(gpu){
      const gl=gpu;gl.viewport(0,0,canvas.width,canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform3f(position,w,h,dpr);
      gl.bufferSubData(gl.ARRAY_BUFFER,0,buffer.subarray(0,ptr));
      gl.drawArrays(gl.POINTS,0,ptr/6);
    }else{
      ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,canvas.width,canvas.height);
      ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
      ctx.globalCompositeOperation='lighter';
      for(let i=0;i<ptr;i+=6){
        const size=buffer[i+2];
        ctx.globalAlpha=min(1,buffer[i+3]*1.24);
        ctx.drawImage(atlas,buffer[i+4]*96,buffer[i+5]*96,96,96,buffer[i]-size/2,buffer[i+1]-size/2,size,size);
      }
    }
  }
  function gaussFixed(i){ return (i%17)/8-1 }
  return {render,count:N,get hardware(){return !!gpu}};
}
