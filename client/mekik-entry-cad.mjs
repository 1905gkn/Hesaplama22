import {mekikLegacyStations} from './mekik-legacy-stations.mjs';
const mirroredTemplates=new WeakMap();

export function mirrorMekikEntryTemplate(template){
 if(mirroredTemplates.has(template))return mirroredTemplates.get(template);
 const geometries=template.geometries.map(source=>{
  const geometry=source.clone().scale(-1,1,1);
  const index=geometry.getIndex();
  const triangles=Array.from({length:index?.count??geometry.attributes.position.count},(_,i)=>{
   const corner=i%3;
   const vertex=corner===1?i+1:corner===2?i-1:i;
   return index?index.getX(vertex):vertex;
  });
  geometry.setIndex(triangles);
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
 });
 const mirrored={...template,geometries};
 mirroredTemplates.set(template,mirrored);
 return mirrored;
}

export function mekikEntryFaces(r,post){
 const stepped=r.mekikStepped;
 const stations=stepped
  ? [stepped.frames[0].start/1000,r.hasExtra?r.depth:stepped.frames.at(-1).end/1000]
  : mekikLegacyStations(r.footZ,r.depth,r.hasExtra).sort((a,b)=>a-b);
 const clamp=position=>Math.max(r.foot/2,Math.min(r.depth-r.foot/2,position));
 const entries=[{station:clamp(stations[0]),direction:1}];
 const rear=clamp(stations.at(-1));
 if(String(r.systemType||'fifo').toLowerCase()!=='filo'&&rear>entries[0].station)entries.push({station:rear,direction:-1});
 const web=post.frontHoleFace??.06;
 const center=post.postCenters?.[0]??.02;
 return entries.map(entry=>({...entry,face:entry.station-r.depth/2+(entry.direction>0?2*center-web:web)}));
}

export function reachesEntry(r,run,{station,direction}){
 const clamp=at=>Math.max(r.foot/2,Math.min(r.depth-r.foot/2,at));
 return run.supports?.some(at=>Math.abs(clamp(at/1000)-station)<.001)
  ||direction<0&&r.hasExtra&&run.end/1000>=station;
}

export function mekikRailSpan(r,entries,start,end,run){
 for(const entry of entries){
  if(run&&!reachesEntry(r,run,entry))continue;
  const face=entry.face+r.depth/2;
  if(entry.direction>0)start=Math.max(start,face);
  else end=Math.min(end,face);
 }
 return [start,end];
}

export function mekikEntryPlacements(r,post){
 const stepped=r.mekikStepped;
 const entries=mekikEntryFaces(r,post);
 const pitch=(r.width-r.foot)/r.bays;
 const placements=[];
 for(let lane=0;lane<r.bays;lane++){
  const floors=stepped?.lanes?.[lane]?.model.floors??stepped?.floors;
  for(const floor of floors??r.floors.map(y=>({y:y*1000}))){
   for(const entry of entries){
    if(floor.runs&&!floor.runs.some(run=>reachesEntry(r,run,entry)))continue;
    const {direction,face}=entry;
    const y=floor.y/1000;
    for(const inward of [1,-1]){
     const x=-(r.width-r.foot)/2+(lane+Number(inward<0))*pitch;
     const mirror=inward!==direction?'Mirror':'';
     const ry=direction<0?Math.PI:0;
     // Measured from the upright web and rail top in the supplied assembly.
     placements.push(
      {name:'mekikEntryConsole'+mirror,x:x+inward*(r.foot/2+.0855),y:y-(r.railHeight||.17)-.077,z:face+direction*.0125,ry,sx:1,sy:1,sz:1,color:r.beamColor},
      {name:'mekikPalletPad'+mirror,x:x+inward*(r.foot/2+.027735),y:y-.006,z:face+direction*.6,ry,sx:1,sy:1,sz:1,color:r.beamColor},
     );
    }
   }
  }
 }
 return placements;
}
