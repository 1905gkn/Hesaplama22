import {rackParts} from './layout-3d-geometry.mjs';
import {environmentParts} from './layout-3d-environment.mjs';
import {b2bFrameLayout} from './layout-3d-b2b-placement.mjs';
import {directionalWalls552} from './plan-wall-clearance.mjs';
const sq=(a,b)=>(a.x-b.x)**2+(a.z-b.z)**2;
export const frameMeasurementBasis='Raftan rafa';
export const palletMeasurementBasis='Paletten palete';
function rectangle(r,x,z,w,d){const c=Math.cos(r.angle),s=Math.sin(r.angle);return [[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]].map(([dx,dz])=>({x:r.x+(x+dx)*c+(z+dz)*s,z:r.z-(x+dx)*s+(z+dz)*c}));}
export function rackFootprints(r,basis){
 if(basis!==frameMeasurementBasis){
  const unique=new Map();for(const p of rackParts(r,{simple:true}))if(['load','product'].includes(p.kind)){const key=[p.x,p.z,p.w,p.d].join(':');if(!unique.has(key))unique.set(key,rectangle(r,p.x,p.z,p.w,p.d));}if(unique.size)return [...unique.values()];
 }
 if(r.system==='b2b'){const {depth,centers}=b2bFrameLayout(r);return centers.map(z=>rectangle(r,0,z,r.width,depth));}
 return [rectangle(r,0,0,r.width,r.depth)];
}
function inside(p,ring){let sign=0;for(let i=0;i<ring.length;i++){const a=ring[i],b=ring[(i+1)%ring.length],cross=(b.x-a.x)*(p.z-a.z)-(b.z-a.z)*(p.x-a.x);if(Math.abs(cross)<1e-10)continue;const next=Math.sign(cross);if(sign&&sign!==next)return false;sign=next;}return true;}
function nearest(p,a,b){const dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz||1)));return{x:a.x+t*dx,z:a.z+t*dz};}
function intersection(a,b,c,d){const dx=b.x-a.x,dz=b.z-a.z,ex=d.x-c.x,ez=d.z-c.z,den=dx*ez-dz*ex;if(Math.abs(den)<1e-12)return null;const t=((c.x-a.x)*ez-(c.z-a.z)*ex)/den,u=((c.x-a.x)*dz-(c.z-a.z)*dx)/den;return t>=0&&t<=1&&u>=0&&u<=1?{x:a.x+t*dx,z:a.z+t*dz}:null;}
const measureLabel=mm=>mm.toLocaleString('tr-TR')+' mm';
const sameRackIds=(first,second)=>first?.length===second.length&&first.map(String).sort().every((id,i)=>id===second[i]);
function planBox(rack,basis){
 const values=rack.planMeasureBounds?.[basis===frameMeasurementBasis?'frame':'pallet'];
 if(values?.length===4&&values.every(Number.isFinite))return values;
 const rows=rack.rows||1,depth=rack.system==='b2b'&&rack.palletDepth>0&&rack.frameDepth>0?
  Math.max(rack.depth,rows*rack.palletDepth+(rows-1)*Math.max(0,(rack.rowGap||0)-(rack.palletDepth-rack.frameDepth))):rack.depth;
 const footprint=basis===frameMeasurementBasis?rackFootprints(rack,basis):[rectangle(rack,0,0,rack.width,depth)];
 const points=footprint.flat();
 return [Math.min(...points.map(p=>p.x)),Math.max(...points.map(p=>p.x)),Math.min(...points.map(p=>p.z)),Math.max(...points.map(p=>p.z))];
}
function planPair(first,second,basis) {
 if([first,second].some(rack=>Math.abs(Math.sin(2*rack.angle))>1e-8))return null;
 const A=planBox(first,basis),B=planBox(second,basis);
 let best=null;
 for(const [along,across] of [[0,2],[2,0]]){
  const lo=Math.max(A[across],B[across]),hi=Math.min(A[across+1],B[across]);
  if(lo>hi)continue;
  const forward=A[along+1]<=B[along],backward=B[along+1]<=A[along];
  if(!forward&&!backward)continue;
  const lane=(lo+hi)/2,from=forward?A[along+1]:A[along],to=forward?B[along]:B[along+1];
  const distance=Math.abs(to-from);
  if(!best||distance<best.distance)best={distance,a:along===0?[from,.12,lane]:[lane,.12,from],b:along===0?[to,.12,lane]:[lane,.12,to]};
 }
 return best;
}
function measurementContext(data,basis){
 const racks=new Map(),groups=new Map();
 const union=(a,b)=>a?[Math.min(a[0],b[0]),Math.max(a[1],b[1]),Math.min(a[2],b[2]),Math.max(a[3],b[3])]:b;
 const groupKey=rack=>JSON.stringify([rack.areaId,rack.planJoinGroup]);
 for(const rack of data.racks){
  const box=planBox(rack,basis);racks.set(String(rack.id),{rack,box});
  if(rack.planJoinGroup){const key=groupKey(rack);groups.set(key,union(groups.get(key),box));}
 }
 const point=p=>({x:p.x,y:p.z}),edge=(a,b)=>({a:point(a),b:point(b)});
 const points=data.points||[],breaks=new Set(data.breaks||[]);
 const segments=data.wallSegments??points.flatMap((a,i)=>{
  const b=points[(i+1)%points.length];
  return breaks.has(i)||(!data.closed&&i===points.length-1)?[]:[{a,b}];
 });
 const walls=segments.map(({a,b})=>edge(a,b));
 const columns=(data.symbols||[]).filter(s=>s.type==='column').map(s=>rectangle(s,0,0,s.width,s.depth));
 return {walls,columns,bounds(id){
  const entry=racks.get(String(id));return entry?.rack.planJoinGroup?groups.get(groupKey(entry.rack)):entry?.box;
 }};
}
function shiftSavedMeasure(measure,context){
 if(measure.kind!=='pair'&&measure.kind!=='wall')return measure;
 const ids=measure.rackIds||[],a=[...measure.a],b=[...measure.b];
 const A=context.bounds(ids[0]);
 if(!A)return measure;
 if(measure.kind==='pair'){
  const B=context.bounds(ids[1]);if(!B)return measure;
  const xAxis=Math.abs(a[0]-b[0])>=Math.abs(a[2]-b[2]),axis=xAxis?0:2,cross=xAxis?2:0;
  const along=xAxis?0:2,across=xAxis?2:0;
  const lo=Math.max(A[across],B[across]),hi=Math.min(A[across+1],B[across+1]);
  if(lo>hi+1e-8)return null;
  const increasing=a[axis]<=b[axis],firstLow=A[along]+A[along+1]<=B[along]+B[along+1];
  const low=firstLow?A:B,high=firstLow?B:A;
  if(low[along+1]>high[along]+1e-8)return null;
  a[axis]=increasing?low[along+1]:high[along];b[axis]=increasing?high[along]:low[along+1];
  a[cross]=b[cross]=Math.max(lo,Math.min(hi,(a[cross]+b[cross])/2));
 }else if(measure.kind==='wall'){
  const side=measure.key?.split(':').at(-1),edge=['left','right','top','bottom'].indexOf(side);if(edge<0)return measure;
  const axis=edge<2?0:2,cross=edge<2?2:0,across=edge<2?2:0;
  const wall=edge%2===0?a:b,rack=edge%2===0?b:a;
  const edges=context.walls.slice();
  const point=p=>({x:p.x,y:p.z});
  for(const ring of context.columns){
   const xs=ring.map(p=>p.x),zs=ring.map(p=>p.z);
   if(Math.min(...xs)<A[1]&&Math.max(...xs)>A[0]&&Math.min(...zs)<A[3]&&Math.max(...zs)>A[2])continue;
   ring.forEach((p,i)=>edges.push({a:point(p),b:point(ring[(i+1)%ring.length])}));
  }
  const hit=directionalWalls552({left:A[0],right:A[1],top:A[2],bottom:A[3]},edges);
  if(Number.isFinite(hit[side])){wall[axis]=hit[side];wall[cross]=rack[cross]=hit[side+'At'];}
  else if(wall[cross]<A[across]-1e-8||wall[cross]>A[across+1]+1e-8)return measure;
  rack[axis]=A[edge];
 }else return measure;
 const mm=Math.round(Math.hypot(b[0]-a[0],b[2]-a[2])*1000);
 if(!Number.isFinite(mm))return measure;
 return {...measure,a,b,mm,label:measureLabel(mm)};
}
export function customerRackDistance(data,firstId,secondId,basis){
 const first=data.racks.find(r=>String(r.id)===String(firstId)),second=data.racks.find(r=>String(r.id)===String(secondId));if(!first||!second||String(first.id)===String(second.id))return null;
 const ids=[String(first.id),String(second.id)].sort();
 // Prefer the authoritative saved plan relation when these exact racks have one.
 const saved=[...(data.visibleClearances||[]),...Object.values(data.clearancesByRack||{}).flat()].find(d=>d.kind==='pair'&&sameRackIds(d.rackIds,ids)&&Number.isFinite(d.mm)&&d.mm>=0&&Array.isArray(d.a)&&Array.isArray(d.b)&&d.a.length===3&&d.b.length===3&&[...d.a,...d.b].every(Number.isFinite));
 if(saved){
  const result=basis===undefined||basis===(data.gapBasis||palletMeasurementBasis)?saved:shiftSavedMeasure(saved,measurementContext(data,basis));
  if(result)return {...structuredClone(result),key:'customer-distance',requested:true};
 }
 const aligned=planPair(first,second,basis||data.gapBasis);
 if(aligned){
  const mm=Math.round(aligned.distance*1000);
  return {key:'customer-distance',kind:'pair',rackIds:ids,mm,label:measureLabel(mm),a:aligned.a,b:aligned.b,requested:true};
 }
 let best={distance:Infinity};const offer=(a,b)=>{const distance=sq(a,b);if(distance<best.distance)best={distance,a,b};};
 for(const a of rackFootprints(first,basis||data.gapBasis))for(const b of rackFootprints(second,basis||data.gapBasis)){
  if(inside(a[0],b)){offer(a[0],a[0]);continue;}if(inside(b[0],a)){offer(b[0],b[0]);continue;}
  for(let i=0;i<4;i++)for(let j=0;j<4;j++){const cross=intersection(a[i],a[(i+1)%4],b[j],b[(j+1)%4]);if(cross)offer(cross,cross);offer(a[i],nearest(a[i],b[j],b[(j+1)%4]));offer(nearest(b[j],a[i],a[(i+1)%4]),b[j]);}
 }
 if(!Number.isFinite(best.distance))return null;const mm=Math.round(Math.sqrt(best.distance)*1000);
 return {key:'customer-distance',kind:'pair',rackIds:ids,mm,label:mm.toLocaleString('tr-TR')+' mm',a:[best.a.x,.12,best.a.z],b:[best.b.x,.12,best.b.z],requested:true};
}
export function savedCustomerMeasures(data,basis){
 const saved=Array.isArray(data.visibleClearances)?data.visibleClearances.filter(d=>typeof d.label==='string'&&Array.isArray(d.a)&&Array.isArray(d.b)&&d.a.length===3&&d.b.length===3&&[...d.a,...d.b].every(Number.isFinite)):[];
 if(basis===undefined||basis===(data.gapBasis||palletMeasurementBasis))return saved;
 if(!saved.some(measure=>measure.kind==='pair'||measure.kind==='wall'))return saved;
 const context=measurementContext(data,basis);
 return saved.map(measure=>shiftSavedMeasure(measure,context)).filter(Boolean);
}

