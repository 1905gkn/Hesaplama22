import {driveInUprightHeight} from '../client/drive-in-height.mjs';
import {mekikSideMetrics} from '../client/mekik-side-metrics.mjs';
import fs from'node:fs';import assert from'node:assert/strict';import vm from'node:vm';import {deepLevelModel598,deepTraverseCatalog598}from'../client/deep-levels-v598.mjs';import {mekikStepped}from'../client/mekik-stepped.mjs';import {driveStepped}from'../client/drive-stepped.mjs';import {layoutSnapshot}from'../client/layout-3d-data.mjs';import {rackParts}from'../client/layout-3d-geometry.mjs';import {palletRowsV395}from'./report-final-pallet-v393.mjs';import {transform}from'./deep-levels-v598.mjs';
const base={id:1,rafexSystem:'mekik2',systemType:'fifo',bays:2,levels:3,depth:5,palW:1200,palD:800,palletWeight:1000,palletHeight:1200,firstRailHeight:430,railHeight:170,railLength:4350,totalWidth:3000,footType:100,levelH:1630,plan:{feet:[1100,1100,550],braces:[800,800]},palletPositions:[0,1000,1850,2700,3550],x:0,y:0,w:3000,h:4350};const specs=[{palletHeight:1000,palletWeight:600},{palletHeight:1600,palletWeight:1200},{palletHeight:800,palletWeight:900}];
for(const system of ['mekik2','drive']){const key=system==='drive'?'driveCustomizationV521':'mekikCustomizationV514',r={...base,rafexSystem:system,systemType:system==='drive'?'drive':'fifo',[key]:{groundPallet:false,heightMode:'auto',levelSpecs:specs}},model=system==='drive'?driveStepped(r):mekikStepped(r);assert.deepEqual(model.errors,[]);assert.deepEqual(model.floors.map(f=>f.y),(system==='drive'?[430,2060,3940]:[430,1860,3880]));assert.deepEqual(model.floors.map(f=>f.palletHeight),[1000,1600,800]);const traverseRows=model.rows.filter(r=>r.name==='Travers');if(system==='drive'){assert.equal(traverseRows.length,0);assert.equal(model.rows.find(r=>r.name==='Üst bağlantı traversi').qty,2*model.frames.length*r.bays);}else{assert(traverseRows.length>0);assert(traverseRows.every(r=>/ST(37|52)/.test(r.spec)));}assert.equal(model.height%50,0);const snap=layoutSnapshot({scale:1,racks:[r]}).racks[0];assert.deepEqual(snap.floors,(system==='drive'?[.43,2.06,3.94]:[.43,1.86,3.88]));assert.deepEqual(snap.palletHeights,[1,1.6,.8]);const loads=rackParts(snap,{cad:true}).filter(p=>p.kind==='load');assert(loads.some(p=>Math.abs(p.h-1.44)<.001));assert.deepEqual((system==='drive'?driveStepped:mekikStepped)(JSON.parse(JSON.stringify(r))),model);assert.equal(palletRowsV395([{name:'A',drawing:r}]).length,3);const m=deepLevelModel598(r,specs);assert.equal(m.totalPalletLoad,13500);assert.equal(deepLevelModel598({...r,footLoadStart:'first'},specs).totalPalletLoad,10500);if(system==='mekik2')assert(m.floors.every(f=>f.capacity>=f.load));else assert(m.floors.every(f=>f.traverseType===undefined));assert.equal(deepLevelModel598(r,[{...specs[0],selectionMode:'manual',traverseType:'ST52|50×70×1,5'},...specs.slice(1)]).floors[0].traverseType,system==='drive'?undefined:'ST52|50×70×1,5');assert.equal(Boolean(deepLevelModel598(r,[{palletWeight:10000},...specs.slice(1)]).errors.length),system==='mekik2');assert(deepLevelModel598(r,[specs[0],{...specs[1],height:500},specs[2]]).errors.some(e=>e.includes('çakışıyor')));}
const spacingRack={...base,rafexSystem:'drive',levels:2,driveCustomizationV521:{groundPallet:false,levelSpecs:[{palletHeight:1000},{palletHeight:900}]}};
for(const levelH of [1800,2000]){
 const model=driveStepped({...spacingRack,levelH});
 assert.equal(model.floors[1].y-model.floors[0].y,levelH);
}
const legacyManual={...spacingRack,levelH:1900,rafexSystem:undefined,driveCustomizationV521:{...spacingRack.driveCustomizationV521,levelSpecs:[{palletHeight:1000,selectionMode:'manual',traverseType:'obsolete'}, {height:2500,palletHeight:900}]}};
assert.equal(driveStepped(legacyManual).floors[1].y,2500);
assert(!driveStepped(legacyManual).errors.some(e=>e.includes('katalogda')||e.includes('kapasitesi')));
for(const railHeight of [150,170]){
 const r={...base,railHeight,levels:2};
 const specs=height=>[{}, {selectionMode:'manual',traverseType:'ST52|50×'+height+'×1,5'}];
 const low=deepLevelModel598(r,specs(50)),high=deepLevelModel598(r,specs(70));
 assert.equal(high.floors[1].y-low.floors[1].y,20);
 assert.equal(low.floors[1].y-low.floors[0].y-1200-150,260);
 const fixed=deepLevelModel598(r,[{}, {...specs(70)[1],height:low.floors[1].y}]);
 assert.equal(fixed.floors[1].y,low.floors[1].y,'Explicit support elevations remain fixed');
}
if(fs.existsSync('dist/index.html')){const h=fs.readFileSync('dist/index.html','utf8');assert(h.includes('data-deep-levels="v598"'));assert.equal(transform(h),h);for(const m of h.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g))if(!/src=|application\/json/.test(m[1]))new vm.Script(m[2]);}
console.log('PASS both deep systems: distinct level heights/weights/types, catalogue limits, manual capacity guard, collisions, 50mm uprights, 3D snapshot, BOM, pallet report and JSON roundtrip.');

