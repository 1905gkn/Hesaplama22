import * as THREE from 'three';
import {prepareCad} from '../client/layout-3d-cad.mjs';
import assert from 'node:assert/strict';
import {environmentSnapshot,environmentParts,rackVisualTop,gridOutsideWalls,updateEnvironmentHeight} from '../client/layout-3d-environment.mjs';
import {createPeople} from '../client/layout-3d-people.mjs';
import {createFloorMarks} from '../client/layout-3d-floor-marks.mjs';
import {layoutSnapshot} from '../client/layout-3d-data.mjs';
import {rackParts} from '../client/layout-3d-geometry.mjs';
import {fixtures} from './verify-layout-3d.mjs';
const state={scale:.1,closed:true,racks:fixtures,points:[{x:0,y:0},{x:1000,y:0},{x:1000,y:800},{x:0,y:800}],pathBreaks:[]},symbols=[{id:10,type:'door',x:400,y:-10,w:200,h:20,widthMm:2000,depthMm:200},{id:11,type:'column',x:700,y:600,w:50,h:50,widthMm:500,depthMm:500,angle:90}],before=JSON.stringify({state,symbols});
assert.equal(environmentSnapshot({...state,walllessWorkspaceV205:true},symbols).wallless,false,'Legacy workspace flag stays set after drawing walls; never hide those walls');assert.equal(environmentSnapshot({...state,points:[]},symbols).wallless,true);
const snap=environmentSnapshot(state,symbols),data={...layoutSnapshot(state),...snap},parts=environmentParts(data),walls=parts.filter(p=>p.kind==='wall');
assert.ok(walls.every(p=>p.h===1&&p.y===.5),'Walls must be exactly one metre high');assert.ok(Math.abs(walls.reduce((n,p)=>n+p.w,0)-34)<1e-6,'The 2m doorway must cut the 36m perimeter');assert.equal(parts.filter(p=>p.kind==='column').length,1);assert.equal(parts.filter(p=>p.kind==='door').length,3);assert.equal(parts.filter(p=>p.kind==='doorLeaf').length,1);
const front=walls.filter(p=>Math.abs(p.z+.06)<1e-6);assert.equal(front.length,2);assert.ok(front.every(p=>Math.abs(p.w-4)<1e-6));assert.ok(front.every(p=>Math.abs(p.z+p.d/2)<1e-6),'Wall inner face must stay on the measured plan edge');
assert.equal(environmentParts({...data,wallless:true}).filter(p=>p.kind==='wall').length,0,'Never turn workspace edges into physical walls');const broken=environmentParts({...data,...environmentSnapshot({...state,pathBreaks:[3]},symbols),breaks:[3]});assert.ok(Math.abs(broken.filter(p=>p.kind==='wall').reduce((n,p)=>n+p.w,0)-26)<1e-6);
assert.equal(snap.symbols[1].width,.5);assert.equal(snap.symbols[1].angle,-Math.PI/2);assert.equal(JSON.stringify({state,symbols}),before,'Environment preview must not modify project data');
const rack=layoutSnapshot({scale:.04,racks:[{...fixtures[3],typeName:'D',typeColor:'#db2777'}]}).racks[0];assert.equal(rack.name,'D');assert.equal(rack.typeColor,'#db2777');const pitch=(rack.width-rack.foot)/rack.bays,seats=[-.525,.525],rails=rackParts(rack,{cad:true,railSeats:seats,railScaleX:1}).filter(p=>p.kind==='rail');const center=-rack.width/2+rack.foot/2+pitch/2;
assert.ok(Math.abs(rails[0].x-(center+seats[0]))<1e-6,'Rail centered directly over left bracket bearing');assert.ok(Math.abs(rails[3].x-(center+seats[1]))<1e-6,'Rail centered directly over right bracket bearing');

assert.equal(rackVisualTop({...rack,system:'mr',height:3.7}),3.7,'MR labels must not float above invented pallet loads');assert.equal(rackVisualTop({...rack,height:4.9,frameHeights:[{left:6000,right:4900}]}),6);
console.log('PASS 3D environment: one-metre walls, real doorway openings, columns/doors in one set, outward wall thickness preserving clearances, breaks/wallless plans, exact type names/colors, immutable state and rails on bracket front faces.');