export function customerWallParts(data){return environmentParts(data).filter(p=>p.kind==='wall');}
export function customerWallDistance(data,rackId,wallIndex,basis='Paletten palete'){
 const r=data.racks.find(r=>String(r.id)===String(rackId)),wall=customerWallParts(data)[wallIndex];if(!r||!wall)return null;
 const b=rectangle({x:wall.x,z:wall.z,angle:wall.ry},0,0,wall.w,wall.d);
 let best={distance:Infinity};const offer=(a,b)=>{const distance=sq(a,b);if(distance<best.distance)best={distance,a,b};};
 for(const a of rackFootprints(r,basis)){
  if(inside(a[0],b)){offer(a[0],a[0]);continue;}if(inside(b[0],a)){offer(b[0],b[0]);continue;}
  for(let i=0;i<4;i++)for(let j=0;j<4;j++){const cross=intersection(a[i],a[(i+1)%4],b[j],b[(j+1)%4]);if(cross)offer(cross,cross);offer(a[i],nearest(a[i],b[j],b[(j+1)%4]));offer(nearest(b[j],a[i],a[(i+1)%4]),b[j]);}
 }
 if(!Number.isFinite(best.distance))return null;const mm=Math.round(Math.sqrt(best.distance)*1000);
 return {key:'wall:customer-distance',kind:'wall',rackIds:[String(r.id)],wallIndex,mm,label:mm.toLocaleString('tr-TR')+' mm',a:[best.a.x,.12,best.a.z],b:[best.b.x,.12,best.b.z],requested:true};
}
