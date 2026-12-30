// Illustrate each letter using the landscape already visible on the page.
(() => {
  'use strict';
  const sky = $('#letterSky'), box = $('#letters'), photo = $('#landscape');
  const {sin,cos,PI,min,max}=Math;
  let last=0;
  const tones=['#1e66a7','#502a97','#009782','#ff8612','#e33671','#265be3','#167da1','#7437d3'];
  function paint(page=last) {
    last=page;
    if(!box.open)return;
    const w=sky.clientWidth,h=sky.clientHeight;
    if(!w||!h)return;
    const d=min(2,devicePixelRatio||1);
    sky.width=Math.round(w*d);sky.height=Math.round(h*d);
    const c=sky.getContext('2d');
    if(!c)return;
    c.scale(d,d);
    const wash=c.createLinearGradient(0,0,0,h);
    wash.addColorStop(0,'#001028');wash.addColorStop(1,'#135283');
    c.fillStyle=wash;c.fillRect(0,0,w,h);
    if(photo.complete&&photo.naturalWidth){
      const scale=max(w/photo.naturalWidth,h/photo.naturalHeight)*[1.09,1.55,1.1,1.36,1.1,1.44,1.43,1.13][page];
      const W=photo.naturalWidth*scale,H=photo.naturalHeight*scale;
      const x=(w-W)*[.55,.1,.17,.92,.83,.5,.14,.77][page];
      // Place the shore near the lower edge, including on a tall phone.
      const y=min(0,max(h-H,h*.855-H*[.80,.83,.78,.77,.83,.72,.79,.8][page]));
      c.globalAlpha=.95;c.drawImage(photo,x,y,W,H);c.globalAlpha=1;
    }
    c.fillStyle='#00143755';c.fillRect(0,0,w,h);
    c.globalCompositeOperation='screen';
    const hue=tones[page];
    function halo(x,y,r,col) {
      const brush=c.createRadialGradient(x,y,0,x,y,r);
      brush.addColorStop(0,col);brush.addColorStop(1,col.slice(0,7)+'00');
      c.fillStyle=brush;c.fillRect(x-r,y-r,r*2,r*2);
    }
    halo(w*.66,h*.82,w*.73,hue+'9a');
    halo(w*.15,h*.35,w*.56,hue+'55');
    let seed=7901+page*99;
    const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    function sparkle(x,y,r,light){
      c.save();c.translate(x,y);c.fillStyle=light;
      c.beginPath();c.moveTo(0,-r);
      c.quadraticCurveTo(.08*r,-.08*r,r*.72,0);
      c.quadraticCurveTo(.08*r,.08*r,0,r);
      c.quadraticCurveTo(-.08*r,.08*r,-r*.72,0);
      c.quadraticCurveTo(-.08*r,-.08*r,0,-r);c.fill();c.restore();
    }
    for(let j=0;j<130;j++){
      const x=w*random(),y=h*random(),r=random();
      if(y>.32*h&&y<.71*h&&x>.12*w&&x<.88*w)continue;
      c.fillStyle=r>.52?'#ffe2aeae':'#bddfffa5';c.fillRect(x,y,r+.46,r+.46);
      if(j%16===0)sparkle(x,y,2+r*2.9,'#ffdeb5d9')
    }
    // Each illustration sits above the lettering, clear of the postmark.
    const tall=w<h,cy=tall?h*.33:h*.199,cx=w*.512,unit=min(19,h*.1,w*.048);
    const gold='#ffe9b9';
    halo(cx,cy,unit*2.3,'#ffb94b38');
    c.strokeStyle=gold;c.lineWidth=1.12;c.lineCap='round';c.lineJoin='round';
    if(page===1){
      c.beginPath();c.arc(cx,cy,unit,PI*.33,PI*1.6);
      c.quadraticCurveTo(cx-unit*.39,cy+unit*.32,cx+unit*.51,cy+unit*.86);
      c.fillStyle=gold;c.fill();
      sparkle(cx+.59*unit,cy-.39*unit,unit*.44,gold);
    }else if(page===2){
      for(let j=0;j<4;j++){
        c.beginPath();c.strokeStyle=['#7bffda','#f7f2b7','#8fe1ff','#dcaaff'][j];
        for(let i=0;i<52;i++){
          const u=i/51;
          c.lineTo(cx+unit*(u-.5)*5,cy+unit*(sin(u*6.7+j*.45)*.42+j*.09-.12))
        }
        c.stroke();
      }
    }else if(page===4){
      c.beginPath();
      for(let j=0;j<72;j++){
        const u=PI*2*j/71;
        c.lineTo(cx+unit*sin(u)**3,cy-unit*(13*cos(u)-5*cos(2*u)-2*cos(3*u)-cos(4*u))/16);
      }
      c.stroke();sparkle(cx+unit*.85,cy-unit*.6,unit*.4,gold);
    }else if(page===6){
      c.beginPath();c.arc(cx,cy,unit*1.08,0,PI*2);c.stroke();
      c.font=unit*1.56+'px Winter,serif';c.fillStyle=gold;c.textAlign='center';c.fillText('A',cx-2,cy+unit*.5);
    }else if(page===7){
      for(const sign of [-1,1]){
        const x=tall?cx+unit*2*sign:w*(sign===1?.86:.14);
        const y=tall?cy:h*.72;
        for(let i=0;i<34;i++){
          const a=i*PI/17,r=unit*(1+random());
          c.strokeStyle=i%3?'#ffe5a3ce':'#fd8b91';c.lineWidth=.85;
          c.beginPath();c.moveTo(x+r*.2*cos(a),y+r*.2*sin(a));
          c.quadraticCurveTo(x+r*.7*cos(a),y+r*.7*sin(a),x+r*cos(a),y+r*sin(a)+r*.14);c.stroke();
        }
        sparkle(x,y,unit*.62,'#ffdc9b')
      }
    }else if(page===0){
      for(let i=0;i<6;i++){
        c.save();c.translate(cx,cy);c.rotate(i*PI/3);c.scale(unit,unit);c.lineWidth=1.1/unit;
        c.beginPath();c.moveTo(0,0);c.lineTo(0,-1);
        c.moveTo(-.25,-.81);c.lineTo(0,-.55);c.lineTo(.25,-.81);c.stroke();c.restore();
      }
    }else{
      for(let i=-2;i<=2;i++)sparkle(cx+unit*1.35*i,cy+unit*.2*sin(i*1.7),unit*(i?.39:1.15),gold);
      if(page===5){
        c.beginPath();c.moveTo(cx,cy);c.lineTo(cx+w*.207,cy-h*.13);c.strokeStyle='#ffeaaf91';c.stroke();
      }
    }
  }
  const refresh=()=>paint(last);
  if('ResizeObserver' in window)new ResizeObserver(refresh).observe(sky);
  else window.addEventListener('resize',refresh);
  photo.addEventListener('load',refresh);
  document.fonts?.ready.then(refresh);
  window.paintLetter=paint;
})();
