import {mergeVertices} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {compactCadVertexSteps} from './cad-exact-vertices.mjs';
import {prepareCadRenderCopy} from './cad-render-copy.mjs';
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const cadCache=new WeakMap(),sharedParts605=new WeakMap();
// Merge only geometries drawn with the same finish and identical attribute layout.
// Original CAD meshes remain intact for seating/contact metadata and validation.
function* cadRenderSteps(template){
 if(cadCache.has(template))return cadCache.get(template);
 const groups=new Map();
 for(const [i,geometry] of template.geometries.entries()){
  const finish=template.finishes?.[i]||'paint';
  const connector=template.cadKind==='mekikBeam'&&/KONNEKT/i.test(geometry.userData.cadPartName||'');
  const attributes=Object.entries(geometry.attributes).sort(([a],[b])=>a.localeCompare(b)).map(([name,a])=>[name,a.itemSize,a.normalized,a.array.constructor.name]);
  // Each perforated upright needs its own section for the distant CAD model.
  const upright=(geometry.userData.postHoleShader||geometry.userData.innerPost605||(template.cadKind==='drivePost'&&geometry.userData.uprightCandidate594))?geometry.uuid:null;
  const key=JSON.stringify([finish,connector,upright,!!geometry.index,attributes,Object.keys(geometry.morphAttributes),!!geometry.userData.uprightProfile594,!!geometry.userData.connectorExact596]);
  if(!groups.has(key))groups.set(key,{finish,connector,geometries:[]});groups.get(key).geometries.push(geometry);
 }
 const parts=[];
 for(const {finish,connector,geometries} of groups.values()){
  const signature=finish+':'+connector+':'+geometries.map(g=>g.uuid).join(',');
  let shared=sharedParts605.get(geometries[0]);if(!shared){shared=new Map();sharedParts605.set(geometries[0],shared);}
  if(shared.has(signature)){parts.push(...shared.get(signature));continue;}
  const start=parts.length;
  // Morph targets are not used by static CAD. Preserve them if a future asset has any.
  let merged=geometries.length>1&&!Object.keys(geometries[0].morphAttributes).length?mergeGeometries(geometries,false):null;
  if(merged&&geometries.every(g=>g.userData.connectorExact596))merged.userData.connectorExact596=true;
  if(merged&&geometries.every(g=>g.userData.uprightProfile594))merged.userData.uprightProfile594=geometries[0].userData.uprightProfile594;
  if(merged&&geometries.some(g=>g.userData.renderCopy))merged.userData.renderCopy={prepared:true};
  if(merged){const exact=yield* compactCadVertexSteps(merged);if(exact!==merged){merged.dispose();merged=exact;}else if(!merged.index){const indexed=mergeVertices(merged,1e-9);const bytes=g=>Object.values(g.attributes).reduce((n,a)=>n+a.array.byteLength,0)+(g.index?.array.byteLength||0);if(bytes(indexed)<bytes(merged)){merged.dispose();merged=indexed;}else indexed.dispose();}merged.computeBoundingBox();merged.computeBoundingSphere();parts.push({geometry:merged,finish,connector});}
  else for(const geometry of geometries)parts.push({geometry:yield* compactCadVertexSteps(geometry),finish,connector});
  shared.set(signature,parts.slice(start));
 }
 cadCache.set(template,parts);return parts;
}
export function cadRenderParts(template){const iterator=cadRenderSteps(template);for(;;){const step=iterator.next();if(step.done)return step.value;}}
export async function prepareCadRenderParts(template,budget){template=await prepareCadRenderCopy(template,budget);const iterator=cadRenderSteps(template);for(;;){const step=iterator.next();if(step.done)return step.value;const pending=budget.checkpoint();if(pending)await pending;}}

// All transforms are baked once when a viewer is mounted, never on camera movement.
export function nativeRenderBatches(racks,byRack){
 const groups=new Map(),parent=new THREE.Object3D(),local=new THREE.Matrix4();let sourceMeshes=0;
 for(const rack of racks){
  parent.position.set(rack.x,0,rack.z);parent.rotation.set(0,rack.angle,0);parent.updateMatrix();
  for(const part of byRack.get(String(rack.id))||[]){
   sourceMeshes++;
   const roughness=rack.system==='konsol'?Math.max(.42,part.roughness??.42):rack.system==='mr'?(part.roughness??.42):.42;
   const metalness=rack.system==='konsol'?(part.load?Math.min(.25,part.metalness??.25):.4):rack.system==='mr'?(part.metalness??.4):.48;
   const color=new THREE.Color(part.color).getHex();
   const key=JSON.stringify([part.geometry.uuid,color,roughness,metalness,!!part.load,!!part.palletStop]);
   if(!groups.has(key))groups.set(key,{geometry:part.geometry,color,roughness,metalness,load:!!part.load,palletStop:!!part.palletStop,name:part.name,matrices:[]});
   const group=groups.get(key);
   if(part.matrices){for(const values of part.matrices){local.fromArray(values);group.matrices.push(new THREE.Matrix4().multiplyMatrices(parent.matrix,local));}}
   else group.matrices.push(parent.matrix.clone());
  }
 }
 return {batches:[...groups.values()].filter(g=>g.matrices.length),sourceMeshes};
}
