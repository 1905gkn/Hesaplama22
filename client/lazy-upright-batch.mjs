import {InstancedMesh,Vector3} from 'three';
import {prepareUprightGeometry594} from './upright-side-holes-v594.mjs';
import {uprightPitchGeometry597} from './upright-pitch-v597.mjs';

const exactCache=new WeakMap();
const triangles=geometry=>(geometry.index?.count??geometry.attributes.position.count)/3;

export function createLazyUprightBatch(scene,{geometry,material,exactMaterial,matrices,source,deep,requestRender,prepareExact}){
 const proxy=new InstancedMesh(geometry,material,matrices.length);
 proxy.frustumCulled=false;
 proxy.count=0;
 scene.add(proxy);
 const bounds=matrices.map(matrix=>geometry.boundingBox.clone().applyMatrix4(matrix));
 const scales=matrices.map(matrix=>new Vector3().setFromMatrixColumn(matrix,1).length().toFixed(8));
 const capacity=new Map(),variants=new Map(),pending=new Set(),shown=new WeakMap();
 for(const scale of scales)capacity.set(scale,(capacity.get(scale)||0)+1);
 let disposed=false,scheduled=false;
 const requestIdle=globalThis.requestIdleCallback?.bind(globalThis)??(callback=>setTimeout(callback,0));

 function write(mesh,indices){
  const before=shown.get(mesh)||[];
  let changed=indices.length!==before.length;
  for(let i=0;i<indices.length;i++)if(before[i]!==indices[i]){
   mesh.setMatrixAt(i,matrices[indices[i]]);
   changed=true;
  }
  if(changed)mesh.instanceMatrix.needsUpdate=true;
  shown.set(mesh,indices);
  mesh.count=indices.length;
 }

 function schedule(){
  if(scheduled||disposed||!pending.size)return;
  scheduled=true;
  requestIdle(()=>{
   scheduled=false;
   if(disposed||!pending.size)return;
   const scale=pending.values().next().value;
   pending.delete(scale);
   let cache=exactCache.get(source);
   if(!cache){cache=new Map();exactCache.set(source,cache);}
   try{
    const key=deep?scale:'base';
    if(!cache.has(key)){
     const exact=prepareExact?prepareExact(source,Number(scale)):geometry.userData.postHoleShader?.faces?.some(face=>face.axis==='x')?source:prepareUprightGeometry594(source);
     cache.set(key,deep&&!prepareExact?uprightPitchGeometry597(exact,Number(scale)):exact);
    }
    const mesh=new InstancedMesh(cache.get(key),exactMaterial,capacity.get(scale));
    mesh.frustumCulled=false;
    mesh.count=0;
    scene.add(mesh);
    variants.set(scale,mesh);
   }catch(error){
    variants.set(scale,null);
    console.warn('RAFEX upright detail preparation failed',error);
   }
   requestRender();
   schedule();
  },{timeout:100});
 }

 const previousNear=new Set();
 return {
  uprightPart:true,
  update(camera,frustum,view){
   if(disposed)return;
   pending.clear();
   const proxies=[],exact=new Map();
   for(let i=0;i<matrices.length;i++){
    const box=bounds[i];
    if(frustum&&!frustum.intersectsBox(box)){previousNear.delete(i);continue;}
    const distance=box.distanceToPoint(camera);
    const requiresExact=view?.exactProtected||(!view?.moving&&distance<(previousNear.has(i)?.6:.5));
    if(requiresExact){
     previousNear.add(i);
     const scale=scales[i],mesh=variants.get(scale);
     if(mesh){
      if(!exact.has(mesh))exact.set(mesh,[]);
      exact.get(mesh).push(i);
      continue;
     }
     if(!variants.has(scale))pending.add(scale);
    }else previousNear.delete(i);
    proxies.push(i);
   }
   write(proxy,proxies);
   for(const mesh of variants.values())if(mesh)write(mesh,exact.get(mesh)||[]);
   schedule();
  },
  stats(){
   let visible=Number(proxy.count>0),drawn=proxy.count*triangles(geometry),exactGeometries=new Set();
   for(const mesh of variants.values())if(mesh){
    exactGeometries.add(mesh.geometry);
    if(mesh.count>0){visible++;drawn+=mesh.count*triangles(mesh.geometry);}
   }
   return {batches:1+variants.size,visible,triangles:drawn,fullTriangles:matrices.length*triangles(source),boxProxyInstances:0,coarseInstances:proxy.count,exactGeometries:exactGeometries.size};
  },
  pause(){pending.clear();},
  dispose(){disposed=true;pending.clear();}
 };
}