const brackets=new THREE.Group();for(const side of [-1,1]){const mesh=new THREE.Mesh(new THREE.BoxGeometry(135,50,250),new THREE.MeshStandardMaterial());mesh.name="BRAKET "+side;mesh.position.set(side*525,0,125);brackets.add(mesh)}const prepared=prepareCad(brackets,"mekikBeam");assert.ok(Math.abs(prepared.railSeats[0]+.525)<1e-6&&Math.abs(prepared.railSeats[1]-.525)<1e-6,"Rail front seats must come from CAD bracket faces");console.log("PASS rail seats extracted from CAD bracket faces.");

const cadState={...state,points:[],walllessWorkspaceV205:true,cadElements:[{type:"wall",closed:true,points:state.points},{type:"door",points:[{x:400,y:0},{x:600,y:0}]},{type:"column",closed:true,points:[{x:700,y:600},{x:750,y:600},{x:750,y:650},{x:700,y:650}]}]};assert.equal(environmentSnapshot(cadState,[]).symbols.filter(s=>s.type==="column").length,0,"Explicit empty live symbols must keep deleted CAD columns deleted");assert.equal(environmentSnapshot(cadState,[]).symbols.filter(s=>s.type==="door").length,1,"CAD-only doors remain visible like the 2D source layer");const cadEnv=environmentSnapshot(cadState);assert.equal(cadEnv.wallless,false);assert.equal(cadEnv.wallSegments.length,4);assert.equal(cadEnv.symbols.length,2);const cadParts=environmentParts({...layoutSnapshot(cadState),...cadEnv});assert.ok(cadParts.filter(p=>p.kind==="wall").length>=4);assert.ok(cadParts.filter(p=>p.kind==="wall").every(p=>p.h===1));assert.equal(environmentSnapshot({...cadState,points:state.points},[]).wallSegments.length,4,"Shared CAD and area edges must not double walls");console.log("PASS CAD-only walls: height 1m, imported columns/doors, no duplicate boundary segments.");

const driveRack=layoutSnapshot({scale:.04,racks:[fixtures[4]]}).racks[0];const driveRails=rackParts(driveRack,{cad:true}).filter(p=>p.kind==='rail');const drivePitch=(driveRack.width-driveRack.foot)/driveRack.bays,driveCenter=-driveRack.width/2+driveRack.foot/2+drivePitch/2;assert.ok(Math.abs(driveRails[0].x-driveCenter)<driveRack.palletWidth/2,'Drive rails must bear under the pallet, not outside its footprint');

const tallWalls=environmentParts({...data,wallHeight:3.5}).filter(p=>p.kind==='wall');assert.ok(tallWalls.length>0&&tallWalls.every(p=>p.h===3.5&&p.y===1.75));assert.ok(environmentParts({...data,wallHeight:0}).filter(p=>p.kind==='wall').every(p=>p.h===1));console.log('PASS adjustable wall height: default 1m, 3.5m input keeps plan footprint.');

assert.equal(snap.floorLoops.length,1);assert.equal(environmentSnapshot({...state,closed:false},[]).floorLoops.length,0);assert.equal(cadEnv.floorLoops.length,1);console.log('PASS white floors only inside closed wall outlines; open workspace stays unfilled.');

assert.deepEqual(gridOutsideWalls([-2,0,0,2,0,0],[[{x:-1,z:-1},{x:1,z:-1},{x:1,z:1},{x:-1,z:1}]]),[-2,0,0,-1,0,0,1,0,0,2,0,0]);console.log('PASS grid clipped geometrically outside walls; no faint interior grid or z-fighting.');

const boundary=[{x:0,y:0},{x:8000,y:0},{x:8000,y:4000},{x:0,y:4000}];
const partitioned=environmentSnapshot({scale:1,points:boundary,closed:true,cadElements:[
 {type:'wall',points:[{x:3000,y:0},{x:3000,y:4000}]},
 {type:'wall',points:[{x:3000,y:2000},{x:4100,y:2000}]},
]});
assert.equal(partitioned.floorLoops.length,2,'Both rooms with a shared partition have floors');
assert.deepEqual(gridOutsideWalls([-1,0,1,9,0,1],partitioned.floorLoops),[-1,0,1,0,0,1,8,0,1,9,0,1]);
assert.equal(environmentSnapshot({scale:1,points:boundary,closed:true,cadElements:[
 {type:'wall',closed:true,points:boundary.map(p=>({x:p.x+8000,y:p.y}))},
]}).floorLoops.length,2,'A wall shared by two closed outlines must preserve both floors');
console.log('PASS separate white floors across shared walls and open interior tails.');

