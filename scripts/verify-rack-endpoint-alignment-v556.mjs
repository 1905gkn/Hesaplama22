import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
import {rackEnds556,groupEnds556,transform} from './rack-endpoint-alignment-v556.mjs';
const layout={sectionWidth:80,rowCount:1,palletDepth:200,palletOverhang:20,frameDepth:160,rowGap:0};
const base={id:1,x:0,y:0,w:100,h:20,angle:0,footType:10,b2bLayout:layout,depthMm:200};
const xy=points=>points.map(({x,y})=>[x,y]);
assert.deepEqual(xy(rackEnds556(base)),[[5,6],[5,14],[95,6],[95,14]]);
for(const angle of [0,90,180,270]){const ends=rackEnds556({...base,angle});assert.equal(ends.length,4);assert.ok(Math.abs(Math.hypot(ends[2].x-ends[0].x,ends[2].y-ends[0].y)-90)<1e-8);}
assert.deepEqual(xy(rackEnds556({...base,angle:90})),[[54,-35],[46,-35],[54,55],[46,55]]);
const double={...base,h:40,depthMm:400,b2bLayout:{...layout,rowCount:2}};
assert.deepEqual(xy(rackEnds556(double)).slice(4),[[5,26],[5,34],[95,26],[95,34]]);
assert.deepEqual(xy(rackEnds556({...base,sharedFootSide:'left'},0,0,{sharedRow:()=>true})),[[95,6],[95,14]]);
const row=[{...base,joinGroup:'g'},{...base,id:2,x:90,joinGroup:'g',sharedFootSide:'left'}],origins=row.map(({id,x,y})=>({id,x,y}));
assert.equal(groupEnds556(row,origins,(r,x,y)=>rackEnds556(r,x,y,{sharedRow:()=>Boolean(r.sharedFootSide)})).length,6);
const plan={width:1000,length:1200,foot:100,pitch:900,bays:1,hasExtra:true,sequence:[{kind:'braces',y:0,length:200},{kind:'feet',y:200,length:800}]};
const planCenters=rackEnds556({...base,b2bLayout:null,w:100,h:120},0,0,{plan});
assert.deepEqual(xy(planCenters).map(point=>point.map(value=>Math.round(value*10)/10)),[[5,20.9],[5,99.1],[5,120],[95,20.9],[95,99.1],[95,120]]);
assert.deepEqual(xy(rackEnds556({...base,b2bLayout:null},0,0,{konsol:[[8,13],[72,13]]})),[[8,13],[72,13]]);
assert.deepEqual(rackEnds556({...base,b2bLayout:null}),[]);
const consoleSource=fs.readFileSync(new URL('./patch-free-konsol-plan-v38.mjs',import.meta.url),'utf8');
const consoleStart=consoleSource.indexOf('  const text='),consoleEnd=consoleSource.indexOf('  function drawPlan(group,rack)',consoleStart);
assert(consoleStart>=0&&consoleEnd>consoleStart);
const consoleContext=vm.createContext({window:{},m2SavedRackTypes:[]});
vm.runInContext(consoleSource.slice(consoleStart,consoleEnd),consoleContext);
const consoleRack={id:4,x:0,y:0,w:213,h:100,widthMm:2130,konsol:{count:3,spacing:1000,side:'single'}};
const consoleFeet=consoleContext.window.rafexKonsolFootCentersV556;
assert.deepEqual(JSON.parse(JSON.stringify(consoleFeet(consoleRack))),[[6.5,6.5],[106.5,6.5],[206.5,6.5]]);
assert.deepEqual(JSON.parse(JSON.stringify(consoleFeet({...consoleRack,w:100,h:213,konsol:{...consoleRack.konsol,side:'double'}}))),[[50,6.5],[50,106.5],[50,206.5]]);
assert.equal(consoleFeet({...base,rafexSystem:'b2b'}),null);
const runtime=fs.readFileSync(new URL('./foot-center-alignment-v334.js',import.meta.url),'utf8'),fixture='<body><script data-rack-alignment="v249">'+runtime+'</script></body>',html=transform(fixture);assert.equal(transform(html),html);const code=html.match(/<script[^>]*>([\s\S]*?)<\/script>/)[1];new vm.Script(code);
// Drive the actual drag wrapper with a middle grab, unequal sizes and a different system.
const source={...base},target={...base,id:2,x:200,y:100,w:80,h:60,footType:20,b2bLayout:{...layout,sectionWidth:40}},state={racks:[source,target],scale:.013},window={addEventListener(){}};let allowed=true,calls=0;
const svg={getScreenCTM:()=>({a:1,b:0,c:0,d:1,e:0,f:0}),append(n){n.isConnected=true;n.parentNode=this;}},document={addEventListener(){},querySelector:()=>null,getElementById:()=>svg,createElementNS:()=>({setAttribute(){},remove(){this.isConnected=false;}})};
const sandbox={window,document,m2LayoutState:state,m2B2BFootWidth:r=>r.footType,m2SvgPoint:({clientX,clientY})=>({x:clientX,y:clientY}),m2ApplyLiveRackDrag(_svg,drag,x,y){calls++;source.x=x-drag.dx;source.y=y-drag.dy;},m2RackInsideArea:()=>allowed,m2RackOverlaps:()=>false,m2GroupTranslationValid:()=>allowed,m2RenderLayout(){},m2FinishRetainedDragV107(){},DOMPoint:class{constructor(x,y){this.x=x;this.y=y;}matrixTransform(){return this;}}};vm.createContext(sandbox);vm.runInContext(code,sandbox);
state.drag={id:1,originX:0,originY:0,dx:50,dy:10};sandbox.m2ApplyLiveRackDrag(svg,state.drag,163,113);assert.equal(source.x,115);assert.equal(source.y,104);assert.equal(calls,1);
// Hysteresis retains the same end until the mouse leaves the 12 pixel release range.
sandbox.m2ApplyLiveRackDrag(svg,state.drag,169,117);assert.equal(source.x,115);assert.equal(source.y,104);
sandbox.m2ApplyLiveRackDrag(svg,state.drag,190,155);assert.equal(source.x,140);assert.equal(source.y,145);
window.rafexAlignmentEnabledV256=false;sandbox.m2ApplyLiveRackDrag(svg,state.drag,163,113);assert.equal(source.x,113);assert.equal(source.y,103);
window.rafexAlignmentEnabledV256=true;allowed=false;source.x=source.y=0;state.drag={id:1,originX:0,originY:0,dx:50,dy:10};sandbox.m2ApplyLiveRackDrag(svg,state.drag,163,113);assert.equal(source.x,113);assert.equal(source.y,103);
// Retained drag maps screen coordinates with its cached rectangle. The SVG
// matrix can disagree when the viewport is stretched or letterboxed.
allowed=true;source.x=source.y=0;
sandbox.m2SvgPoint=({clientX,clientY})=>({x:(clientX-120)/2,y:(clientY-80)/3});
state.drag={id:1,originX:0,originY:0,dx:50,dy:10};
const measured=[];
const resized=vm.createContext({...sandbox,m2ApplyLiveRackDrag(_svg,drag,clientX,clientY){
 const p=sandbox.m2SvgPoint({clientX,clientY});source.x=p.x-drag.dx;source.y=p.y-drag.dy;measured.push([clientX,clientY]);
}});
vm.runInContext(code,resized);
resized.m2ApplyLiveRackDrag(svg,state.drag,446,419);
assert.equal(measured.length,1);
assert(Math.hypot(measured[0][0]-450,measured[0][1]-422)<1e-8);
assert(Math.hypot(source.x-115,source.y-104)<1e-8);
console.log('PASS v556: physical upright centers, mixed widths, double rows, rotated racks, shared uprights, group selection, hysteresis and collision validation.');
