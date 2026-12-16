import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';import{transform}from './single-rack-type-v563.mjs';
const html=transform(fs.readFileSync(process.argv[2]||'tmp/features-v555/preview562.html','utf8'));
for(const m of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi))if(m[1].trim())new vm.Script(m[1]);
const start=html.indexOf('  const clone =',html.indexOf('data-rafex-replace-type="v319"')),end=html.indexOf('  function applyReplacement(target, source)',start),code=html.slice(start,end);
const rack={id:1,typeName:'B',rafexSystem:'b2b',x:0,y:0,w:100,h:50,widthMm:1000,depthMm:500,angle:0,b2b:{},b2bLayout:{rowCount:1},locked:true},peer={...structuredClone(rack),id:2,x:500};
const drawing={rafexSystem:'b2b',totalWidth:1200,railLength:600,b2b:{rowType:'single',accessories:[{type:'tray',levels:[1]}]},b2bLayout:{rowCount:1},levels:6,palletHeight:1600};
let doc={activeAreaId:'a',areas:[{id:'a',name:'Alan',layout:{scale:.1,racks:[rack,peer],symbols:[],points:[],closed:false}},{id:'b',layout:{scale:.1,racks:[{...structuredClone(rack),id:3}],symbols:[]}}]};
const catalog=[{id:10,name:'B',__rafexSystem:'b2b',drawing:structuredClone(rack)},{id:11,name:'C',__rafexSystem:'b2b',drawing}],original=structuredClone(doc),typesBefore=JSON.stringify(catalog);
let denied=false,blocked=false;const c={window:{rafexProjectTypesV133:catalog,rafexProjectIdentityV133:{uuid:'owner'},rafexAreaDocument:()=>structuredClone(doc),rafexCanEditProjectV134:()=>!denied,rafexReplaceAreaDocumentV319:next=>{doc=next;}},document:{getElementById:()=>null},m2SavedRackTypes:catalog,m2B2BRecordV108:x=>x,m2TypeColor:()=> '#123',m2LayoutState:doc.areas[0].layout,m2LayoutSymbols:[],m2UndoHistory:[],m2UpdateUndoButton(){},m2RenderLayout(){},m2RefreshActiveReport(){},m2RackLocalPoint:(r,x,y)=>({x:r.x+r.w/2+x,y:r.y+r.h/2+y}),m2RackBounds:r=>({left:r.x,right:r.x+r.w,top:r.y,bottom:r.y+r.h}),m2RackInsideArea:()=>!blocked,m2PerfCollisionCandidates:()=>[],m2RackFootPoints:()=>[]};
vm.runInNewContext(code,c);const result=c.window.rafexReplaceSingleRack563(1,'b2b:11');assert.equal(result.typeName,'C');assert.equal(result.id,1);assert.equal(result.w,120);assert.equal(result.levels,6);assert.equal(result.b2b.accessories[0].type,'tray');assert.deepEqual(JSON.parse(JSON.stringify(doc.areas[0].layout.racks[1])),original.areas[0].layout.racks[1]);assert.equal(JSON.stringify(doc.areas[1]),JSON.stringify(original.areas[1]));assert.equal(JSON.stringify(catalog),typesBefore);assert.equal(c.m2UndoHistory.length,1);assert.equal(JSON.stringify(c.m2UndoHistory[0].replaceTypeV319.areas),JSON.stringify(original));
doc=structuredClone(original);
const layout=doc.areas[0].layout;
layout.racks[0].typeName='E';
layout.racks.push({...structuredClone(layout.racks[0]),id:4,x:250});
const unselected=JSON.stringify(layout.racks[1]);
catalog.push({id:12,name:'B',__rafexSystem:'b2b',drawing:{...drawing,totalWidth:1000,railLength:500}});
blocked=true;
c.window.rafexReplaceSingleRack563(1,'b2b:12',[1,4]);
assert.deepEqual(structuredClone(doc.areas[0].layout.racks.filter(r=>[1,4].includes(r.id)).map(r=>[r.id,r.typeName,r.x,r.w,r.levels])),[[1,'B',0,100,6],[4,'B',250,100,6]]);
assert.equal(JSON.stringify(doc.areas[0].layout.racks[1]),unselected);
const saved=JSON.stringify(doc),undoCount=c.m2UndoHistory.length;
assert.throws(()=>c.window.rafexReplaceSingleRack563(1,'b2b:11',[1,4]),/çakışıyor/);
assert.equal(JSON.stringify(doc),saved);assert.equal(c.m2UndoHistory.length,undoCount);
denied=true;assert.throws(()=>c.window.rafexReplaceSingleRack563(1,'b2b:11'),/değiştirilemiyor/);assert.equal(transform(html),html);
console.log('PASS single and non-contiguous batch replacement; identical footprints bypass placement checks; real collision rolls back the full batch; undo, read-only and syntax');


