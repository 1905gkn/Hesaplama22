import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const source=fs.readFileSync(new URL('./layout-speed-v248.js',import.meta.url),'utf8');
const start=source.indexOf(' let pan=null'),end=source.indexOf(' function schedule()',start);
assert(start>=0&&end>start);
let rect={left:30,top:1046,right:505,bottom:1975,width:475,height:929};
const racks=Array.from({length:100},(_,i)=>({id:i+1,x:110+i,y:300+i,w:3,h:3}));
let clip=null,boundsCalls=0;
const box=r=>({left:r.x,top:r.y,right:r.x+r.w,bottom:r.y+r.h});
const node={getBoundingClientRect:()=>rect,closest:()=>clip&&{getBoundingClientRect:()=>clip},getScreenCTM:()=>({inverse:()=>null})};
const context={full:0,state:()=>({racks}),document:{getElementById:()=>node},innerWidth:536,innerHeight:1000,DOMPoint:class{constructor(x,y){this.x=x;this.y=y;}matrixTransform(){return{x:this.x-rect.left,y:this.y-rect.top};}},m2EditingIndexReady:()=>true,m2IndexedViewportEntries:()=>racks.map(rack=>({rack,hit:box(rack)})),m2RackBounds:r=>{boundsCalls++;return box(r);}};
const state={racks};
context.state=()=>state;
context.m2IndexedRackById=id=>racks[id-1];
vm.createContext(context);
vm.runInContext(source.slice(start,end),context);
assert.equal(context.compute().size,0,'A drawing below the fold needs only lightweight rack bodies');
rect={...rect,top:850,bottom:1779};
assert.equal(context.compute().size,0,'A visible top sliver still culls racks below it');
rect={...rect,top:250,bottom:1179};
assert.equal(context.compute().size,100,'Scrolling to the rack region restores its racks');
clip={left:30,top:250,right:505,bottom:490};
assert.equal(context.compute().size,0,'The scroll container clips the SVG before body details are drawn');
clip={...clip,bottom:680};
assert.equal(context.compute().size,100,'The clipped viewport restores every visible detail');
racks[0].sharedFootWith=100;
clip={...clip,bottom:585};
assert(context.compute().has(100),'A visible child keeps the preceding rack that paints its shared upright');
assert(context.compute().size<100,'The shared upright dependency does not force the rest of the drawing');
assert.equal(boundsCalls,0,'The warm viewport uses existing indexed bounds');
context.visible=context.compute();
assert(context.compute(true).size>context.visible.size,'Warm the next rows before they come into view');
assert(context.sameVisible(new Set([1,2])),'A smaller viewport does not require another draw');
assert(!context.sameVisible(new Set([99])),'A new rack must be promoted');
context.m2VisibleRackDimensions={length:new Set([99]),depth:new Set()};
assert(context.compute().has(99),'Offscreen anchors of visible dimensions keep their details');
context.m2VisibleRackDimensions.length.clear();
Object.assign(context,{renderer:null,trimTimer:0,prefetchFrame:0,clearTimeout});
let paints=0;
context.m2RenderLayout=()=>paints++;
context.m2PerfRackDomTable=new Map([[99,{node:{hasAttribute:name=>name==='data-rack-viewport-body'}}]]);
const drag={groupMembers:[{id:1},{id:99}]};
assert(!context.compute().has(99));
context.prepareDrag(drag);
assert.equal(paints,1,'Without a compatible renderer, repaint once before moving the group');
state.drag=drag;
assert(context.compute().has(99),'An offscreen moving member retains full geometry during its drag');
state.drag=null;
assert(!context.compute().has(99),'Once placed, an offscreen rack can use the lightweight outline again');
context.prepareDrag({id:1});
assert.equal(paints,1,'Dragging a detailed rack needs no extra paint');

