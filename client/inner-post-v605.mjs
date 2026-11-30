import * as T from 'three';
const cache=new WeakMap();
function simplifyRenderSection(edges,key,heightAxis,tolerance){
 if(heightAxis!=='y'||!tolerance)return null;
 const next=new Map([...edges.values()].map(([a,b])=>[key(a),[a,b]]));
 if(next.size!==edges.size)return null;
 const loop=[],start=next.keys().next().value;
 let at=start;
 while(next.has(at)){
  const [a,b]=next.get(at);
  loop.push(new T.Vector2(a.x,a.z));next.delete(at);at=key(b);
 }
 if(at!==start||next.size||loop.length<4)return null;
 const split=loop.reduce((farthest,p,index)=>p.distanceToSquared(loop[0])>loop[farthest].distanceToSquared(loop[0])?index:farthest,0);
 const segment=new T.Line3(),point=new T.Vector3(),nearest=new T.Vector3();
 function reduce(points){
  const first=points[0],last=points.at(-1);
  segment.start.set(first.x,first.y,0);segment.end.set(last.x,last.y,0);
  let max=tolerance*tolerance,keep=0;
  for(let i=1;i<points.length-1;i++){
   point.set(points[i].x,points[i].y,0);
   const distance=segment.closestPointToPoint(point,true,nearest).distanceToSquared(point);
   if(distance>max){max=distance;keep=i;}
  }
  return keep?[...reduce(points.slice(0,keep+1)).slice(0,-1),...reduce(points.slice(keep))]:[first,last];
 }
 const simple=reduce(loop.slice(0,split+1)).slice(0,-1).concat(reduce(loop.slice(split).concat(loop[0])).slice(0,-1));
 const area=T.ShapeUtils.area(loop),simplifiedArea=T.ShapeUtils.area(simple);
 if(simple.length<4||Math.abs(simplifiedArea-area)>Math.abs(area)*.06)return null;
 return simple;
}
// Rebuild a straight, unperforated inner post from its actual end section.
// Outer posts continue to use the original perforated CAD geometry.
export function solidInnerPost605(source,heightAxis='y',sectionError=0){
 let variants=cache.get(source);if(!variants){variants=new Map();cache.set(source,variants);}const variant=heightAxis+":"+sectionError;if(variants.has(variant))return variants.get(variant);
 source.computeBoundingBox();const box=source.boundingBox,p=source.attributes.position,ix=source.index,count=ix?.count??p.count,axis={x:0,y:1,z:2}[heightAxis],span=box.max[heightAxis]-box.min[heightAxis],tol=Math.max(span*1e-6,1e-7),at=i=>ix?ix.getX(i):i,a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),n=new T.Vector3(),edge=new T.Vector3();let caps=[];
 for(const end of [box.min[heightAxis],box.max[heightAxis]]){const next=[];for(let i=0;i<count;i+=3){const vs=[a,b,c];vs.forEach((v,j)=>v.fromBufferAttribute(p,at(i+j)));if(vs.every(v=>Math.abs(v[heightAxis]-end)<=tol)&&Math.abs(n.subVectors(b,a).cross(edge.subVectors(c,a)).normalize()[heightAxis])>.999)next.push(vs.map(v=>v.clone()));}if(next.length>caps.length)caps=next;}
 if(!caps.length){variants.set(variant,source);return source;}
 const sectionBox=new T.Box3().setFromPoints(caps.flat());for(const k of ['x','y','z'].filter(k=>k!==heightAxis))if(Math.abs(sectionBox.min[k]-box.min[k])>Math.max(tol,sectionError,box.getSize(new T.Vector3())[k]*.01)||Math.abs(sectionBox.max[k]-box.max[k])>Math.max(tol,sectionError,box.getSize(new T.Vector3())[k]*.01)){variants.set(variant,source);return source;}
 const positions=[],edges=new Map(),key=v=>['x','y','z'].filter(k=>k!==heightAxis).map(k=>Math.round(v[k]/tol)).join(':');const emit=(a,b,c)=>positions.push(...a.toArray(),...b.toArray(),...c.toArray());
 for(const cap of caps){let [a,b,c]=cap.map(v=>{v[heightAxis]=box.min[heightAxis];return v;});if(new T.Vector3().subVectors(b,a).cross(new T.Vector3().subVectors(c,a))[heightAxis]>0)[b,c]=[c,b];emit(a,b,c);const top=[a,b,c].map(v=>{v=v.clone();v[heightAxis]=box.max[heightAxis];return v;});emit(top[0],top[2],top[1]);for(const [u,v]of [[a,b],[b,c],[c,a]]){const k=[key(u),key(v)].sort().join('|');if(edges.has(k))edges.delete(k);else edges.set(k,[u.clone(),v.clone()]);}}
 const simple=simplifyRenderSection(edges,key,heightAxis,sectionError*.65);
 if(simple){
  const triangulated=T.ShapeUtils.triangulateShape(simple,[]);
  if(triangulated.length===simple.length-2){
   positions.length=0;edges.clear();
   const ring=simple.map(p=>new T.Vector3(p.x,box.min.y,p.y));
   for(const face of triangulated){
    let [a,b,c]=face.map(i=>ring[i]);if(n.subVectors(b,a).cross(edge.subVectors(c,a)).y>0)[b,c]=[c,b];
    emit(a,b,c);
    const [u,v,w]=[a,b,c].map(p=>new T.Vector3(p.x,box.max.y,p.z));emit(u,w,v);
   }
   for(let i=0;i<ring.length;i++){
    const a=ring[i],b=ring[(i+1)%ring.length];
    edges.set(i,T.ShapeUtils.area(simple)>0?[a,b]:[b,a]);
   }
  }
 }
 for(const [a,b]of edges.values()){const c=a.clone(),d=b.clone();c[heightAxis]=d[heightAxis]=box.max[heightAxis];emit(a,c,b);emit(b,c,d);}
 const out=new T.BufferGeometry();out.setAttribute('position',new T.Float32BufferAttribute(positions,3));out.computeVertexNormals();if(source.attributes.uv)out.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(positions.length/3*2),2));out.computeBoundingBox();out.computeBoundingSphere();out.userData={...source.userData,innerPost605:{before:count/3,after:positions.length/9,heightAxis},uprightProfile594:{heightAxis}};variants.set(variant,out);return out;
}
const templateCache=new WeakMap(),postParts=new WeakMap();
function postParts605(t){if(postParts.has(t))return postParts.get(t);const parts=[];for(const [i,g]of (t.geometries||[]).entries()){if(!g.userData?.uprightCandidate594)continue;if(!g.boundingBox)g.computeBoundingBox();const b=g.boundingBox;parts.push({i,z:(b.min.z+b.max.z)/2});}postParts.set(t,parts);return parts;}
export function classifyDepthPosts605(placements,templates,system,keepSides=false){if(!['mekik2','drive','b2b'].includes(system))return placements;const lanes=new Map(),items=[];for(const p of placements){if(!['mekikPost','drivePost','b2bFrame'].includes(p.name))continue;const t=templates[p.name];if(!t)continue;const key=Math.round(p.x*10000),parts=postParts605(t).map(g=>({...g,z:p.z+g.z*p.sz*Math.cos(p.ry||0)}));if(!parts.length)continue;let range=lanes.get(key);if(!range)lanes.set(key,range={min:Infinity,max:-Infinity});for(const g of parts){range.min=Math.min(range.min,g.z);range.max=Math.max(range.max,g.z);}items.push({p,key,parts});}const keys=[...lanes.keys()].sort((a,b)=>a-b);for(const {p,key,parts}of items){if(keepSides&&system!=='b2b'&&(key===keys[0]||key===keys.at(-1)))continue;const range=lanes.get(key),indices=parts.filter(g=>g.z>range.min+.001&&g.z<range.max-.001).map(g=>g.i);if(indices.length)p.innerPosts605=indices.join(',');}return placements;}
export function innerPostTemplate605(template,mask,sectionError=0){if(!mask)return template;let variants=templateCache.get(template);if(!variants){variants=new Map();templateCache.set(template,variants);}const variant=mask+':'+sectionError;if(!variants.has(variant)){const indices=new Set(mask.split(',').map(Number));variants.set(variant,{...template,geometries:template.geometries.map((g,i)=>indices.has(i)?solidInnerPost605(g,'y',sectionError):g)});}return variants.get(variant);}
