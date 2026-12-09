import {driveStepped} from '../client/drive-stepped.mjs';
import {driveRearBracePlan} from '../client/drive-rear-brace-plan.mjs';
import {rackParts} from '../client/layout-3d-geometry.mjs';
import fs from'node:fs';import zlib from'node:zlib';import assert from'node:assert/strict';import{createRequire}from'node:module';import * as T from'three';import{GLTFLoader}from'three/examples/jsm/loaders/GLTFLoader.js';import{MeshoptDecoder}from'three/examples/jsm/libs/meshopt_decoder.module.js';import{nodeDraco}from'./kat-wire-test-decoder-v392.mjs';import{prepareCad,cadPlacements,driveVisualLevel609,driveTerminalPost}from'../client/layout-3d-cad.mjs';import{driveConsoleTemplate597}from'../client/hook-hole-joint-v597.mjs';import{consoleBearing608}from'../client/drive-console-seat-v608.mjs';import{layoutSnapshot}from'../client/layout-3d-data.mjs';
const loader=new GLTFLoader().setDRACOLoader(await nodeDraco(createRequire(import.meta.url),T)).setMeshoptDecoder(MeshoptDecoder),templates={};
for(const [name,key]of [['driveConsole','drive-in-v3-konsol'],['driveRail','drive-in-v3-ray'],['drivePost','drive-in-v3-ayak-top']]){const dir='assets/drive-in-src',b=zlib.gunzipSync(Buffer.from(fs.readdirSync(dir).filter(n=>n.startsWith(key+'.')).sort().map(n=>fs.readFileSync(dir+'/'+n,'utf8')).join(''),'base64'));const gl=await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');templates[name]=prepareCad(gl.scene,name);}
for(let bays=1;bays<=50;bays++){
 const plan=driveRearBracePlan(bays);
 const coverage=[...plan.openBays,...plan.braceBays.flat(),...plan.unassignedBays].sort((a,b)=>a-b);
 assert.deepEqual(coverage,Array.from({length:bays},(_,i)=>i+1));
 assert.equal(Boolean(plan.unassignedBays.length),[1,3,5].includes(bays));
 if(bays>=2)assert.deepEqual(plan.braceBays[0],[1,2]);
 if(bays>=4)assert.deepEqual(plan.braceBays.at(-1),[bays-1,bays]);
 const open=new Set(plan.openBays);
 for(const bay of open){
  assert(open.has(bay-1)||open.has(bay+1));
  assert(![1,2,3].every(offset=>open.has(bay+offset)));
 }
}
assert.deepEqual(driveRearBracePlan(12),{braceBays:[[1,2],[6,7],[11,12]],openBays:[3,4,5,8,9,10],unassignedBays:[]});
assert.deepEqual(driveRearBracePlan(11),{braceBays:[[1,2],[6,7],[10,11]],openBays:[3,4,5,8,9],unassignedBays:[]});
const terminal=driveTerminalPost(templates.drivePost);
assert.equal(terminal.geometries.length,1,'Drive-In terminal is one upright CAD body');
assert.equal(terminal.geometries[0].boundingBox.min.y,0);
assert.equal(driveTerminalPost(templates.drivePost),terminal);
templates.driveExtraPost=terminal;
templates.deepStraightTie={height:.08};
assert(templates.driveConsole.consoleBearing.at<.004,'Console broad shelf is below its triangular support, facing upward');const report=[];
for(const palW of [1000,1200,1300]){const rack={id:1,rafexSystem:'drive',bays:3,levels:3,depth:4,palW,palD:800,palletHeight:1200,firstRailHeight:430,railHeight:150,railLength:3550,totalWidth:3*(palW+150)+127,footType:127,levelH:1600,sideUprightHeight:5500,plan:{feet:[1100,1100],braces:[1150]},x:0,y:0,w:4500,h:3550};templates.b2bBeam={width:2.7,height:.18,referenceHeight:.18,geometries:[]};const r=layoutSnapshot({scale:1,racks:[rack]}).racks[0],p=cadPlacements(r,templates),rails=p.filter(p=>p.name==='driveRail'),consoles=p.filter(p=>p.name==='driveConsole');assert(rails.length&&consoles.length);const consoleTemplate=driveConsoleTemplate597(templates.driveConsole,consoles[0].consoleSpan),bearing=consoleBearing608(consoleTemplate.geometries),rail=templates.driveRail;
for(const c of consoles)for(const seat of bearing.seats){const candidate=rails.find(p=>Math.abs(p.x+Math.cos(p.ry||0)*rail.consoleBearing.seats[0].x*p.sx-c.x-(seat.x+(Math.sign(seat.x)*templates.driveConsole.consoleLipCenter-templates.driveConsole.consoleBearing.seats.find(b=>Math.sign(b.x)===Math.sign(seat.x)).x)*70/59))<1e-5&&Math.abs(p.y+Math.min(...rail.geometries.map(g=>g.boundingBox.min.y))*p.sy-c.y-bearing.at)<1e-5);assert(Math.abs(c.y+templates.driveConsole.consoleHoles[0].y-(templates.drivePost.holeBase+templates.drivePost.holeFirstOffset)-Math.round((c.y+templates.driveConsole.consoleHoles[0].y-templates.drivePost.holeBase-templates.drivePost.holeFirstOffset)/templates.drivePost.holePitch)*templates.drivePost.holePitch)<1e-6);assert(candidate,'Rail underside rests on the bracket seat');assert.equal(candidate.ry,seat.x>0?Math.PI:0,'Each bracket gets the opposite rail profile');assert(r.floors.some(y=>Math.abs(candidate.y+rail.consoleBearing.at*candidate.sy-driveVisualLevel609(y,templates))<1e-6),'Pallet bottom and upper load-bearing rail face share the same floor datum');assert(Math.abs(rail.consoleBearing.seats[0].width*candidate.sx-templates.driveConsole.consoleLipWidth*70/59)<1e-6);}
const fourBayRows=driveStepped({...rack,bays:4,levels:2,driveCustomizationV521:{groundPallet:false}}).rows;
assert.equal(fourBayRows.filter(row=>row.name==='Düz arabağ').reduce((sum,row)=>sum+row.qty,0),15);
const extra={...r,hasExtra:true},placements=cadPlacements(extra,templates),posts=placements.filter(p=>p.name==='driveExtraPost');
assert.equal(posts.length,r.bays+1);
assert(posts.every(p=>Math.abs(p.z-(r.depth-r.foot)/2)<1e-9&&Math.abs(p.sy*terminal.height-r.height)<1e-9));
assert.equal(placements.filter(p=>p.name==='drivePost').length,p.filter(p=>p.name==='drivePost').length);
assert.equal(rackParts(extra,{cad:true}).length-rackParts(extra,{cad:true,driveExtraCad:true}).length,2*r.bays+1);
assert.equal(placements.filter(p=>p.name==='b2bBeam').length-p.filter(p=>p.name==='b2bBeam').length,r.bays);
for(const [fixture,parts] of [[rack,p],[{...rack,hasExtra:true},placements]]){
 const model=driveStepped(fixture),rows=model.rows;
 const expectedTies=rows.filter(row=>row.name==='Düz arabağ').reduce((sum,row)=>sum+row.qty,0);
 assert.equal(parts.filter(part=>part.name==='deepStraightTie').length,expectedTies);
 assert.equal(rows.find(row=>row.name==='Derinliğine profil').qty,fixture.bays+1);
 assert.deepEqual(rows.find(row=>row.name==='Kılavuz rayı'),{name:'Kılavuz rayı',qty:fixture.bays+1,spec:model.depth+' derinlik',unit:'adet'});
 assert.equal(rows.find(row=>row.name==='Deprem çaprazı')?.qty??0,1);
 for(const [bays,groups,openBays] of [[3,1,0],[4,2,0],[5,2,0],[6,2,2],[7,2,3],[8,3,2],[10,3,4],[11,3,5],[12,3,6],[14,4,6],[18,5,8]]){
  const rackModel=driveStepped({...fixture,bays});
  assert.equal(rackModel.rows.find(row=>row.name==='Deprem çaprazı')?.qty??0,groups);
  const layers=rackModel.levels+Number(Boolean(rackModel.groundPallet?.positions.length));
  assert.equal(rackModel.rows.find(row=>row.name==='ARKA ÇAPRAZ PROFİL L=3000')?.qty??0,openBays*layers);
 }
 assert.equal(rows.find(row=>row.name==='Derinliğine profil').spec,model.depth+' derinlik');
 assert.equal(rows.find(row=>row.name==='Palet dayama traversi').qty,(model.levels+Number(Boolean(model.groundPallet?.positions.length)))*fixture.bays);
 const supportQty=rows.reduce((sum,row)=>sum+(row.name==='Ayak takımı'?2*row.qty:row.name==='Ayak Profili'?row.qty:0),0);
 assert.equal(rows.find(row=>row.name==='L PARÇASI').qty,supportQty);
 assert.equal(rows.find(row=>row.name==='Tek yönlü konsol').qty,supportQty*model.levels);
 assert(!rows.some(row=>row.name==='Travers'),'Drive-In has no pallet-level traverse rows');
 assert(!rows.some(row=>['Palet yastığı','Arka stoper','Giriş konsolu'].includes(row.name)),'Drive-In omits pallet pads, rear stops and entry consoles');
 assert.equal(rows.find(row=>row.name==='Üst bağlantı traversi').qty,parts.filter(part=>part.name==='b2bBeam').length);
}
const shared={...extra,depthSharedSupport:{side:'left',feet:[],braces:[],extra:true,intervals:[]}};
assert.equal(cadPlacements(shared,templates).filter(p=>p.name==='driveExtraPost').length,r.bays);
const terminalFace=posts[0].z+terminal.geometries[0].boundingBox.min.z;
const terminalTies=items=>items.filter(p=>p.name==='deepStraightTie'&&Math.abs(p.z+p.tieSpan/2-terminalFace)<1e-9);
assert.equal(terminalTies(p).length,0);
assert.equal(terminalTies(placements).filter(tie=>tie.y===.08).length,r.bays+1);
assert.equal(terminalTies(placements).length,(r.bays+1)*(r.floors.length+1));
assert.equal(terminalTies(cadPlacements(shared,templates)).length,(r.bays+1)*(r.floors.length+1));
const sharedTie={...shared,depthSharedSupport:{...shared.depthSharedSupport,braces:[1]}};
const consoleRows=driveStepped({...rack,hasExtra:true,depthSharedSupport:{feet:[0],braces:[],extra:true}}).rows;
const separateRows=driveStepped({...rack,hasExtra:true}).rows;
assert.equal(separateRows.find(row=>row.name==='Tek yönlü konsol').qty-consoleRows.find(row=>row.name==='Tek yönlü konsol').qty,3*r.levels);
assert.equal(separateRows.find(row=>row.name==='L PARÇASI').qty-consoleRows.find(row=>row.name==='L PARÇASI').qty,3);
assert.equal(terminalTies(cadPlacements(sharedTie,templates)).length,r.bays*(r.floors.length+1));
for(const [fixture,count] of [[{...rack,hasExtra:true},r.bays+1],[{...rack,hasExtra:true,depthSharedSupport:sharedTie.depthSharedSupport},r.bays]]){
 const ties=driveStepped(fixture).rows.filter(row=>row.name==='Düz arabağ'&&row.spec==='200 mm');
 assert.equal(ties.reduce((total,row)=>total+row.qty,0),count*(r.floors.length+1));
}
report.push({palW,rails:rails.length,consoles:consoles.length,railPalletContact:true,consoleRailContact:true});}
console.log(JSON.stringify({pass:true,report}));