const tallerDoor=environmentSnapshot({scale:1},[{id:'d',type:'door',x:0,y:0,w:1200,h:200,heightMm:2400}]);
assert.equal(tallerDoor.symbols[0].height,2.4);
const tallParts=environmentParts(tallerDoor);
assert(tallParts.some(p=>p.kind==='door'&&p.h===2.4));
assert(tallParts.some(p=>p.kind==='doorLeaf'&&Math.abs(p.h-2.3)<1e-9));

const marks=[
 {type:'mark-rect',x:50,y:200,w:200,h:100,angle:90,color:'#ff0000'},
 {type:'mark-arrow',x:100,y:200,w:200,h:0,ax:1,ay:0,bx:0,by:0},
 {type:'mark-arrow',x:200,y:100,w:0,h:200,ax:0,ay:1,bx:0,by:0},
 ...['mark-circle','forklift','person'].map((type,i)=>({type,x:400+i*100,y:300,w:80,h:80}))
];
const marked=JSON.parse(JSON.stringify(environmentSnapshot(state,[...symbols,...marks])));
assert.deepEqual(marked.symbols,JSON.parse(JSON.stringify(snap.symbols)));
assert.equal(marked.floorMarks.length,5);
assert.ok(!marked.floorMarks.some(m=>m.type==='forklift'));
const people=marked.floorMarks.filter(m=>m.type==='person');
assert.equal(createFloorMarks(people),null);
assert.equal(createPeople([]),null);
const pedestrian=createPeople([...marked.floorMarks,{...people[0],x:9,angle:Math.PI/2}]);
assert.equal(pedestrian.isInstancedMesh,true);
assert.equal(pedestrian.count,2);
assert.equal(pedestrian.boundingBox.min.y,0);
assert.ok(Math.abs(pedestrian.boundingBox.max.y-1.8)<1e-6);
const personMatrix=new THREE.Matrix4();
pedestrian.getMatrixAt(0,personMatrix);
assert.ok(Math.abs(personMatrix.elements[12]-6.4)<1e-5);
assert.ok(Math.abs(personMatrix.elements[14]-3.4)<1e-5);
pedestrian.getMatrixAt(1,personMatrix);
assert.ok(new THREE.Vector3(0,0,1).transformDirection(personMatrix).x>.999);
assert.ok(pedestrian.geometry.attributes.normal.array.every(Number.isFinite));
assert.equal(createFloorMarks([]),null);
const painted=createFloorMarks(marked.floorMarks);
assert.equal(painted.geometry.boundingBox.min.y,0);
assert.equal(painted.geometry.boundingBox.max.y,0);
assert.ok(painted.geometry.attributes.position.array.every(Number.isFinite));
const rotated=createFloorMarks(marked.floorMarks.slice(0,1));
assert.deepEqual(rotated.geometry.attributes.color.array.slice(0,3),new Float32Array([1,0,0]));
assert.ok(rotated.geometry.boundingBox.getCenter(new THREE.Vector3()).distanceTo(new THREE.Vector3(1.5,0,2.5))<1e-5);
assert.ok(rotated.geometry.boundingBox.getSize(new THREE.Vector3()).distanceTo(new THREE.Vector3(1.02,0,2.02))<1e-5);
const group=new THREE.Group(),dummy=new THREE.Object3D();
group.add(painted);
const initial=environmentParts({...marked,wallHeight:3.5});
for(const kind of ['column','wall','door','doorLeaf']){
 const list=initial.filter(p=>p.kind===kind);
 const mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial(),list.length);
 mesh.userData={environmentKind:kind,environmentParts:list};
 if(kind==='column'||kind==='wall')assert.ok(list.length&&list.every(p=>p.h===3.5&&p.y===1.75));
 group.add(mesh);
}
group.add(pedestrian);
for(const h of [6,.1,1]){
 updateEnvironmentHeight(group,dummy,h);
 assert.ok(Math.abs(pedestrian.boundingBox.max.y-1.8)<1e-6);
 for(const mesh of group.children.slice(1,3)){
  assert.ok(Math.abs(mesh.boundingBox.min.y)<1e-6&&Math.abs(mesh.boundingBox.max.y-h)<1e-6);
  assert.ok(mesh.userData.environmentParts.every(p=>p.h===h&&p.y===h/2));
 }
 assert.deepEqual(initial.filter(p=>p.kind.startsWith('door')),environmentParts(marked).filter(p=>p.kind.startsWith('door')));
}
console.log('PASS wall and column heights, unchanged doors, flat plan marks and arrows');
