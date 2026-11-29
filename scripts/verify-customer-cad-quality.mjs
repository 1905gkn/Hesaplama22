import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import {adaptiveRenderQuality} from '../client/adaptive-render-quality.mjs';
import {createFacingBatch} from '../client/cad-facing-batches.mjs';

const viewer=fs.readFileSync('client/layout-3d.entry.js','utf8');
assert(viewer.includes('innerPostTemplate605('),'Shared editor and customer scene use solid interior uprights');
assert(viewer.includes('Kalite: HD')&&viewer.includes('Kalite: Standart')&&viewer.includes('Kalite: Lite'));
assert(viewer.includes('screenLod:true,protectedLod')&&viewer.includes('exactProtected:!options.qualityPreference,hd:'));
assert(fs.readFileSync('client/customer-view.entry.js','utf8').includes('api.createSession(host,{forkliftsControl:true,'));

const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(45,1,.05,1000);
const material=new THREE.MeshStandardMaterial();
const dense=new THREE.BoxGeometry(.1,5,.08,50,160,50);
const matrices=Array.from({length:2400},(_,i)=>new THREE.Matrix4().makeTranslation((i%40-20)*.12,0,-45-Math.floor(i/40)*.12));
const batch=await createFacingBatch(scene,dense,material,matrices,{checkpoint(){}},{screenLod:true,protectedLod:true});
const quality=adaptiveRenderQuality({renderer:{domElement:{dataset:{}}},mode:'hd'});
camera.updateMatrixWorld(true);
const draw=view=>{batch.update(camera.position,null,{camera,viewportHeight:900,hd:true,...view});return batch.stats().triangles;};
const original=draw({exactProtected:true});
assert(original>30000000,'The exact full-scene fixture must exceed the HD budget');
let triangles;
for(let i=0;i<12;i++){
 triangles=draw({maxPixelError:quality.pixelError()});
 quality.observeTriangles(triangles);
}
assert.equal(quality.stats().triangleTarget,30000000);
assert(triangles<30000000,'HD full scene must draw fewer than 30 million triangles');
console.log('PASS HD full-scene triangle budget',JSON.stringify({original,triangles}));
