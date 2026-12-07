import assert from'node:assert/strict';import {frameDepth603}from'../client/b2b-frame-depth-v603.mjs';
for(const [p,d,w,o]of[[1200,1100,1100,50],[1200,1200,1200,0],[1200,1300,1200,0],[1000,1100,1000,0],[1500,1100,1100,200],[1200,1050,1050,75]]){const v=frameDepth603(p,d);assert.equal(v.frameDepth,w);assert.equal(v.palletOverhang,o);assert.equal(v.frameDepth+2*v.palletOverhang,p);}console.log('PASS frame depth: default1100, symmetric overhang, equality, oversized depth clamp, special pallets and legacy overhang preservation.');
import fs from'node:fs';import vm from'node:vm';import {transform}from'./b2b-frame-depth-v603.mjs';import {layoutSnapshot}from'../client/layout-3d-data.mjs';
const file=fs.existsSync('dist/index.html')?'dist/index.html':'local-review/actual601.html';const html=transform(fs.readFileSync(file,'utf8'));assert.equal(transform(html),html);const extract=(name,next)=>{const start=html.indexOf('      function '+name+'(');assert(start>=0);const end=html.indexOf('      function '+next+'(',start+1);assert(end>start);return html.slice(start,end);};const ctx=vm.createContext({m2B2BFootWidth:()=>90});vm.runInContext(extract('b2bPalletGeometry','b2bPanelMarkup')+extract('b2bLayoutDrawing','m2AddRack'),ctx);
for(const rowType of ['single','double'])for(const depth of [1100,1200,1300,1050]){const value=frameDepth603(1200,depth),state={palletType:'euro',palletCount:3,palletWidth:800,palletDepth:1200,palletOverhang:value.palletOverhang,frameDepth:value.frameDepth,rowType,rowGap:200},drawing=ctx.b2bLayoutDrawing({id:1,rafexSystem:'b2b',systemType:'b2b',x:0,y:0,w:2880,h:2500,levels:4,palletHeight:1200,sideUprightHeight:4900,b2b:state});assert.equal(drawing.b2bLayout.frameDepth,value.frameDepth);assert.equal(drawing.b2bLayout.palletOverhang,value.palletOverhang);const snap=layoutSnapshot({scale:1,racks:[JSON.parse(JSON.stringify(drawing))]}).racks[0];assert.equal(snap.frameDepth,value.frameDepth/1000);}
console.log('PASS actual B2B layout function, single/double rows, JSON save roundtrip and common 3D snapshot keep identical frame depth/overhang.');

const viewer=fs.readFileSync('client/b2b-viewer.entry.js','utf8');
const depthConstants=viewer.split('\n').filter(line=>/^const SOURCE_(?:FRAME|PALLET)_DEPTH_(?:MIN|MAX) =/.test(line)).join('\n');
const modelBounds=key=>{
 const bytes=fs.readFileSync('assets/b2b-'+key+'.glb');
 const gltf=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)));
 const positions=gltf.nodes.flatMap(node=>{
  if(node.mesh===undefined)return [];
  const attr=gltf.accessors[gltf.meshes[node.mesh].primitives[0].attributes.POSITION];
  return key==='palet'||(/AYAK/i.test(node.name)&&attr.max[2]-attr.min[2]>3500&&attr.max[0]-attr.min[0]<250)?[attr]:[];
 });
 return [Math.min(...positions.map(attr=>attr.min[1])),Math.max(...positions.map(attr=>attr.max[1]))];
};
assert.deepEqual(Array.from(vm.runInNewContext(depthConstants+'\n[SOURCE_FRAME_DEPTH_MIN,SOURCE_FRAME_DEPTH_MAX]')),modelBounds('takim'));
assert.deepEqual(Array.from(vm.runInNewContext(depthConstants+'\n[SOURCE_PALLET_DEPTH_MIN,SOURCE_PALLET_DEPTH_MAX]')),modelBounds('palet'));
assert(viewer.includes('frame.position.y=-SOURCE_FRAME_DEPTH_MIN*depthScale'));
assert(viewer.includes('depthScale=frameDepth/(SOURCE_FRAME_DEPTH_MAX-SOURCE_FRAME_DEPTH_MIN)'));
assert(viewer.includes('(depthOffset - SOURCE_FRAME_DEPTH_MIN) * depthScale'));
assert(viewer.includes('palletDepth / (SOURCE_PALLET_DEPTH_MAX - SOURCE_PALLET_DEPTH_MIN)'));
console.log('PASS native B2B 3D frame and pallet normalize actual CAD outer depth.');