// Mount a lightweight member next to an existing detailed one. Promotion and
// eviction must update both lookup tables without detaching the stationary rack.
const layer={isConnected:true},updates=[],runtime=new Map(),paintedNodes=new WeakSet();
const makeNode=(id,detail)=>({
 parentNode:layer,dataset:{rack:String(id)},getAttribute:()=>null,
 hasAttribute:key=>key==='data-rack-viewport-body'&&!detail,
 replaceWith(next){updates.push([id,Number(next.dataset.rack)]);this.parentNode=null;}
});
const records=new Map(racks.map((rack,order)=>[rack.id,{order,rack}]));
Object.assign(racks[98],{layoutView:'b2b-top',b2bLayout:{}});
const stationary=makeNode(1,true);
context.m2PerfRackDomTable.set(1,{node:stationary});
context.m2PerfRackDomTable.set(99,{node:makeNode(99,false)});
const decorations=[];
Object.assign(context,{paintedNodes,ns:'svg',scene:null,m2B2BOutline:false,
 m2EditingIndex:{records},m2PerfRackAuxDomTable:new Map(),m2LayoutRuntimeCache:{domNodes:runtime},
 window:{rafexViewportIsKonsol:()=>false,rafexCommonSingleLineLetterV58:{decorateSubset(){}},
  rafexDecorateViewportRacks:(added,byId,removed)=>decorations.push([added.length,byId.size,removed.length])}});
context.document.createElementNS=()=>({set innerHTML(value){this.children=[makeNode(99,value==='detail')];}});
context.setRenderer(layer,(rack,order,detail)=>{
 assert.equal(rack.id,99);assert.equal(order,98);return detail?'detail':'path';
});
context.prepareDrag(drag);
assert.equal(paints,1,'Do not render the layout to start a normal group drag');
assert(context.visible.has(99));
assert(!context.hasLightweightRack([99]));
assert.equal(runtime.get('rack:99'),context.m2PerfRackDomTable.get(99));
assert(paintedNodes.has(runtime.get('rack:99').node));
assert(context.patchDetails([99],false));
assert(!context.visible.has(99));
assert(context.hasLightweightRack([99]));
assert.equal(context.m2PerfRackDomTable.get(1).node,stationary);
assert.deepEqual(decorations,[[1,1,0],[0,0,1]]);
context.m2PerfRackAuxDomTable.set(99,[{}]);
assert(!context.patchDetails([99],true),'Do not swap a group with separate dimension nodes');
assert.deepEqual(updates,[[99,99],[99,99]]);
context.full=1;
assert.equal(context.compute(),null,'Export bypasses viewport simplification');
assert.match(source,/addEventListener\('scroll',\(\)=>\{invalidatePointer\(\);if\(svg&&state\(\)\?\.racks\.length>=80\)schedule\(\)/);
console.log('PASS narrow viewport: offscreen canvas, visible sliver, and scroll-driven rack visibility');

// Exercise the compositor preview without a browser. Idle wheel bursts must
// settle, and switching back to the exact SVG must cancel stale callbacks.
const style=()=>({getPropertyValue:()=>'',getPropertyPriority:()=>'',setProperty(k,v){this[k]=v;}});
const parentElement={style:style(),classList:{contains:()=>true}};
const surface={parentElement,isConnected:true,style:style(),hasAttribute:()=>false,
 getBoundingClientRect:()=>({width:1000,height:500}),getScreenCTM:()=>({a:2,b:0,c:0,d:2}),
 viewBox:{baseVal:{x:0,y:0,width:500,height:250}},querySelector:()=>null};
let timer=null,checks=0;
Object.assign(context,{full:0,svg:surface,visible:new Set(),getComputedStyle:()=>({transform:'none'}),
 setTimeout:fn=>(timer=fn),clearTimeout:()=>{timer=null;},schedule:()=>checks++,cancelAnimationFrame(){}});
context.m2EditingIndex.revision=1;
vm.runInContext('coverage={left:0,top:0,right:500,bottom:250,revision:1};',context);
const preview=()=>context.previewPan({node:surface},{x:50,y:25,w:400,h:200},context.stopPan);
assert(preview());
assert.equal(surface.style.transform,'translate3d(-125px,-62.5px,0) scale(1.25)');
assert.equal(checks,0,'No repeated scans within the detailed region');
context.m2EditingIndex.revision++;
assert(preview());
assert.equal(checks,1,'An edit invalidates the prepared region');
timer();
assert.equal(timer,null);
assert.equal(surface.style.transform,'');
assert(preview());
assert(!context.previewPan({node:surface},{x:0,y:0,w:100,h:50}),'Large scale changes must rebase');
context.stopPan();
assert.equal(timer,null);
console.log('PASS wheel burst, snapshot invalidation, scale limit and cleanup');
