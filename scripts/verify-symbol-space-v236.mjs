import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';import {installSymbolSpace,transform} from './patch-symbol-space-v236.mjs';
const bounds=(o,x=o.x,y=o.y,angle=o.angle)=>{const rad=(Number(angle)||0)*Math.PI/180,cx=x+o.w/2,cy=y+o.h/2,w=Math.abs(o.w*Math.cos(rad))+Math.abs(o.h*Math.sin(rad)),h=Math.abs(o.w*Math.sin(rad))+Math.abs(o.h*Math.cos(rad));return{left:cx-w/2,right:cx+w/2,top:cy-h/2,bottom:cy+h/2,cx,cy};};
const c={window:{},m2LayoutState:{racks:[]},m2LayoutSymbols:[],m2RackBounds:bounds,m2SymbolBounds:bounds,m2B2BFootWidth:()=>100,m2NearestSymbolRackRelation(){}};vm.createContext(c);vm.runInContext(fs.readFileSync('scripts/column-collision-v204.js','utf8'),c);vm.runInContext('('+installSymbolSpace.toString()+')()',c);const api=c.window.rafexSymbolSpaceV236;
for(const type of ['person','forklift','door','column','barrier']){const s={id:1,type,x:0,y:0,w:10,h:10};assert(api.move(s,1400,950));assert.equal(s.x,1400);assert(api.move(s,-200,-100));}
const rack={id:1,x:100,y:100,w:290,h:110,b2bLayout:{sectionWidth:2700},b2b:{tunnelHeight:0}};c.m2LayoutState.racks=[rack];
const barrier={id:2,type:'barrier',x:150,y:50,w:40,h:10,blocking:true};assert(!api.move(barrier,150,300));assert.equal(barrier.y,90,'Fast drag stops at front of ordinary rack');assert(!api.valid({...barrier,y:120}));
rack.b2b.tunnelHeight=2500;assert(api.move(barrier,150,130),'Barrier enters tunnel between uprights');assert.equal(c.m2BarrierHostRack(barrier).id,1);assert(!api.valid({...barrier,x:95}),'Tunnel uprights remain solid');assert(!api.valid({...barrier,type:'column'}),'Columns cannot enter tunnels');assert(!c.m2RackOverlapsBlockingSymbol(rack));c.m2LayoutSymbols=[barrier];assert(!c.m2RackOverlapsBlockingSymbol(rack));rack.b2b.tunnelHeight=0;assert(c.m2RackOverlapsBlockingSymbol(rack));assert.equal(c.m2BarrierHostRack(barrier),null);
assert(api.place(barrier));assert(api.valid(barrier));
rack.b2b.tunnelHeight=2500;rack.angle=90;const rotated={...barrier,x:220,y:130,w:10,h:20};assert(api.valid(rotated));assert.equal(c.m2BarrierHostRack(rotated).id,1);
console.log('PASS unbounded symbols, swept barrier collision, tunnel opening and upright clearance, rotated tunnel, column exclusion, creation placement, reverse rack collision');

// Cross-check the array's temporary index against placement in the full proposed
// scene. A failed array must leave the original rack and symbol lists untouched.
const batch=c.window.rafexColumnV204.validCopies;
const column={id:7,x:-64,y:64,w:12,h:12,type:'column',blocking:true};
c.m2LayoutSymbols=[column];
function compare(newRacks,copies){
 const original=c.m2LayoutState.racks,saved=c.m2LayoutSymbols;
 const actual=batch(newRacks,copies);
 assert.equal(c.m2LayoutState.racks,original);
 assert.equal(c.m2LayoutSymbols,saved);
 try{
  c.m2LayoutState.racks=original.concat(newRacks);
  c.m2LayoutSymbols=saved.concat(copies);
  assert.equal(actual,copies.every(s=>api.valid(s)),JSON.stringify(copies));
 }finally{c.m2LayoutState.racks=original;c.m2LayoutSymbols=saved;}
 return actual;
}
assert(compare([], [rotated]));
assert(!compare([], [{...rotated,type:'column'}]));
assert(!compare([], [{...column,id:8}]));
assert(compare([], [{...column,id:8,x:-52}]));
assert(!compare([], [{...column,id:8,x:-52},{...column,id:9,x:-51}]));
assert(!compare([], [{...column,id:8,x:NaN,type:'door'}]));
const newRack={...rack,id:10,x:-500,y:-500};
for(const angle of [0,45,90,180])for(const type of ['barrier','column','door']){
 for(let x=-560;x<-120;x+=13)compare([{...newRack,angle}],[{...column,id:9,type,x,y:-450}]);
}
assert(!compare([], [{...column,id:8,x:-50000,w:100000}]));
let calls=0;
c.m2RackBounds=r=>{calls++;return bounds(r)};
const racks=Array.from({length:1000},(_,i)=>({...newRack,id:20+i,x:i*350}));
const copies=Array.from({length:500},(_,i)=>({...column,id:2000+i,x:i*350,y:750}));
assert(batch(racks,copies));
assert.equal(calls,racks.length+c.m2LayoutState.racks.length);
console.log('PASS array collision parity, proposed copy conflicts, tunnel angles, edge contact and one bounds lookup per rack.');
