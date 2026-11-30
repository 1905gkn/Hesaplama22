import * as T from 'three';
export function palletWeight599(value,fallback=null){const n=value===null||value===''?NaN:Number(value);if(Number.isFinite(n)&&n>=0)return n;const f=Number(fallback);return fallback!==null&&Number.isFinite(f)&&f>=0?f:null;}
export function weightFaces599(box,up='z',unit=1){
 const c=box.center,s=box.size,vertical=up==='z'?2:1,depth=up==='z'?1:2,offset=unit*.8,faces=[];
 for(const sign of [-1,1]){const p=c.slice();p[depth]+=sign*(s[depth]/2+offset);faces.push({position:p,width:Math.min(s[0]*.9,s[vertical]*2.8,1000*unit),basis:up==='z'?[[-sign,0,0],[0,0,1],[0,sign,0]]:[[sign,0,0],[0,1,0],[0,0,sign]]});}
 for(const sign of [-1,1]){const p=c.slice();p[0]+=sign*(s[0]/2+offset);faces.push({position:p,width:Math.min(s[depth]*.9,s[vertical]*2.8,1000*unit),basis:up==='z'?[[0,sign,0],[0,0,1],[sign,0,0]]:[[0,0,-sign],[0,1,0],[sign,0,0]]});}return faces;
}
// Select depth endpoints independently for each rack transform, lane and level.
export function endPalletWeights606(boxes,up='z'){
 const vertical=up==='z'?2:1,depth=up==='z'?1:2,groups=new Map(),keys=new Map(),q=n=>Math.round(n*1e5);
 for(const box of boxes){const key=JSON.stringify([box.matrix?.elements, q(box.center[0]),q(box.center[vertical]-box.size[vertical]/2)]);keys.set(box,key);let range=groups.get(key);if(!range)groups.set(key,range={min:Infinity,max:-Infinity});range.min=Math.min(range.min,box.center[depth]);range.max=Math.max(range.max,box.center[depth]);}
 return boxes.filter(box=>{const r=groups.get(keys.get(box)),d=box.center[depth];return Math.abs(d-r.min)<1e-5||Math.abs(d-r.max)<1e-5;});
}
export function disposePalletWeights599(root){for(const child of [...root.children])if(child.userData.palletWeightLayer599){child.userData.dispose599();root.remove(child);}}
export function addPalletWeights599(root,boxes,{up='z',unit=1,endOnly=false,document:doc=globalThis.document}={}){
 if(endOnly)boxes=endPalletWeights606(boxes,up);
 disposePalletWeights599(root);const groups=new Map();for(const b of boxes){const kg=palletWeight599(b.weight);if(kg===null)continue;const key=String(kg);if(!groups.has(key))groups.set(key,{kg,faces:[]});groups.get(key).faces.push(...weightFaces599(b,up,unit).map(f=>({...f,matrix:b.matrix})));}
 const layer=new T.Group(),resources=[];layer.name='Palet ağırlıkları';layer.userData.palletWeightLayer599=true;
 for(const {kg,faces}of groups.values()){const canvas=doc.createElement('canvas');canvas.width=512;canvas.height=128;const ctx=canvas.getContext('2d');ctx.clearRect(0,0,512,128);ctx.fillStyle='#0b2e43';ctx.font='800 92px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(new Intl.NumberFormat('tr-TR',{maximumFractionDigits:2}).format(kg)+' kg',256,64,490);const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.generateMipmaps=true;texture.minFilter=T.LinearMipmapLinearFilter;texture.anisotropy=4;const geometry=new T.PlaneGeometry(1,1),material=new T.MeshBasicMaterial({map:texture,transparent:true,alphaTest:.05,depthTest:true,depthWrite:false,side:T.DoubleSide,toneMapped:false}),mesh=new T.InstancedMesh(geometry,material,faces.length),dummy=new T.Object3D();faces.forEach((f,i)=>{dummy.position.fromArray(f.position);dummy.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(...f.basis.map(v=>new T.Vector3(...v))));dummy.scale.set(f.width,f.width/4,1);dummy.updateMatrix();mesh.setMatrixAt(i,f.matrix?new T.Matrix4().multiplyMatrices(f.matrix,dummy.matrix):dummy.matrix)});mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();mesh.name='Palet ağırlığı · '+kg+' kg';mesh.userData.palletWeight599=kg;layer.add(mesh);resources.push({texture,geometry,material,mesh,canvas});}
 layer.userData.dispose599=()=>{for(const r of resources){r.texture.dispose();r.geometry.dispose();r.material.dispose();r.mesh.traverse(n=>{if(n.isInstancedMesh)n.dispose();});r.canvas.width=r.canvas.height=1;}layer.clear();};root.add(layer);return layer;
}
export function nativeWeightBoxes599(root){root.updateMatrixWorld(true);const inverse=root.matrixWorld.clone().invert(),result=[];root.traverseVisible(m=>{if(!m.isMesh||m.userData.palletWeight599==null)return;const b=new T.Box3().setFromObject(m).applyMatrix4(inverse);result.push({center:b.getCenter(new T.Vector3()).toArray(),size:b.getSize(new T.Vector3()).toArray(),weight:m.userData.palletWeight599});});return result;}
