// Axis clearance to the closest surface over the ENTIRE moving row footprint.
// A centre ray misses the high end of a skew wall and narrower column faces.
export function directionalWalls552(box,edges){
 const result={left:-Infinity,right:Infinity,top:-Infinity,bottom:Infinity};
 const consider=(direction,value,at)=>{
  const low=direction==='left'||direction==='top',boundary=box[direction];
  if(low?value>boundary+1e-8:value<boundary-1e-8)return;
  if(low?value>result[direction]:value<result[direction]){result[direction]=value;result[direction+'At']=at;}
 };
 for(const {a,b} of edges){
  if(![a?.x,a?.y,b?.x,b?.y].every(Number.isFinite))continue;
  for(const vertical of [false,true]){
   const transverse=vertical?'x':'y',axis=vertical?'y':'x',delta=b[transverse]-a[transverse];
   // Use the wall's facing direction. A shallow CAD slope is still a
   // top/bottom wall; clipping its touching corner must not invent a side wall.
   if(Math.abs(b[axis]-a[axis])>Math.abs(delta)+1e-10)continue;
   if(Math.abs(delta)<1e-10)continue;
   const lo=vertical?box.left:box.top,hi=vertical?box.right:box.bottom;
   const t0=Math.max(0,Math.min((lo-a[transverse])/delta,(hi-a[transverse])/delta));
   const t1=Math.min(1,Math.max((lo-a[transverse])/delta,(hi-a[transverse])/delta));
   if(t0>t1+1e-10)continue;
   for(const t of [t0,t1]){
    const value=a[axis]+t*(b[axis]-a[axis]),at=a[transverse]+t*delta;
    consider(vertical?'top':'left',value,at);consider(vertical?'bottom':'right',value,at);
   }
  }
 }
 return result;
}
