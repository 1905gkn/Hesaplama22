import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import {adaptiveRenderQuality} from '../client/adaptive-render-quality.mjs';
import {createLazyUprightBatch} from '../client/lazy-upright-batch.mjs';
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
const lazyScene=new THREE.Scene(),profile=new THREE.BoxGeometry(.09,5,.08);
profile.computeBoundingBox();
const differentHeights=Array.from({length:2000},(_,i)=>new THREE.Matrix4().makeScale(1,1+(i%8)*.05,1).setPosition((i%40)*.2,0,-i*.2));
let exactPrepared=0,requestedRender;
const ready=new Promise(resolve=>{requestedRender=resolve;});
const lazy=createLazyUprightBatch(lazyScene,{
 geometry:profile,material,exactMaterial:material,matrices:differentHeights,source:dense,deep:true,
 requestRender:requestedRender,prepareExact(){exactPrepared++;return dense;},
});
lazy.update(new THREE.Vector3(0,0,45),null,{moving:false});
assert.equal(lazyScene.children.length,1,'The eight heights share one instanced profile');
assert.equal(lazy.stats().exactGeometries,0,'Opening prepares no exact upright geometries');
assert(lazy.stats().triangles+triangles<3000000,'The combined opening scene stays under 3M');
lazy.update(new THREE.Vector3(0,0,.35),null,{moving:true});
assert.equal(lazy.stats().boxProxyInstances,0,'Moving uprights never become boxes');
assert.equal(exactPrepared,0,'Moving proxy does not start exact preparation');
lazy.update(new THREE.Vector3(0,0,.35),null,{moving:false});
assert.equal(exactPrepared,0,'Near view begins with the shader proxy while CAD is prepared asynchronously');
await ready;
lazy.update(new THREE.Vector3(0,0,.35),null,{moving:false});
assert.equal(lazy.stats().exactGeometries,1);
assert(lazy.stats().triangles+triangles<4000000,'The combined close scene stays under 4M');
lazy.dispose();
console.log('PASS HD full-scene triangle budget',JSON.stringify({original,triangles}));
