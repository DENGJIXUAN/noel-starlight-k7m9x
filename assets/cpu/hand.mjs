// Single-hand CPU inference using MediaPipe's two TFLite models with LiteRT.js.
// Local, same-directory files only. No camera access or frame uploads.
import {loadLiteRt,loadAndCompile,Tensor} from './litert.js';
const asset=name=>new URL(name,import.meta.url).href;
let runtime;
const noHand=()=>({landmarks:[],gestures:[],handedness:[]});

function makeInput(size){
  const canvas=typeof document==='undefined'?new OffscreenCanvas(size,size):document.createElement('canvas');
  canvas.width=canvas.height=size;
  const c=canvas.getContext('2d',{alpha:false,willReadFrequently:true});
  const rgb=new Float32Array(size*size*3);
  return (image,cx,cy,side,angle)=>{
    c.setTransform(1,0,0,1,0,0);
    c.fillStyle='#000';c.fillRect(0,0,size,size);
    c.translate(size*.5,size*.5);
    c.scale(size/side,size/side);
    c.rotate(-angle);
    c.drawImage(image,-cx,-cy);
    const px=c.getImageData(0,0,size,size).data;
    for(let i=0,j=0;i<px.length;i+=4){
      rgb[j++]=px[i]/255;rgb[j++]=px[i+1]/255;rgb[j++]=px[i+2]/255;
    }
    return new Tensor(rgb,[1,size,size,3]);
  };
}

async function infer(model,input){
  let outputs;
  try {
    outputs=await model.run(input);
    return outputs.map(t=>t.toTypedArray().slice());
  }finally{
    outputs?.forEach(t=>t.delete());
    input.delete();
  }
}

// BlazePalm: 2 anchors/cell at stride 8, 6 at stride 16. The first
// and third keypoints point from the wrist towards the middle finger.
function palmRegion(boxes,logits,width,height){
  let index=0;
  for(let i=1;i<logits.length;i++)if(logits[i]>logits[index])index=i;
  const confidence=1/(1+Math.exp(-logits[index]));
  if(confidence<.48)return null;
  const small=index<1152;
  const cell=small?Math.floor(index/2):Math.floor((index-1152)/6);
  const cols=small?24:12,stride=192/cols;
  const local=boxes.subarray(index*18,index*18+18);
  const ratio=Math.max(width,height)/192;
  const angle=Math.atan2(local[9]-local[5],local[8]-local[4])+Math.PI/2;
  const w=local[2]*ratio,h=local[3]*ratio;
  const cx=width/2+((cell%cols+.5)*stride+local[0]-96)*ratio+Math.sin(angle)*.5*h;
  const cy=height/2+((Math.floor(cell/cols)+.5)*stride+local[1]-96)*ratio-Math.cos(angle)*.5*h;
  const side=2.6*Math.max(w,h);
  if(!(side>4))return null;
  return {cx,cy,side,angle,confidence};
}

function classify(points,debug){
  const distance=(a,b=0)=>Math.hypot(points[3*a]-points[3*b],points[3*a+1]-points[3*b+1]);
  const lengths=[8,12,16,20].map(t=>distance(t)/Math.max(1,distance(t-2)));
  const [i,m,r,p]=lengths;
  const spread=distance(8,12)/Math.max(1,distance(5,17));
  if(debug) console.log('shape',lengths.map(v=>v.toFixed(2)).join(' '),'spread',spread.toFixed(2));
  if(lengths.every(v=>v>1.14))return 'Open_Palm';
  if(i>1.14&&m>1.14&&r<1.01&&p<1.01&&spread>.32)return 'Victory';
  if(lengths.every(v=>v<1.02))return 'Closed_Fist';
  return 'None';
}

export async function createHand({debug=false}={}){
  runtime??=loadLiteRt(asset('litert_wasm_compat_internal.js')).catch(e=>{runtime=null;throw e});
  await runtime;
  const detector=await loadAndCompile(asset('hand_detector.task'),{accelerator:'wasm'});
  let landmarker;
  try{landmarker=await loadAndCompile(asset('hand_landmarks_detector.task'),{accelerator:'wasm'})}
  catch(e){detector.delete();throw e}
  const palmInput=makeInput(192),handInput=makeInput(224);
  let closed=false,busy=false;
  const dispose=()=>{landmarker.delete();detector.delete()};
  return {
    async recognizeForVideo(image,time){
      if(closed)throw new Error('Hand model is closed');
      if(busy)throw new Error('Wait for the previous gesture frame before starting another');
      const width=image.videoWidth||image.naturalWidth||image.width,height=image.videoHeight||image.naturalHeight||image.height;
      if(!width||!height)return noHand();
      busy=true;
      try{
        const [boxes,logits]=await infer(detector,palmInput(image,width/2,height/2,Math.max(width,height),0));
        const region=palmRegion(boxes,logits,width,height);
        if(debug)console.log('palm',JSON.stringify(region));
        if(!region||closed)return noHand();
        const {cx,cy,side,angle}=region;
        const [xyz,found,hand]=await infer(landmarker,handInput(image,cx,cy,side,angle));
        if(debug)console.log('hand score',found[0]);
        if(found[0]<.5||closed)return noHand();
        const scale=side/224,c=Math.cos(angle),s=Math.sin(angle);
        const points=Array.from({length:21},(_,i)=>{
          const u=xyz[i*3]-112,v=xyz[i*3+1]-112;
          return {x:(cx+scale*(c*u-s*v))/width,y:(cy+scale*(s*u+c*v))/height,z:xyz[i*3+2]*scale/(.4*width)};
        });
        // Score is confidence that a hand is present, not a calibrated gesture probability.
        const categoryName=classify(xyz,debug);
        return {landmarks:[points],gestures:[[{categoryName,score:found[0]}]],
          handedness:[[{categoryName:hand[0]>.5?'Right':'Left',score:Math.max(hand[0],1-hand[0])}]]};
      }finally{busy=false;if(closed)dispose()}
    },
    close(){if(!closed){closed=true;if(!busy)dispose()}}
  };
}
