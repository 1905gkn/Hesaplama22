// Rendering quality only: saved engineering geometry and export data stay exact.
export function adaptiveRenderQuality({renderer,render=()=>{},idleRatio=1.5,motionPixelError=1.5,mode,env=globalThis}){
 const deviceRatio=Number(env.devicePixelRatio)||1;
 const ratioForMode=()=>Math.min(deviceRatio,mode==="lite"?.75:mode==="standard"?1:idleRatio);
 const idleError=()=>mode==="lite"?2.5:mode==="standard"?1.25:.35;
 let idle=ratioForMode();
 let ratio=idle,moving=false,active=true,timer=null,last=null,samples=[],slow=0,disposed=false;
 let motionRatio=Math.min(idle,1),error=motionPixelError,lastGpuSample=0,trianglePressure=1;
 const triangleTarget=()=>mode==="lite"?8000000:mode==="standard"?15000000:null;
 const pixelError=()=>{
  if(!moving)return idleError();
  const base=mode==="lite"?Math.max(3,error):error;
  return triangleTarget()?Math.max(base,Math.min(mode==="lite"?8:6,base*trianglePressure)):base;
 };
 const publish=()=>Object.assign(renderer.domElement.dataset,{renderPixelRatio:String(ratio),renderQuality:moving?'moving':'settled',motionPixelError:String(pixelError()),triangleTarget:String(triangleTarget()||'')});
 const setRatio=value=>{if(ratio!==value||renderer.getPixelRatio?.()!==value){ratio=value;renderer.setPixelRatio(value);}publish();};
 const clear=()=>{if(timer!==null)env.clearTimeout(timer);timer=null;};
 const settle=()=>{clear();timer=env.setTimeout(()=>{timer=null;if(!active||disposed)return;moving=false;last=null;setRatio(idle);render();},220);};
 return {
  move(){if(!active||disposed)return;if(!moving){last=null;slow=0;samples=[];}moving=true;setRatio(motionRatio);settle();},
  isMoving(){return moving;},
  setMode(value){if(mode===value)return;mode=value;trianglePressure=1;idle=ratioForMode();motionRatio=Math.min(idle,1);setRatio(moving?motionRatio:idle);render();},
  frame(now){
   if(!active||disposed||!moving){last=null;return;}
   const interval=last===null?0:now-last;last=now;
   // Observed RAF intervals are diagnostic only: event-driven frames are not continuous FPS.
   if(interval>=5&&interval<1000){samples.push(interval);if(samples.length>90)samples.shift();
   }
   publish();
  },
  cost(cpuMs,gpuMs,gpuSample=0){
   if(!active||disposed||!moving)return;
   const freshGpu=gpuSample!==lastGpuSample&&gpuMs!==null;lastGpuSample=gpuSample;
   if(freshGpu&&gpuMs>=50)slow+=8;
   else if(freshGpu&&gpuMs>25)slow+=4;
   else if(cpuMs>25)slow++;
   else if(freshGpu)slow=Math.max(0,slow-2);
   if(slow>=8){
    const nextRatio=Math.max(Math.min(idle,.65),Math.round((motionRatio-.15)*100)/100);
    const nextError=Math.min(3,error+.5);slow=0;
    if(nextRatio===motionRatio&&nextError===error)return;
    motionRatio=nextRatio;error=nextError;setRatio(motionRatio);render();
   }
  },
  observeTriangles(count){
   const target=triangleTarget();
   if(!active||disposed||!target||!Number.isFinite(count))return;
   // Apply on the next scheduled camera frame. Avoid retrying the same draw.
   if(moving&&count>target)trianglePressure=Math.min(4,trianglePressure*1.5);
   else if(!moving&&count<target/4)trianglePressure=Math.max(1,trianglePressure/1.5);
  },
  pixelError,
  stats(){const sorted=[...samples].sort((a,b)=>a-b),p=q=>sorted.length?sorted[Math.min(sorted.length-1,Math.floor((sorted.length-1)*q))]:null;return {moving,pixelRatio:ratio,motionPixelRatio:motionRatio,pixelError:pixelError(),triangleTarget:triangleTarget(),frameSamples:sorted.length,frameP50Ms:p(.5),frameP95Ms:p(.95)};},
  pause(value=true){active=!value;clear();moving=false;last=null;if(active){setRatio(idle);render();}},
  dispose(){disposed=true;active=false;clear();}
 };
}
