import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {backMeshPanels,backMeshFaces,backMeshSupports} from './back-mesh-plan.mjs';
const cache=new Map();
const deepRack=r=>r.system==='drive'||r.system==='mekik2';
const sideMesh=side=>side==='left'||side==='right';
const faceWidth=(r,side)=>deepRack(r)?sideMesh(side)?r.depth:r.width:r.backMeshWidth;
export function withoutMiddleSupport(source){
 const g=source.clone(),p=g.attributes.position,index=g.index,keep=[];g.computeBoundingBox();const center=(g.boundingBox.min.x+g.boundingBox.max.x)/2,count=index?.count||p.count;
 for(let i=0;i<count;i+=3){const ids=[0,1,2].map(j=>index?index.getX(i+j):i+j);if(ids.every(id=>Math.abs(p.getX(id)-center)<.016))continue;keep.push(...ids);}
 g.setIndex(keep);g.computeBoundingBox();g.computeBoundingSphere();return g;
}
export function prepareBackMeshCad(scene){
 const parts=[];scene.updateMatrixWorld(true);scene.traverse(mesh=>{if(!mesh.isMesh)return;const g=mesh.geometry.clone().applyMatrix4(mesh.matrixWorld);g.rotateX(Math.PI/2);g.scale(.001,.001,.001);parts.push(g);});
 if(!parts.length)throw Error('Tel kafes CAD modeli boş.');
 const bounds=new THREE.Box3();parts.forEach(g=>{g.computeBoundingBox();bounds.union(g.boundingBox);});const center=bounds.getCenter(new THREE.Vector3()),size=bounds.getSize(new THREE.Vector3());
 parts.forEach(g=>g.translate(-center.x,-bounds.min.y,-center.z));const geometry=parts.length===1?parts[0]:mergeGeometries(parts,false);if(parts.length>1)parts.forEach(g=>g.dispose());geometry.computeBoundingBox();geometry.computeBoundingSphere();
 const gs=new Set(),ms=new Set();scene.traverse(m=>{if(m.isMesh){gs.add(m.geometry);for(const mat of Array.isArray(m.material)?m.material:[m.material])if(mat)ms.add(mat);}});gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());
 return {geometry,width:size.x,height:size.y,depth:size.z};
}
export async function loadBackMeshCad(racks=[]){
 const needed=new Set(racks.flatMap(r=>(r.backMeshSides||[]).map(side=>backMeshSupports(faceWidth(r,side)*1000))));
 const result={};for(const supports of needed){const family=supports===2?2:1;if(!cache.has(family))cache.set(family,new GLTFLoader().loadAsync('/back-mesh-'+(family===2?'3600':'2700')+'.glb?v=482').then(g=>prepareBackMeshCad(g.scene)).catch(e=>{cache.delete(family);throw e;}));const t=await cache.get(family);
 if(supports===0){if(!cache.has(0))cache.set(0,{...t,geometry:withoutMiddleSupport(t.geometry)});result[0]=cache.get(0);}else result[supports]=t;}
 return result;
}
export function backMeshBatches(racks=[],templates={}){
 const groups=new Map(),dummy=new THREE.Object3D(),root=new THREE.Object3D(),matrix=new THREE.Matrix4();
 for(const r of racks){if(!r.backMeshSides?.length)continue;
 const deep=deepRack(r),faces=deep?{front:-r.depth*500,back:r.depth*500,left:-r.width*500,right:r.width*500}:backMeshFaces(r.frameDepth*1000,r.rows,r.rowGap*1000);root.position.set(r.x,0,r.z);root.rotation.set(0,r.angle||0,0);root.updateMatrix();
 for(const side of new Set(r.backMeshSides)){if(!Number.isFinite(faces[side]))continue;const width=faceWidth(r,side),plan=backMeshPanels(r.height*1000,width*1000),t=templates[plan.supports];if(!t)continue;const alongDepth=deep&&sideMesh(side);let y=0;
 for(const panel of plan.panels)for(let i=0;i<panel.quantity;i++){
  dummy.position.set(alongDepth?faces[side]/1000:0,y,alongDepth?0:faces[side]/1000);dummy.rotation.set(0,alongDepth?Math.PI/2:0,0);dummy.scale.set(width/t.width,panel.height/1000/t.height,1);dummy.updateMatrix();
  if(!groups.has(plan.supports))groups.set(plan.supports,{geometry:t.geometry,color:'#a5afb2',matrices:[]});groups.get(plan.supports).matrices.push(matrix.multiplyMatrices(root.matrix,dummy.matrix).clone());y+=panel.height/1000;
 }}
 }return [...groups.values()];
}
