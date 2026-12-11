export function depthFootStations(plan){
 const numeric=value=>Number.isFinite(Number(value))?Number(value):0;
 const footZ=[],footFrames=[];
 let cursor=0;
 for(let i=0;i<(plan?.feet?.length||0);i++){
  const depth=numeric(plan.feet[i])/1000;
  if(depth>0){footZ.push(cursor,cursor+depth);footFrames.push([cursor,cursor+depth]);cursor+=depth;}
  cursor+=numeric(plan.braces?.[i])/1000;
 }
 return {footZ,footFrames};
}

export function mekikLegacyStations(footZ,depth,hasExtra){
 return [...new Set([...(footZ.length?footZ:[0,depth]),...(hasExtra?[depth]:[])])];
}
