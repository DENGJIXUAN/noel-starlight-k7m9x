// Unit-sized parcels. The camera looks down at the lid for positive pitch.
function drawParcel(ctx,x,y,size,yaw,pitch,roll,palette){
  if(!(size>0)||ctx.globalAlpha===0)return;
  const {sin,cos}=Math;
  const tones=drawParcel.tones||(drawParcel.tones=[
    // shaded paper, lit paper, lid, foil trim, ribbon shadow/midtone/highlight
    ['#570522','#b20d34','#f4454f','#ff9280','#974017','#f7ae3c','#fff4b6'],
    ['#003436','#007365','#12b491','#69ebbc','#97601f','#ffcf70','#fffbd5'],
    ['#231448','#5643b7','#8676ec','#c6b8ff','#60688b','#b5d5f7','#fffefe'],
    ['#8f4a1d','#e8a550','#ffdf95','#fff3c6','#690a28','#c21139','#ff7970']
  ]);
  const c=tones[palette&3], detail=size>=18, fine=size>=32;
  // Interpolated shades avoid abrupt color changes as a box turns.
  const shades=drawParcel.shades||(drawParcel.shades=tones.map(colors=>{
    const paper=colors.slice(0,4).map(hex=>hex.slice(1).match(/../g).map(x=>parseInt(x,16)));
    return Array.from({length:33},(_,n)=>paper.slice(1).map((high,i)=>
      'rgb('+high.map((v,k)=>Math.round(v+(paper[i][k]-v)*n/32)).join(',')+')'));
  }));
  const sy=sin(yaw),cy=cos(yaw),sp=sin(pitch),cp=cos(pitch);
  const eye=6, W=.49, L=.525, top=-.47, lip=-.30, bottom=.46;
  const alpha=ctx.globalAlpha;
  ctx.save();
  ctx.translate(x,y);ctx.rotate(roll);ctx.scale(size,size);
  ctx.lineJoin='round';
  // Orthogonal axes are rotated before the depth divide. Keep the two
  // horizontal axes separate so the near ribbon and its lid stay aligned.
  function project(X,Y,Z){
    const depth=Z*cy-X*sy;
    const k=eye/(eye-depth*cp+Y*sp);
    return [(X*cy+Z*sy)*k,(Y*cp+depth*sp)*k];
  }
  function polygon(points,paint,edge,width=.009){
    ctx.beginPath();ctx.moveTo(...points[0]);
    for(let i=1;i<points.length;i++)ctx.lineTo(...points[i]);
    ctx.closePath();ctx.fillStyle=paint;ctx.fill();
    if(edge){ctx.strokeStyle=edge;ctx.lineWidth=width;ctx.stroke()}
  }
  function gradient(a,b,first,last){
    const g=ctx.createLinearGradient(...a,...b);
    g.addColorStop(0,first);g.addColorStop(1,last);return g;
  }
  function ribbon(q,offset=.28){
    if(!detail){polygon(q,c[5]);return}
    const g=gradient(q[0],q[1],c[4],c[4]);
    g.addColorStop(.075,c[5]);g.addColorStop(offset,c[6]);
    g.addColorStop(.69,c[5]);g.addColorStop(.94,c[5]);
    polygon(q,g,fine?c[6]:null,.005);
  }
  function cap(isTop){
    const radius=isTop?L:W, height=isTop?top:bottom;
    const p=(u,v)=>project(u,height,v);
    const q=[p(-radius,-radius),p(radius,-radius),p(radius,radius),p(-radius,radius)];
    polygon(q,detail?gradient(q[0],q[2],c[isTop?3:1],c[isTop?1:0]):c[isTop?2:0],c[3]);
    const r=.091;
    ribbon([p(-r,-radius),p(r,-radius),p(r,radius),p(-r,radius)]);
    ribbon([p(-radius,-r),p(-radius,r),p(radius,r),p(radius,-r)],.42);
  }
  // Rotate each face's local coordinates in quarter turns around the lid.
  function side(axisX,axisZ,lid){
    const radius=lid?L:W;
    const nx=axisX*cy+axisZ*sy, nz=axisZ*cy-axisX*sy;
    if(nz*cp<=radius/eye)return;
    const p=(u,v)=>project(axisX*radius+axisZ*u,v,axisZ*radius-axisX*u);
    const panel=(a,b,d,e)=>[p(a,b),p(d,b),p(d,e),p(a,e)];
    const high=lid?top:lip, low=lid?lip:bottom;
    const face=panel(-radius,high,radius,low);
    const shade=Math.max(0,Math.min(1,.5+nx*cos(roll)-nz*sp*sin(roll)-.46*nz*cp));
    const ink=shades[palette&3][Math.round(32*shade)];
    let paper=ink[lid?1:0];
    if(detail){
      paper=gradient(face[0],face[2],ink[lid?2:1],ink[0]);
      if(!lid)paper.addColorStop(.45,ink[1]);
    }
    polygon(face,paper,ink[0],.012);
    if(fine&&!lid&&nz*cp>.27){
      // Foil stars on the wrapping paper, inset from seams and ribbon.
      ctx.globalAlpha=alpha*.75;
      for(let i=0;i<6;i++){
        const u=((i%3===1)?.365:.225)*(i<3?-1:1);
        const v=-.13+(i%3)*.206+(i>=3?.045:0),r=i%3===1?.039:.021;
        polygon([p(u,v-r*1.5),p(u+r*.24,v-r*.24),p(u+r,v),p(u+r*.24,v+r*.24),
          p(u,v+r*1.5),p(u-r*.24,v+r*.24),p(u-r,v),p(u-r*.24,v-r*.24)],c[6]);
      }
      ctx.globalAlpha=alpha;
    }
    ribbon(panel(-.091,high,.091,low),.28+.34*shade);
    if(!lid){
      ctx.globalAlpha=alpha*.36;
      polygon(panel(-radius,high,radius,high+.059),'#160821');
      ctx.globalAlpha=alpha;
    }else if(detail){
      polygon(panel(-radius,top,radius,top+.016),c[3]);
      polygon(panel(-radius,lip-.015,radius,lip),c[0]);
    }
  }
  function bow(){
    // Folded loops lie on a diagonal, with two short notched tails.
    const direction=sy*.91-cy*.415>0?1:-1;
    for(let sign of [direction,-direction]){
      const p=(u,v,z)=>project(sign*(u*.91-z*.415),top-v,sign*(u*.415+z*.91));
      if(detail){
        polygon([p(.01,.045,.01),p(.12,.059,.01),p(.37,.012,-.20),
          p(.266,.02,-.19),p(.27,.014,-.30)],c[5],c[4],.007);
      }
      const a=p(.025,.06,-.05),b=p(.19,.248,-.05),d=p(.329,.237,-.05);
      const e=p(.389,.131,-.05),f=p(.316,.031,-.05),g=p(.08,.035,-.05);
      if(!detail){polygon([a,b,d,e,f,g],c[5]);continue}
      const B=p(.17,.275,.075),D=p(.316,.267,.075),E=p(.38,.145,.075);
      polygon([a,b,d,e,f,g],c[4],c[5],.016);
      polygon([a,b,d,D,B,p(.032,.081,.074)],gradient(a,d,c[4],c[6]),c[6],.009);
      polygon([d,e,f,p(.31,.041,.076),E,D],gradient(D,f,c[6],c[4]),c[5],.01);
      polygon([g,f,e,p(.272,.083,-.065),a],c[5],c[6],.007);
      polygon([a,p(.19,.193,-.067),d,b],c[5],c[6],.006);
    }
    const k=project(0,top-.094,0);
    ctx.beginPath();ctx.ellipse(...k,.092,.074,.21,0,2*Math.PI);
    ctx.fillStyle=detail?gradient([k[0]-.04,k[1]-.05],[k[0]+.05,k[1]+.06],c[6],c[4]):c[6];
    ctx.fill();
  }
  if(sp<-top/eye)bow();
  if(sp<0){
    // The overhanging lid casts a shadow on the top of the paper.
    polygon([project(-L,lip,-L),project(L,lip,-L),project(L,lip,L),project(-L,lip,L)],c[0]);
  }
  for(let i=0;i<2;i++){
    const lid=i===1;
    side(0,cy>0?1:-1,lid);side(sy>0?-1:1,0,lid);
    if(!lid&&-sp>bottom/eye)cap(false);
  }
  if(sp>=-top/eye){cap(true);bow()}
  ctx.restore();
}
