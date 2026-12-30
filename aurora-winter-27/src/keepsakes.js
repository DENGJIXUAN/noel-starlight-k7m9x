// The ornaments turn with the same near-side branch projection as scene.js.
// Cache the detailed enamel, tissue and foil once. Only the mount and glints move.
(() => {
  'use strict';
  const {PI, sin, cos, min, max} = Math;
  const tau = PI * 2;
  const spots = [];
  const art = [];
  const clamp = x => min(1, max(0, x));
  const ease = x => (x = clamp(x), x*x*(3 - 2*x));
  function paint(c, colors, x, y, X, Y) {
    const g = c.createLinearGradient(x, y, X, Y);
    colors.forEach((v, i) => g.addColorStop(i/(colors.length-1), v));
    return g;
  }
  function dot(c, x, y, r, color) {
    c.fillStyle = color;
    c.beginPath(); c.arc(x, y, r, 0, tau); c.fill();
  }
  function glint(c, x, y, r) {
    c.save();
    c.translate(x, y);
    c.fillStyle = '#fffadd';
    c.beginPath(); c.moveTo(0, -r*1.36);
    for (let i=0; i<4; i++) {
      c.quadraticCurveTo(0, 0, r * (i%2 ? 1.36 : 1), 0);
      c.rotate(PI/2);
    }
    c.fill();
    c.restore();
  }
  function aura(c, x, y, rx, ry, inner, outer) {
    c.save(); c.translate(x, y); c.scale(rx, ry);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, inner); g.addColorStop(.55, outer);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle=g; c.fillRect(-1,-1,2,2); c.restore();
  }
  function monogram(c, x, y, size, color) {
    c.save(); c.translate(x, y); c.scale(size, size);
    c.strokeStyle=color; c.lineWidth=.155;
    c.beginPath(); c.moveTo(-.94,.65);
    c.bezierCurveTo(-.68,1.23,-.41,.28,.33,-.95);
    c.bezierCurveTo(.14,.8,.32,1.18,.84,.5);
    c.moveTo(-.72,.32); c.quadraticCurveTo(-.42,.05,.54,.14);
    c.stroke(); c.restore();
  }
  const metal = ['#fffde0','#ffd887','#af5f1e','#ffe8a1','#fffed5','#a44912','#ffbf5d'];
  function jewel(c, kind) {
    const ruby = kind === 3, star = kind === 4;
    const palette = ruby
      ? ['#fff4eb','#ff99a4','#ed2a57','#ab0937','#5c0923','#ff7783']
      : star ? ['#fffef5','#fff4c3','#ffd162','#f6a12d','#bb530a','#ffe8a2']
      : ['#ecfff8','#91ffeb','#12c9ae','#007369','#00323c','#45edc5'];
    aura(c, 0, 0, 2, 2, '#fff6bbbc', '#ffb45c32');
    const rim=paint(c,metal,-.73,-.9,.66,.94);
    const crown=ruby?-.51:star?-.99:-.94;
    c.strokeStyle=rim; c.lineWidth=.083;
    c.beginPath(); c.arc(0, crown-.13,.127,0,tau); c.stroke();
    c.fillStyle=rim; c.fillRect(-.15,crown-.09,.30,.23);
    c.beginPath();
    if (ruby) {
      c.moveTo(0,.94);
      c.bezierCurveTo(-.35,.62,-1.06,.13,-.97,-.42);
      c.bezierCurveTo(-.9,-.98,-.27,-1.02,0,-.55);
      c.bezierCurveTo(.27,-1.02,.9,-.98,.97,-.42);
      c.bezierCurveTo(1.06,.13,.35,.62,0,.94);
    } else if (star) {
      for(let i=0;i<10;i++) {
        const a=i*PI/5,r=i%2?.52:1.08;
        c.lineTo(sin(a)*r,-cos(a)*r);
      }
    } else {
      c.ellipse(0,0,.91,1.01,0,0,tau);
    }
    c.closePath();
    c.lineWidth=.245; c.strokeStyle='#613915'; c.stroke();
    c.lineWidth=.185; c.strokeStyle=rim; c.stroke();
    const enamel=c.createRadialGradient(-.45,-.62,.03,-.06,-.2,1.31);
    palette.forEach((v,i)=>enamel.addColorStop(i/(palette.length-1),v));
    c.fillStyle=enamel; c.fill();
    c.lineWidth=.05; c.strokeStyle='#fff3b6'; c.stroke();
    c.save(); c.clip();
    if(star) {
      for (let i=0;i<10;i++) {
        const a=i*PI/5,b=(i+1)*PI/5;
        c.fillStyle=i%2?'#8b33164a':'#fffce6ab';
        c.beginPath(); c.moveTo(0,0);
        c.lineTo(sin(a)*1.4,-cos(a)*1.4);
        c.lineTo(sin(b)*1.4,-cos(b)*1.4);
        c.fill();
      }
      dot(c,0,0,.22,rim); dot(c,0,0,.137,'#0a968a');
      dot(c,-.04,-.053,.05,'#fff');
    } else {
      const sheen=paint(c,['#ffffffba','#ffffff05'],0,-.82,0,.3);
      c.fillStyle=sheen;
      c.beginPath(); c.ellipse(-.22,-.59,1.04,.6,-.34,0,tau); c.fill();
      c.strokeStyle=rim; c.lineWidth=.036;
      c.beginPath(); c.arc(.02,-.26,.84,.27,1.17); c.stroke();
      if (ruby) {
        glint(c,.36,-.23,.19); glint(c,.54,-.46,.103);
        dot(c,.58,-.16,.042,'#fff5bf');
      } else {
        monogram(c,0,.065,.66,'#004941');
        monogram(c,0,.02,.66,'#fff4b8');
      }
    }
    c.restore();
    dot(c,-.47,-.58,.09,'#fffef0');
  }
  function present(c, kind) {
    const dir = kind===2 ? -1 : 1;
    const hue = [0,1,3][kind];
    aura(c,0,.59,1.06,.176,'#031332d6','#0519439c');
    aura(c,-.03,-.15,1.02,.87,'#ffefb3a1','#fff1aa20');
    c.save(); c.scale(.01,.01);
    drawParcel(c,0,0,100,[.40,-.14,-.48][kind],.26,0,hue);
    c.restore();
    // The keepsake tag hangs from the knot and rests on the near face.
    c.strokeStyle='#693b18'; c.lineWidth=.022;
    c.beginPath(); c.moveTo(-.03,-.53);
    c.quadraticCurveTo(.31*dir,-.33,.235*dir,-.10);
    c.stroke(); c.lineWidth=.012; c.strokeStyle='#fff1ad'; c.stroke();
    c.save(); c.translate(dir*.232,-.12); c.rotate(-.25*dir);
    c.beginPath(); c.moveTo(-.062,0); c.lineTo(.062,0);
    c.lineTo(.15,.089); c.lineTo(.15,.40); c.lineTo(-.15,.40);
    c.lineTo(-.15,.089); c.closePath();
    c.fillStyle=paint(c,['#ffdb87','#fff7d8','#ffc65e'],-.1,.02,.10,.38);
    c.fill(); c.lineWidth=.015; c.strokeStyle='#9f571f'; c.stroke();
    dot(c,0,.061,.025,'#874616');
    monogram(c,0,.237,.119,kind===1?'#005548':'#8f1539');
    c.restore();
  }
  function sprite(kind) {
    if (art[kind]) return art[kind];
    const canvas=document.createElement('canvas');
    const box=kind<3;
    canvas.width=canvas.height=box?384:240;
    const c=canvas.getContext('2d');
    const scale=canvas.width/(box?2.24:4.1);
    c.translate(canvas.width/2, canvas.height/2);
    c.scale(scale, scale);
    c.lineCap='round'; c.lineJoin='round';
    if(box)present(c,kind); else jewel(c,kind);
    return art[kind]=canvas;
  }
  function stamp(c,id,x,y,s,rotation,opacity,sparkle) {
    const box=id<3,side=s*(box?2.24:4.1);
    c.save(); c.globalAlpha=opacity; c.translate(x,y); c.rotate(rotation);
    c.drawImage(sprite(id),-side/2,-side/2,side,side);
    if(sparkle>.01) {
      c.globalAlpha*=sparkle;
      glint(c,-s*(box?.19:.47),-s*(box?.61:.58),s*(box?.12:.43));
    }
    c.restore();
  }
  // Use one circular spotlight per pendant, expanded around small touch targets.
  function remember(id,x,y,rx,ry,touch) {
    const pad=touch?22:14;
    spots.push({id,x,y,rx:max(pad,rx),ry:max(pad,ry)});
  }
  const rows=[[5,.247,-.88],[3,.457,.58],[4,.67,-.16]];
  function draw(c,{w,h,t,top,span,base,angle,tilt,f,reduce,touch}) {
    spots.length=0;
    if(!(span>0) || f>=.34)return;
    const opacity=1-ease(f/.34);
    const time=reduce?0:t;
    const compact=1-ease((span-130)/155);
    const radius=min(22,max(touch?11:9,span*.041),span*.075);
    c.save(); c.globalCompositeOperation='source-over';
    for(const [id,level,phase] of rows) {
      const u=level*(1-.21*compact);
      const d=.42*u+.012;
      for(let j=0;j<3;j++) {
        const a=angle+phase+j*tau/3,z=cos(a);
        if(z<-.11)continue;
        const alpha=opacity*ease((z+.11)/.395);
        const x=w*.5+span*d*sin(a)*(1+.11*z*d);
        const y=top+span*(u+z*d*(.105+tilt));
        const r=radius*(.88+.13*z);
        const wave=time*1.7+j*3.72+id*1.85;
        const sway=reduce?0:.067*sin(wave)+tilt*.26;
        const px=x+r*2.21*sin(sway),py=y+r*2.21*(1-cos(sway));
        c.globalAlpha=alpha; c.lineWidth=max(.82,r*.06);
        c.strokeStyle='#ffe4a5';
        c.beginPath(); c.moveTo(x,y-r*2.21); c.lineTo(px,py); c.stroke();
        dot(c,x,y-r*2.21,r*.1,'#fff7d3');
        stamp(c,id,px,py,r,sway,alpha,reduce?0:ease((sin(wave*.82)-.69)/.31));
        if(alpha>.48)remember(id,px,py,r*1.19,r*1.23,touch);
      }
    }
    // Keep the three boxes on the ground as the viewer turns the tree.
    const s=min(79,w*.128,max(31,span*.137),span*.213);
    const gap=min(w*.5-.82*s,max(1.58*s,span*(.262+.17*compact)));
    for(const id of [0,2,1]) {
      const size=s*[.93,1.07,.89][id];
      const x=w*.5+(id-1)*gap, y=base-size*.54-(id===1?0:span*.026);
      const sparkle=reduce?0:ease((sin(time*1.83+id*2.1)-.76)/.24);
      stamp(c,id,x,y,size,0,opacity,sparkle);
      if(opacity>.48)remember(id,x,y-size*.052,size*.71,size*.75,touch);
    }
    c.restore();
  }
  function hit(x,y) {
    let chosen=-1, best=1;
    for (const o of spots) {
      const d=((x-o.x)/o.rx)**2+((y-o.y)/o.ry)**2;
      if(d<=best){best=d;chosen=o.id}
    }
    return chosen;
  }
  window.AuroraGifts = {draw,hit};
})();
