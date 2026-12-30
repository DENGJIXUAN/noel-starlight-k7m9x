// Soft curtains of light high over the snowy valley.
window.AuroraLights=(()=>{
  const {sin,cos,exp}=Math;
  let sheets=[];
  function sheet(side){
    const a=document.createElement('canvas');
    a.width=690;a.height=412;
    const c=a.getContext('2d');
    c.globalCompositeOperation='lighter';
    for(let j=0;j<2;j++)for(let i=0;i<680;i++){
      const u=i/680;
      const y= (side?241:286)-u*160 +22*sin(u*9+j)+18*cos(u*16+j*1.7)+9*cos(u*26)+j*58;
      const tall=85+95*(.5+.5*cos(u*11+j));
      const alpha=(1-u**1.3)*(.23+.14*sin(u*17)+.04*sin(i*.63)+.045*cos(i*.18))*(j?.52:.89);
      if(alpha<.005)continue;
      const g=c.createLinearGradient(i,y-tall,i,y+24);
      g.addColorStop(0,'#4648ee00');
      g.addColorStop(.46,side?'#8773ff80':'#3288e274');
      g.addColorStop(.81,side?'#73ebf8cc':'#57fdd8e6');
      g.addColorStop(.871,side?'#8cfdecaf':'#80ffd9cb');
      g.addColorStop(1,'#3ccef000');c.fillStyle=g;
      c.globalAlpha=alpha;c.fillRect(i,y-tall,1,tall+24);
    }
    return a;
  }
  return {paint(c,w,h,t,reduce,f){
    if(!sheets.length)sheets=[sheet(0),sheet(1)];
    if(reduce)t=0;
    c.save();c.globalCompositeOperation='lighter';
    for(let side=0;side<2;side++){
      c.save();
      c.globalAlpha=(side?.82:.66)*(.88+.12*cos(.47*t+side*3))*(1-.7*f);
      const W=w*(w<h?.81:.605);
      if(side){c.translate(w,0);c.scale(-1,1)}
      c.drawImage(sheets[side],-W*.055,h*(.015+.022*sin(t*.28+side*2)),W*(1+.044*cos(.29*t)),h*(w<h?.48:.62));
      c.restore();
    }
    c.restore();
  }}
})();