const groundRack={...base,id:2,rafexSystem:'drive',systemType:'drive',firstRailHeight:1600,driveCustomizationV521:{groundPallet:true,groundPalletHeight:900,levelSpecs:[{palletHeight:1050}]}};
const groundModel=driveStepped(JSON.parse(JSON.stringify(groundRack)));
const recalculateGap={...groundRack,palletPositions:[]};
const defaultGapModel=driveStepped(recalculateGap);
assert.equal(defaultGapModel.positions[1]-defaultGapModel.positions[0]-groundRack.palD,50);
assert.deepEqual(groundModel.positions,groundRack.palletPositions);
for(const firstPalletGap of [0,200]){
 const saved=driveStepped({...recalculateGap,firstPalletGap});
 assert.equal(saved.positions[1]-saved.positions[0]-groundRack.palD,firstPalletGap);
}
assert.equal(groundModel.groundPallet.height,900);
for(const enabled of [true,false]){
 const model=driveStepped({...groundRack,bays:8,driveCustomizationV521:{...groundRack.driveCustomizationV521,groundPallet:enabled}});
 const sections=groundRack.levels+Number(enabled);
 assert.equal(model.rows.find(row=>row.name==='Palet dayama traversi').qty,8*sections);
 const sets=model.rows.find(row=>row.name==='Deprem çaprazı');
 assert.equal(sets.spec,sections+' kat');
 assert.equal(sets.qty,3);
 assert.equal(model.rows.find(row=>row.name==='Deprem çaprazı profili').qty,sets.qty*sections*2);
 assert.equal(model.rows.find(row=>row.name==='ARKA ÇAPRAZ PROFİL L=3000').qty,2*sections);
 const frameQty=model.rows.filter(row=>row.name==='Ayak takımı').reduce((sum,row)=>sum+row.qty,0);
 assert.equal(model.rows.find(row=>row.name==='L PARÇASI').qty,2*frameQty);
 assert.equal(model.rows.find(row=>row.name==='Tek yönlü konsol').qty,2*frameQty*groundRack.levels);
}
assert.equal(groundModel.rows.find(row=>row.name==='Palet dayama traversi').qty,(groundRack.levels+1)*groundRack.bays);
assert.equal(groundModel.floors[0].palletHeight,1050);
assert.equal(groundModel.capacity,driveStepped({...groundRack,driveCustomizationV521:{...groundRack.driveCustomizationV521,groundPallet:false}}).capacity+base.bays*base.depth);
const raised=driveStepped({...groundRack,firstRailHeight:1000});
assert.equal(raised.groundPallet.height,900);
assert.equal(raised.floors[0].y,1180);
const legacy={...groundRack,firstRailHeight:430};delete legacy.driveCustomizationV521;
const legacySnap=layoutSnapshot({scale:1,racks:[legacy]}).racks[0];
assert.equal(legacySnap.driveStepped.groundPallet.height,1200);
assert.equal(legacySnap.driveStepped.capacity,driveStepped({...legacy,driveCustomizationV521:{groundPallet:false}}).capacity+base.bays*base.depth);
assert(rackParts(legacySnap,{cad:true,palletInstances:true}).some(p=>p.kind==='palletTimber'&&p.y===0));
const groundSnap=layoutSnapshot({scale:1,racks:[groundRack]}).racks[0];
const groundParts=rackParts(groundSnap,{cad:true,palletInstances:true});
assert.equal(groundParts.filter(p=>p.kind==='palletTimber'&&p.y===0).length,base.bays*base.depth);
assert.equal(groundParts.filter(p=>p.kind==='load').length,rackParts({...groundSnap,driveStepped:{...groundSnap.driveStepped,groundPallet:null}},{cad:true,palletInstances:true}).filter(p=>p.kind==='load').length+base.bays*base.depth);
assert.equal(rackParts({...groundSnap,showPallets:false},{cad:true,palletInstances:true}).filter(p=>p.kind==='palletTimber').length,0);
const legacyGeometry={...groundSnap,driveStepped:{...groundSnap.driveStepped,groundPallet:{height:900,weight:1000,position:0}}};
assert.equal(rackParts(legacyGeometry,{cad:true,palletInstances:true}).filter(p=>p.kind==='palletTimber'&&p.y===0).length,base.bays*base.depth);
const nativeSource=fs.readFileSync('client/drive-in-viewer.entry.js','utf8');
const groundStart=nativeSource.indexOf('    const groundPallet=stepped?.groundPallet;');
const groundEnd=nativeSource.indexOf('    addPalletWeights599',groundStart);
assert(groundStart>=0&&groundEnd>groundStart);
const planks=[],boxes=[];
const nativeGround=vm.runInNewContext('(function(){'+nativeSource.slice(groundStart,groundEnd)+'})',{
 stepped:groundModel,c:{showPallets:true,palletDepth:800,palletWidth:1200},FRONT_DISPLAY_BAYS:5,
 uprightWidth:90,bayClear:1350,bayPitch:1440,frontY:0,palletThickness:160,paletScale:{},
 THREE:{Vector3:class{constructor(x,y,z){Object.assign(this,{x,y,z});}}},technicalMaterials:{palet:{}},
});
nativeGround.call({models:{palet:{}},addPart(_model,_scale,point){planks.push(point)},addLoadBox(_size,point){boxes.push(point)}});
assert.deepEqual(planks.map(p=>p.x),[765,2205,3645,5085,6525]);
assert.equal(boxes.length,5);
const sandbox={window:{rafexDriveSteppedV521:driveStepped,rafexMekikSideMetricsV518:mekikSideMetrics},m2ShowSidePallets:true,fmt:String,m2Ayak2FrontRaster:''};
const height=vm.runInNewContext('d=>('+driveInUprightHeight.toString()+')(d,window.rafexDriveSteppedV521??null)',sandbox);
assert.equal(height(groundRack),groundModel.height,'Browser report must calculate Drive-In height without a module-local binding');
if(fs.existsSync('dist/index.html')){
 const html=fs.readFileSync('dist/index.html','utf8');
 const ctx=vm.createContext(sandbox);
 for(const name of ['m2PalletDepthLayout','m2PalletGapSummary','m2MekikSetProjection']){
  const start=html.indexOf('function '+name+'('),end=html.indexOf('\n      function ',start+10);
  vm.runInContext(html.slice(start,end),ctx);
 }
 const svg=ctx.m2MekikSetProjection('side',groundRack,0,0,920,610);
 assert.equal([...svg.matchAll(/data-side-level="0"/g)].length,base.depth,'Every ground pallet must appear in the side elevation');
 assert(!ctx.m2MekikSetProjection('side',{...groundRack,showPallets:false}).includes('data-side-level="0"'));
 const extra={...groundRack,hasExtra:true,plan:{...groundRack.plan,braces:[...groundRack.plan.braces,250]}};
 const terminal=extra.railLength-extra.footType/2;
 const extraSvg=ctx.m2MekikSetProjection('side',extra,0,0,920,610);
 const extraPosts=[...extraSvg.matchAll(/data-position-mm="([^"]+)" data-extra-profile="true"[^>]*><rect[^>]*height="([^"]+)"/g)];
 assert.equal(extraPosts.length,1,'Draw exactly one terminal post with extra profile enabled');
 assert.equal(Number(extraPosts[0][1]),terminal,'Terminal matches the position of the 3D profile');
 assert.equal(Number(extraPosts[0][2]),driveStepped(extra).height,'Terminal shows its full model height');
 assert(!svg.includes('data-extra-profile="true"'),'Do not draw an extra post when the setting is off');
}
console.log('PASS Drive-In floor pallets in all lanes and depths, existing pallet height, clearance, visibility toggle and saved data.');
