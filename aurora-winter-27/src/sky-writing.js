// A pair of comets breaks into a luminous signature over the lake.
(() => {
  'use strict';
  const { sin, cos, PI, min, max, exp } = Math;
  const tau = 2 * PI;
  const clamp = x => min(1, max(0, x));
  function ease(x) {
    x = clamp(x);
    return x*x*(3 - 2*x);
  }
  const gold = ['#ffba62', '#fff4cc', '#ffc197', '#fffefd'];
  const ice = ['#8affdc', '#b7e9ff', '#ffdc92', '#fffefd'];
  const cache = new Map();
  let active;

  // Sample the actual shaped word once, including the swash on the capital.
  // All positions are in units of the word width, so rotation needs no reset.
  function artwork(mode) {
    const name = mode === 'name';
    const label = name ? 'Aurora' : '2027';
    const canvas = document.createElement('canvas');
    const pen = canvas.getContext('2d', {willReadFrequently:true});
    if (!pen) return null;
    const face = name ? '300px Winter, cursive' : 'bold 295px Georgia, serif';
    pen.font = face;
    const m = pen.measureText(label);
    const asc = m.actualBoundingBoxAscent || 242;
    const desc = m.actualBoundingBoxDescent || 51;
    const left = m.actualBoundingBoxLeft || 0;
    const right = m.actualBoundingBoxRight || m.width;
    const width = canvas.width = Math.ceil(left + right + 36);
    const height = canvas.height = Math.ceil(asc + desc + 36);
    pen.font = face;
    const ink = pen.createLinearGradient(0, 0, width, height);
    ink.addColorStop(0, name ? '#ffc284' : '#84ffe1');
    ink.addColorStop(.35, '#fff5cc');
    ink.addColorStop(.6, '#fffdf2');
    ink.addColorStop(1, name ? '#ffbcab' : '#bfe9ff');
    pen.fillStyle = ink;
    pen.strokeStyle = ink;
    pen.lineWidth = 1.6;
    pen.strokeText(label, left+18, asc+18);
    pen.fillText(label, left+18, asc+18);

    // Reservoir sampling bounds work even when a system font is much heavier.
    const motes = [];
    let seed = 2027, seen = 0;
    const roll = () => (seed = (Math.imul(seed, 1664525)+1013904223) >>> 0)/4294967296;
    try {
      const px = pen.getImageData(0, 0, width, height).data;
      for (let y=2; y<height; y+=4) {
        for (let x=2; x<width; x+=4) {
          if (px[(y*width+x)*4+3]<110) continue;
          const i = ++seen <= 720 ? seen-1 : Math.floor(roll()*seen);
          if (i<720) motes[i] = { x:x/width-.5, y:(y-height/2)/width,
            phase:roll()*tau, size:.45+roll()*.85, seed:roll() };
        }
      }
    } catch { /* The signature and heart still work without pixel readback. */ }
    // Each third is representative of the whole word on slower devices.
    for (let i=motes.length-1; i>0; i--) {
      const j = Math.floor(roll()*(i+1));
      [motes[i],motes[j]] = [motes[j],motes[i]];
    }
    const art = {canvas, ratio:height/width, motes};
    cache.set(mode, art);
    return art;
  }
  function glint(c, x, y, r) {
    c.beginPath();
    c.moveTo(x-r, y);
    c.quadraticCurveTo(x,y,x,y-r*1.36);
    c.quadraticCurveTo(x,y,x+r,y);
    c.quadraticCurveTo(x,y,x,y+r*1.36);
    c.quadraticCurveTo(x,y,x-r,y);
    c.fill();
  }
  function comet(c, side, elapsed, size, height, unit, alpha) {
    const u = (elapsed - (side>0 ? .24 : .04))/.89;
    if (u<0 || u>1.4) return;
    const x = p => side*size*(.22+.30*p+.085*sin(PI*p));
    const y = p => height*(1-p)*(1-.53*p);
    c.fillStyle = side<0 ? '#fff0af' : '#cffff9';
    for (let n=0; n<25; n++) {
      const q = u-n*.016;
      if (q<0 || q>1) continue;
      c.globalAlpha = alpha*(1-n/25)**2;
      if (!n) glint(c,x(q),y(q),unit*10);
      const r = unit*(3-n*.09);
      c.fillRect(x(q)+sin(n*2.3)*n*.19-r/2, y(q), r, 2*r);
    }
  }
  function paint(c, s, art, mode, age) {
    const {w,h,span,crown,reduce,low} = s;
    const size = min(.735*w, .54*h, max(.40*h,1.14*span));
    const unit = max(.65,min(1.4,size/370));
    const half = .5*size*art.ratio;
    const center = min(.6*h,max(.422*h, crown+half+size*.089));
    const alpha = ease(age/.38)*(1-ease((age-5.35)/1.18));
    const hold = reduce ? alpha : alpha*ease((age-1.2)/.97)*(1-ease((age-4.6)/.82));
    const colors = mode==='name' ? gold : ice;
    c.translate(.5*w, center);
    // A broad, feathered patch of night keeps the script readable against
    // overlapping fireworks and the bright moving lights of the tree.
    c.save();
    c.scale(size*.83,half+size*.175);
    const night = c.createRadialGradient(0,0,0,0,0,1);
    night.addColorStop(0,'#03102eef');
    night.addColorStop(.49,'#07132bd9');
    night.addColorStop(1,'rgba(5,15,41,0)');
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = reduce ? hold : alpha*ease((age-.52)/.8);
    c.fillStyle = night;
    c.fillRect(-1,-1,2,2);
    c.restore();
    if (hold>0) {
      c.globalCompositeOperation = 'source-over';
      c.globalAlpha = hold;
      c.shadowColor = mode==='name' ? '#ff8847' : '#30dfe9';
      c.shadowBlur = unit*(low ? 6 : 14);
      c.drawImage(art.canvas,-size*.5,-half,size,2*half);
      c.shadowBlur = 0;
    }
    c.globalCompositeOperation = 'lighter';
    if (!reduce) {
      comet(c,-1,age,size,.76*h-center,unit,alpha);
      comet(c,1,age,size,.76*h-center,unit,alpha);
      const step = low ? 3 : w<600 ? 2 : 1;
      for (let i=0; i<art.motes.length; i+=step) {
        const p = art.motes[i], side = p.x<0 ? -1 : 1;
        const elapsed = age-(side<0 ? .93 : 1.13)-p.seed*.12;
        if (elapsed<0) continue;
        const q = clamp(elapsed/(.58+.45*p.size));
        const travel = 1-(1-q)**3;
        const fall = max(0,age-4.58-.64*p.seed);
        const fade = 1-clamp(fall/(.82+.58*p.size));
        if (fade<=0) continue;
        const x = size*(side*.52+(p.x-side*.52)*travel
          + fall*(.045*cos(p.phase)+.029));
        const y = size*(p.y*travel-q*(1-q)*(.45+.42*p.seed)
          +.13*fall*fall-.052*fall*sin(p.phase));
        const shine = .5+.5*sin(p.phase+age*(4+p.size*4));
        const r = unit*p.size*(1.34+.85*shine);
        c.fillStyle = colors[i%4];
        c.globalAlpha = alpha*fade*(.43+.57*shine);
        if (q<1 && i%4===0 && !low) {
          c.strokeStyle = colors[i%4];
          c.lineWidth = max(.6,unit*.72);
          c.beginPath(); c.moveTo(x,y);
          c.lineTo(x-size*(p.x-side*.52)*.09*(1-q)**2,
            y+size*.02*(1-2*q)*(1-q));
          c.stroke();
        }
        if (i%19===0 && shine>.73) glint(c,x,y,r*2.9);
        else c.fillRect(x-r/2,y-r/2,r,r);
      }
    }
    if(mode==='year' && hold>0){
      c.save();
      c.globalCompositeOperation='source-over';c.globalAlpha=hold;
      const fs=max(14,min(.061*size,29));
      c.textAlign='center';c.textBaseline='middle';
      c.font='500 '+fs+'px Georgia, "Songti SC", "SimSun", serif';
      c.fillStyle='#fff3ce';c.shadowColor='#020e25';c.shadowBlur=7;
      const y=half+fs*.85;
      c.lineJoin='round';c.lineWidth=fs*.19;
      c.strokeStyle='#0816349e';c.strokeText('Aurora，新年快乐！',0,y,size*.9);
      c.fillText('Aurora，新年快乐！',0,y,size*.9);
      c.restore();
    }
    // A final rose-gold heart rises from the flourish after the last letter.
    const reveal = reduce ? 1 : ease((age-1.52)/1.06);
    const scale = size*.0046;
    c.translate(size*(mode==='year'?.513:.47),mode==='year'?-half-size*.025:-min(half*.83,size*.158));
    c.rotate(.17);
    for (let n=0; n<66*reveal; n++) {
      const a = PI-tau*n/66;
      const x = 16*sin(a)**3*scale;
      const y = -(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a))*scale;
      const shine = reduce ? .65 : .5+.5*cos(8*age+n*.51);
      c.globalAlpha = alpha*(.62+.38*shine);
      c.fillStyle = n%4 ? '#ff9c9a' : '#fff5ce';
      const r = unit*(1.55+shine*1.36);
      if (n%13===0 || n+1>=66*reveal) glint(c,x,y,r*2.3);
      else c.fillRect(x-r/2,y-r/2,r,r);
    }
  }
  window.AuroraSky = Object.freeze({
    start(mode='name') {
      active = {mode:mode==='year'?'year':'name', begin:performance.now()};
    },
    draw(ctx,s) {
      if (!active) return;
      const age = (performance.now()-active.begin)/1000;
      // The midnight greeting can also arrive while the tree is a galaxy.
      if (age>=6.53 || (active.mode==='name' && s.f>.65)) { active=null; return; }
      if (s.w<1 || s.h<1) return;
      const {mode}=active;
      const art = cache.get(mode) || artwork(mode);
      if (!art) { active=null; return; }
      ctx.save();
      try { paint(ctx,s,art,mode,age); }
      finally { ctx.restore(); }
    }
  });
  document.fonts?.ready?.then(() => cache.delete('name'));
})();
