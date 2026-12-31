// Suspended gold wire and cut glass. All surfaces are painted once at high
// resolution; the live drawing only moves their projections and specular glints.
(() => {
  'use strict';
  const {PI, sin, cos, min, max} = Math, tau=2*PI;
  const art=[], spots=[];
  const clamp=x=>max(0,min(1,x));
  const ease=x=>(x=clamp(x),x*x*(3-2*x));
  const brass=['#996235','#ffe5ab','#bb8c52','#fff5ce','#d79b4e','#ffd995','#85522b'];
  const silver=['#4d7f9e','#ecfcff','#94cee8','#e7fcff','#95adc6','#ffefca','#7aa4bd'];

  function ramp(c,x,y,X,Y,colors) {
    const g=c.createLinearGradient(x,y,X,Y);
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));
    return g;
  }
  function dot(c,x,y,r,color) {
    c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill();
  }
  function aura(c,x,y,rx,ry,inside,middle) {
    c.save(); c.translate(x,y); c.scale(rx,ry);
    const g=c.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,inside);g.addColorStop(.5,middle);g.addColorStop(1,'transparent');
    c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
  }
  function stroke(c,ink,width) {
    c.strokeStyle=ink;c.lineWidth=width;c.stroke();
  }
  function line(c,points,ink,width) {
    c.beginPath();
    for(const p of points)c.lineTo(...p);
    stroke(c,ink,width);
  }
  function panel(c,points,fill) {
    c.beginPath();
    for(const p of points)c.lineTo(...p);
    c.closePath();c.fillStyle=fill;c.fill();
  }
  function light(c,x,y,r,col='#fff7dd') {
    c.save(); c.translate(x,y);c.scale(r,r*1.28);
    c.fillStyle=col;c.beginPath();c.moveTo(0,-1);
    for(let i=0;i<4;i++){c.quadraticCurveTo(0,0,1,0);c.rotate(PI/2)}
    c.fill();c.restore();
  }
  function jewel(c,id) {
    const glint=ramp(c,-.5,-.95,.38,.81,brass);
    // A very light blue tint allows the dust behind each piece to show through.
    aura(c,0,.05,1.62,1.55,'#072148b0','#00234c88');
    const wire=()=>{
      stroke(c,'#3c261bab',.228);stroke(c,glint,.153);stroke(c,'#fff4cd',.049);
    };
    const loop=id===3?-.57:id===4?-1.05:-.98;
    c.beginPath();c.arc(0,loop-.12,.118,0,tau);stroke(c,'#fee2ac',.07);
    if(id===3) {
      c.beginPath();c.moveTo(0,.9);
      c.bezierCurveTo(-.19,.7,-.98,.16,-.98,-.37);
      c.bezierCurveTo(-.98,-.92,-.35,-1.13,0,-.56);
      c.bezierCurveTo(.35,-1.13,.98,-.92,.98,-.37);
      c.bezierCurveTo(.98,.16,.19,.7,0,.9);
      c.closePath();
      c.fillStyle='#4f799832';c.fill();wire();
      line(c,[[0,-.52],[0,-.16]],'#fff6ca',.039);
      light(c,0,.01,.26);
      dot(c,-.68,-.67,.086,'#fffef7');
    } else if(id===4) {
      const point=i=>{
        const a=i*PI/8,d=i%2?.29:i%4?.61:1;
        return [sin(a)*d,-cos(a)*d*1.13];
      };
      for(let i=0;i<16;i++) {
        const p=point(i),q=point(i+1);
        panel(c,[p,q,[0,0]],['#a7e4f4c9','#faffffe0','#84b1c1b0','#fbf1d6e1'][i%4]);
      }
      line(c,Array.from({length:17},(_,i)=>point(i)),'#c38a49',.09);
      line(c,Array.from({length:17},(_,i)=>point(i)),'#fff4cd',.049);
      light(c,0,0,.45);
    } else {
      // A freestanding calligraphic A, hung directly from the apex.
      c.save();c.translate(-.245,0);
      c.beginPath();c.moveTo(-.93,.54);
      c.bezierCurveTo(-1.2,.84,-.8,1.2,-.42,.68);
      c.bezierCurveTo(-.1,.19,.08,-.66,.33,-.96);
      c.bezierCurveTo(.23,-.06,.21,1.1,.64,.82);
      c.quadraticCurveTo(.92,.65,.86,.46);
      c.moveTo(-.58,.34);c.bezierCurveTo(-.34,.05,.38,.22,.58,-.02);
      wire();c.restore();
      light(c,.42,.68,.24);
    }
  }

  // A folded metallic ribbon, with an open interior and light on the rolled edge.
  function bow(c,foil,k) {
    c.save();c.scale(k,k);
    const silk=ramp(c,-.24,.06,.23,-.19,foil);
    for(let j=0;j<2;j++) {
      c.save();c.scale(j?-1:1,j?.87:1);c.rotate(j?.05:-.07);
      c.beginPath();c.moveTo(.005,0);
      c.bezierCurveTo(.12,-.05,.16,.16,.33,.045);
      c.lineTo(.28,.121);c.lineTo(.33,.15);
      c.bezierCurveTo(.18,.227,.13,.026,0,.041);
      c.fillStyle=silk;c.fill();stroke(c,'#ffefc9b5',.009);
      c.beginPath();c.moveTo(0,.018);
      c.bezierCurveTo(.085,-.168,.236,-.271,.309,-.167);
      c.bezierCurveTo(.373,-.023,.174,-.044,0,.018);
      c.fillStyle='#0729488a';c.fill();
      stroke(c,'#614831',.044);stroke(c,silk,.034);
      c.beginPath();c.moveTo(.001,-.003);
      c.bezierCurveTo(.096,-.142,.234,-.285,.31,-.155);
      c.bezierCurveTo(.215,-.189,.209,-.05,.016,.023);
      c.fillStyle=ramp(c,0,0,.32,-.17,foil);c.fill();
      stroke(c,'#fff1c7',.009);
      c.restore();
    }
    dot(c,0,0,.059,silk);dot(c,-.018,-.012,.02,'#fff6d8');
    c.restore();
  }

  function glass(c,id) {
    const height=[.76,.51,.67][id], yaw=[-.39,.22,.52][id];
    const edge=sin(yaw), side=cos(yaw), pitch=[.145,.21,.145][id];
    const foil=id===1?silver:brass;
    const colors=[
      ['#81afc9d9','#224464e6','#123254e9','#44749bd4','#a2eaffd9'],
      ['#e1f6ffed','#a5c1cede','#57819edc','#b2d5e5e7','#ffedc9ea'],
      ['#9bc9d9e6','#326386db','#134467e6','#4b8eaedc','#dbf5f8ec']
    ][id];
    // Project from the top edges to a point well below the waterline.
    const project=(x,y,z)=>{
      const d=z*side-x*edge;
      const scale=1/(1-.085*d-.046*y);
      return [(x*side+z*edge)*scale,(-y+d*pitch)*scale];
    };
    let seed=491+31*id;
    function rand(){seed=(seed*16807)%2147483647;return seed/2147483647}
    const metal=ramp(c,-.51,-.76,.53,0,foil);
    const silvered=ramp(c,-.65,-.36,.77,-.55,silver);
    function face(dir) {
      const xy=(s,y,d=.38)=>dir?project(-Math.sign(edge)*d,y,s):project(s,y,d);
      function slab(a,b,r=.38){
        return [xy(-r,a,r),xy(r,a,r),xy(r,b,r),xy(-r,b,r)];
      }
      const v=height-.125;
      panel(c,slab(0,v),ramp(c,-.3,-height,.13,.03,colors));
      if(dir){c.fillStyle='#0011315a';c.fill()}
      c.save();c.clip();
      const [x,y]=xy(.038,.25);
      aura(c,x,y,.47,.41,'#93ddff92','#76dbff17');
      panel(c,[xy(-.38,0),xy(-.22,0),xy(.15,v),xy(-.11,v)],'#d5fcff22');
      for(let n=0;n<18;n++) {
        const [x,y]=xy(rand()*.7-.35,.04+rand()*(v-.06));
        if(n%6===0)light(c,x,y,.035,n%3?'#fcf6cc':'#ddf7ff');
        else dot(c,x,y,.005+rand()*.009,rand()>.47?'#fff2b7b0':'#dff9ff9c');
      }
      c.restore();
      line(c,[...slab(0,v),xy(-.38,0)],silvered,.011);
      line(c,[xy(-.38,.045),xy(.38,.045)],'#c9f5ffbd',.012);
      line(c,[xy(-.34,.07),xy(-.34,v),xy(.335,v),xy(.335,.07),xy(-.34,.07)],'#f5d7a47e',.009);
      for(const [radius,low,high] of [[.38,0,v],[.406,v,height]]) {
        if(radius>.4) {
          const lid=slab(low,high,radius);
          panel(c,lid,ramp(c,0,-height-.05,0,-height+.15,['#b9ecf9ca','#457294f8','#234c72f0']));
          stroke(c,metal,.014);line(c,[lid[0],lid[1]],'#ffffdbc7',.012);
        }
        const p=(a,h)=>xy(a,h,radius);
        const sash=[p(-.033,low),p(.033,low),p(.033,high),p(-.033,high)];
        panel(c,sash,ramp(c,...sash[0],...sash[1],foil));
        stroke(c,'#ffeccbaa',.007);
      }
    }
    face(true);face(false);
    const lid=(x,z)=>project(x,height,z),k=.406;
    const surface=[lid(-k,-k),lid(k,-k),lid(k,k),lid(-k,k)];
    panel(c,surface,ramp(c,...surface[0],...surface[2],['#cee6edcb','#5a91ade6','#bbe3ecef']));
    stroke(c,'#e5f7ffcc',.017);
    for(const cross of [true,false]) {
      const p=(a,b)=>cross?lid(a,b):lid(b,a);
      panel(c,[p(-.033,-k),p(.033,-k),p(.033,k),p(-.033,k)],metal);
      stroke(c,'#fdf5cf88',.009);
    }
    c.save();c.translate(...lid(0,0));bow(c,foil,id===1?.86:.99);c.restore();
  }

  function layer(box) {
    const canvas=document.createElement('canvas'), n=box?384:240;
    canvas.width=canvas.height=n;
    const c=canvas.getContext('2d'), scale=n/(box?2.1:3.8);
    c.translate(n/2,box?1.29*scale:n/2);c.scale(scale,scale);
    c.lineJoin='round';c.lineCap='round';
    return c;
  }
  function sprite(id) {
    if(art[id])return art[id];
    const c=layer(id<3);
    if(id>=3)jewel(c,id);
    else {
      const shape=layer(true);
      glass(shape,id);
      aura(c,0,-.16,.91,.63,'#aad7ffba','#4d9cc523');
      // Short, broken reflections softened by shallow ripples in the ice.
      c.save();
      for(let j=0;j<28;j++){
        const y=.012+j*.016;
        c.globalAlpha=.43*(1-j/28)*(.74+.26*sin(j*7.23));
        c.drawImage(shape.canvas,0,(1.29-(j+1)*.037)*384/2.1,384,.04*384/2.1,
                    -1.05+sin(7.53*j)*(.008+.0022*j),y,2.1,.017);
      }
      c.restore();
      aura(c,0,.027,.8,.156,'#00132eec','#0416319b');
      line(c,[[-.69,.043],[-.43,.043]],'#caf3ff93',.009);
      line(c,[[.34,.12],[.59,.12]],'#fff3dfa5',.014);
      c.drawImage(shape.canvas,-1.05,-1.29,2.1,2.1);
    }
    return art[id]=c.canvas;
  }
  function remember(id,x,y,rx,ry,touch) {
    const pad=touch?22:14;
    spots.push({id,x,y,rx:max(pad,rx),ry:max(pad,ry)});
  }
  const rows=[[5,.259,-.94],[3,.466,.49],[4,.695,-.14]];
  function draw(c,{w,t,top,span,base,angle,tilt,f,reduce,touch}) {
    spots.length=0;
    if(!(span>0)||f>=.34)return;
    const opacity=1-ease(f/.34);
    const time=reduce?0:t;
    const compact=1-ease((span-130)/155);
    const radius=min(17,max(touch?9:8,span*.031),span*.067);
    c.save(); c.globalCompositeOperation='source-over';
    for(const [id,level,phase] of rows) {
      const u=level*(1-.19*compact);
      const d=.43*u+.014;
      for(let j=0;j<3;j++) {
        const a=angle+phase+j*tau/3,z=cos(a);
        if(z<-.11)continue;
        const alpha=opacity*ease((z+.11)/.395);
        const x=w*.5+span*d*sin(a)*(1+.11*z*d);
        const y=top+span*(u+z*d*(.105+tilt));
        const r=radius*(.91+.12*z);
        const wave=time*1.7+j*3.72+id*1.85;
        const sway=reduce?0:.067*sin(wave)+tilt*.26;
        const px=x+r*2.42*sin(sway),py=y+r*2.42*(1-cos(sway));
        c.globalAlpha=alpha;
        line(c,[[x,y-r*2.42],[px,py-r*(id===3?.7:1.12)]],'#f8e1ae',max(.68,r*.048));
        dot(c,x,y-r*2.42,r*.094,'#fff5de');
        c.save();c.translate(px,py);c.rotate(sway);
        c.drawImage(sprite(id),-1.9*r,-1.9*r,3.8*r,3.8*r);
        if(!reduce) {
          c.globalAlpha=alpha*ease((sin(wave*.82)-.61)/.39);
          light(c,r*[0,0,0,-.52,0,.38][id],r*[0,0,0,-.82,0,.69][id],r*.39);
        }
        c.restore();
        if(alpha>.48)remember(id,px,py,r*1.25,r*1.31,touch);
      }
    }
    // Two parcels nestled together on the left bank, one on the right.
    const s=min(62,w*.123,max(32,span*.12),span*.204);
    const left=min(w*.5-.74*s,max(span*.36,1.76*s));
    const gap=max(min(44,s*1.19),s*.92);
    const right=min(w*.5-.72*s,max(span*.317,1.41*s));
    for(const id of [0,2,1]) {
      const size=s*[1,.79,.99][id];
      const x=w*.5+[-left,-left+gap,right][id];
      const y=base+s*[.012,.2,-.073][id];
      const height=[.76,.51,.67][id];
      c.globalAlpha=opacity;
      c.drawImage(sprite(id),x-size*1.05,y-size*1.29,size*2.1,size*2.1);
      if(!reduce) {
        const flash=ease((sin(time*1.39+id*2.1)-.62)/.38);
        c.globalAlpha=opacity*flash;
        light(c,x-.19*size,y-(height+.151)*size,.112*size);
        c.globalAlpha=opacity*flash*.44;
        light(c,x+.217*size,y+.132*size,.05*size,'#cefbff');
      }
      if(opacity>.48)remember(id,x,y-size*(height*.5+.053),size*.555,size*(.16+height*.5),touch);
    }
    c.restore();
  }
  function hit(x,y) {
    let chosen=-1,best=1;
    for(const o of spots){
      const d=((x-o.x)/o.rx)**2+((y-o.y)/o.ry)**2;
      if(d<=best){best=d;chosen=o.id}
    }
    return chosen;
  }
  window.AuroraGifts={draw,hit};
})();
