import {createLazyUprightBatch} from './lazy-upright-batch.mjs';
import {applyUprightHoleShader,shaderUprightTemplate,uprightShaderSources} from './upright-hole-shader.mjs';
import {mekikBraceSeats} from './mekik-entry-facing.mjs';
import {straightTieTemplate} from './deep-straight-tie.mjs';

import {addPalletWeights599,disposePalletWeights599} from './pallet-weight-labels-v599.mjs';
import {innerPostTemplate605} from './inner-post-v605.mjs';
import {uprightTemplate597} from './upright-pitch-v597.mjs';
import {connectorTemplate597,driveConsoleTemplate597} from './hook-hole-joint-v597.mjs';
import {dimensionNumber,dimensionUnitNotice} from './dimension-units.mjs';
import {isGalvanizedColor593,fixedGalvanizedMaterial593} from './galvanized-material-v593.mjs';
import {normalizeCollectionOnlyLayout} from './collection-only-layout-v587.mjs';
import {createPreparedSceneSession,layoutRevision,sceneBufferBytes} from './layout-3d-session.mjs';
import {DRIVE_RENDER_VERSION} from './drive-render-version.mjs';
import {createStaticSceneTransforms} from './static-scene-transforms.mjs';
import {createFacingBatch} from './cad-facing-batches.mjs';
import {createPreparationBudget,populateInstances} from './layout-3d-budget.mjs';
import {mergeAreaLayouts} from './layout-areas.mjs';
import {palletTimberGeometry,rackGeometryKey} from './layout-3d-pallets.mjs';
import {upgradeMekikStepped} from './mekik-stepped.mjs';
import {prepareForklifts} from './layout-3d-forklifts.mjs';
import {loadPreparedAccessories} from './layout-3d-prepared-cache.mjs';
import {spatializeInstancesAsync,yieldPreparation} from './layout-3d-preparation.mjs';
import {loadBackMeshCad,backMeshBatches} from './layout-3d-back-mesh.mjs';
import {loadProtectionCad,protectionBatches} from './layout-3d-protections.mjs';
import {prepareCadRenderParts,nativeRenderBatches} from './layout-3d-batching.mjs';
import {createStatic3DLabels} from './static-3d-labels.mjs';
import {customerRackDistance,customerWallDistance,customerWallParts,savedCustomerMeasures,frameMeasurementBasis,palletMeasurementBasis} from './customer-distance.mjs';
import {adaptiveRenderQuality} from './adaptive-render-quality.mjs';
import {createRenderGpuTimer} from './render-gpu-timer.mjs';
import {disposeLayoutAccessories} from './layout-3d-accessories.mjs';
import {planRackLabel} from './layout-3d-labels.mjs';
import * as THREE from 'three';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import {layoutSnapshot} from './layout-3d-data.mjs';
import {customerOverviewParts} from './customer-prepared-overview.mjs';
import {rackParts} from './layout-3d-geometry.mjs';
import {loadLayoutCad,cadPlacements,driveVisualLevel609,deepBeamScale} from './layout-3d-cad.mjs';
import {createPeople} from './layout-3d-people.mjs';
import {createFloorMarks} from './layout-3d-floor-marks.mjs';
import {environmentSnapshot,environmentParts,updateEnvironmentHeight,rackVisualTop,gridOutsideWalls} from './layout-3d-environment.mjs';
import {readRackClearances,visiblePlanClearances,layoutClearances} from './layout-3d-clearances.mjs';

let active=null,editorSession=null,openToken=0,measureFontSize=11;try{measureFontSize=Math.max(8,Math.min(32,Number(localStorage.getItem('rafex3DMeasureFontSize'))||11))}catch{}
async function loadViewerCad(data){const [cad,guards,backMesh]=await Promise.all([loadLayoutCad(data.racks),loadProtectionCad(data.symbols),loadBackMeshCad(data.racks)]);return {...cad,protections:guards,backMesh};}
async function makeViewer(host,data,templates,accessoryGeometries=new Map(),options={}){
 data={...data,racks:data.racks.map(r=>upgradeMekikStepped(normalizeCollectionOnlyLayout(r)))};
 const facingBatches=[],cameraFrustum=new THREE.Frustum(),viewProjection=new THREE.Matrix4();let staticTransforms=null;
 host.dataset.cadRenderVersion=DRIVE_RENDER_VERSION;
 const preparationStarted=performance.now(),budget=createPreparationBudget(),geometryKeys=new WeakMap();let preparedParts=0;
 const geometryKeyFor=r=>{if(!geometryKeys.has(r))geometryKeys.set(r,rackGeometryKey(r));return geometryKeys.get(r);};
 let paused=options.startPaused===true,disposed=false,renderFrames=0,statsDirty=true,forkliftFleet=null,forkliftWanted=false,forkliftPreparing=null,forkliftTimer=0,forkliftLast=0;
 const stopForkliftClock=()=>{clearTimeout(forkliftTimer);forkliftTimer=0;forkliftLast=0;};
 const scene=new THREE.Scene();scene.background=new THREE.Color('#f0f5f3');
 const camera=new THREE.PerspectiveCamera(45,1,.05,10000),ownsRenderer=!options.renderer,renderer=options.renderer||new THREE.WebGLRenderer({antialias:true});if(ownsRenderer)renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.domElement.setAttribute('aria-label','Serbest yerleşimin üç boyutlu önizlemesi');host.append(renderer.domElement);
 const controls=new OrbitControls(camera,renderer.domElement);controls.enabled=!paused;controls.maxPolarAngle=Math.PI/2-.01;controls.screenSpacePanning=true;
 function Surface(params){if(isGalvanizedColor593(params.color))return fixedGalvanizedMaterial593(params);if(!options.customerPerformance)return new THREE.MeshStandardMaterial(params);const {roughness,metalness,...simple}=params;return new THREE.MeshLambertMaterial(simple);}
 const weightBoxes599=[],geometries=[],materials=[],parts={},geometry=new THREE.BoxGeometry(1,1,1);geometries.push(geometry);
 const colors={ral5010:'#005078',ral5015:'#287ab5',pgv:'#aeb8bd',galvanized:'#aeb8bd',ral1007:'#e5bd00',ral1023:'#f2c500',ral2004:'#e25318',timber:'#a67b45',load:'#d6b47b',product:'#75838a',shelf:'#b8c3c5',rail:'#bbc3c6'};
 const dummy=new THREE.Object3D(),parent=new THREE.Object3D(),palletMeshes=[],timberGroups=new Map(),partCache=new Map(),placementCache=new Map();let lastYield=performance.now();
 const localParts=r=>{const prepared=options.customerOverview?.get(String(r.id));if(prepared)return prepared;const key=geometryKeyFor(r);if(!partCache.has(key))partCache.set(key,options.customerFastOverview?customerOverviewParts(r):rackParts(r,{cad:true,driveExtraCad:!!templates.driveExtraPost,driveRail:!!templates.driveRail,driveVisualLevel:y=>driveVisualLevel609(y,templates),driveConsole:!!templates.driveConsole,palletInstances:true,mekikPost:templates.mekikPost,braceSeats:mekikBraceSeats(templates.mekikPost),railSeats:templates.mekikBeam?.railSeats,railBearings:templates.mekikBeam?.railBearings,nativeAccessories:accessoryGeometries.has(String(r.id)),railScaleX:r.system==='mekik2'?deepBeamScale(r,templates.mekikPost,templates.mekikBeam):null}));return partCache.get(key)};
 for(const r of data.racks){if(['mr','konsol'].includes(r.system)&&accessoryGeometries.has(String(r.id)))continue;parent.position.set(r.x,0,r.z);parent.rotation.set(0,r.angle,0);parent.updateMatrix();for(const p of localParts(r)){
  if((++preparedParts&255)===0){const pending=budget.checkpoint();if(pending)await pending;}
  if(p.kind==='palletTimber'){const key=p.w+'|'+p.d;if(!timberGroups.has(key))timberGroups.set(key,{w:p.w,d:p.d,matrices:[]});dummy.position.set(p.x,p.y,p.z);dummy.rotation.set(0,0,0);dummy.scale.set(1,1,1);dummy.updateMatrix();timberGroups.get(key).matrices.push(new THREE.Matrix4().multiplyMatrices(parent.matrix,dummy.matrix));continue;}
  if(p.kind==='load'&&['mekik2','drive'].includes(r.system)&&p.palletWeight!=null)weightBoxes599.push({center:[p.x,p.y,p.z],size:[p.w,p.h,p.d],weight:p.palletWeight,matrix:parent.matrix.clone()});
  const loads=['timber','load','product'].includes(p.kind),color=['brace','tie'].includes(p.kind)?'galvanized':p.kind==='foot'?r.footColor:p.kind==='beam'?r.beamColor:p.kind,key=(loads?'load:':'structure:')+color;
  dummy.position.set(p.x,p.y,p.z);dummy.rotation.set(p.rx,0,p.rz);dummy.scale.set(p.w,p.h,p.d);dummy.updateMatrix();(parts[key]||=[]).push(new THREE.Matrix4().multiplyMatrices(parent.matrix,dummy.matrix));
 }if(performance.now()-lastYield>12){await yieldPreparation();lastYield=performance.now();}}
 for(const [key,list] of Object.entries(parts)){const color=key.split(':')[1],mat=new Surface({color:colors[color]||'#176090',roughness:.5,metalness:.25});materials.push(mat);
  const mesh=new THREE.InstancedMesh(geometry,mat,list.length);await populateInstances(mesh,list,budget);scene.add(mesh);if(key.startsWith('load:'))palletMeshes.push(mesh);
 }
 for(const p of timberGroups.values()){const g=palletTimberGeometry(p.w,p.d),mat=new Surface({color:colors.timber,roughness:.5,metalness:.25});geometries.push(g);materials.push(mat);const group=new THREE.Group();scene.add(group);palletMeshes.push(group);const facing=await createFacingBatch(group,g,mat,p.matrices,budget,{screenLod:true});if(facing)facingBatches.push(facing);else{const mesh=new THREE.InstancedMesh(g,mat,p.matrices.length);await populateInstances(mesh,p.matrices,budget);group.add(mesh);}}
 const weights599=addPalletWeights599(scene,weightBoxes599,{up:'y',unit:.001,endOnly:true});palletMeshes.push(weights599);
 partCache.clear();const cadGroups=new Map();
 for(const r of options.customerFastOverview?[]:data.racks){if(['mr','konsol'].includes(r.system)&&accessoryGeometries.has(String(r.id)))continue;parent.position.set(r.x,0,r.z);parent.rotation.set(0,r.angle,0);parent.updateMatrix();const geometryKey=geometryKeyFor(r);if(!placementCache.has(geometryKey))placementCache.set(geometryKey,cadPlacements(r,templates));for(const p of placementCache.get(geometryKey)){
  if((++preparedParts&255)===0){const pending=budget.checkpoint();if(pending)await pending;}
  const deepPost=['mekikPost','drivePost','driveExtraPost'].includes(p.name);
  let template=innerPostTemplate605(templates[p.name],p.innerPosts605,options.qualityPreference ? .001 : 0);
  if(options.qualityPreference&&(deepPost||p.name==='b2bFrame'))template=shaderUprightTemplate(template);
  const needsPitch=deepPost&&template.geometries.some(g=>g.userData.uprightCandidate594&&!g.userData.innerPost605);
  const key=[p.innerPosts605||'outer',p.name,p.color,needsPitch?p.sy:'',p.connectorDy||0,p.consoleSpan||0,p.profileHeight598||0,p.tieSpan?.toFixed(6)||0].join(':');
  if(!cadGroups.has(key)){

   if(needsPitch)template=uprightTemplate597(template,p.sy);

   else if(p.name==='deepStraightTie')template=straightTieTemplate(template,p.tieSpan);
   else if(p.name==='driveConsole')template=driveConsoleTemplate597(template,p.consoleSpan);
   else if(p.name==='mekikBeam')template=connectorTemplate597(template,0,p.profileHeight598);
   cadGroups.set(key,{template,connectorOffset:p.name==='mekikBeam'?p.connectorDy||0:0,color:p.color,matrices:[]});
  }
  dummy.position.set(p.x,p.y,p.z);dummy.rotation.set(0,p.ry||0,0);dummy.scale.set(p.sx,p.sy,p.sz);dummy.updateMatrix();cadGroups.get(key).matrices.push(new THREE.Matrix4().multiplyMatrices(parent.matrix,dummy.matrix));
 }if(performance.now()-lastYield>12){await yieldPreparation();lastYield=performance.now();}}
 placementCache.clear();
 const prepared605=new Map();
 for(const {template,color,matrices,connectorOffset=0} of cadGroups.values()){
  for(const {geometry,finish,connector} of await prepareCadRenderParts(template,budget)){
   const tint=finish==='galvanized'?colors.galvanized:(colors[color]||'#005078');
   const key=geometry.uuid+':'+finish+':'+tint;
   if(!prepared605.has(key))prepared605.set(key,{geometry,tint,finish,protectedLod:['mekikPost','drivePost','mekikBeam','driveConsole'].includes(template.cadKind),matrices:[]});
   const batch=prepared605.get(key);
   const offset=connector&&connectorOffset?new THREE.Matrix4().makeTranslation(0,connectorOffset,0):null;
   for(const matrix of matrices)batch.matrices.push(offset?matrix.clone().multiply(offset):matrix);
  }
  const pending=budget.checkpoint();if(pending)await pending;
 }
 const shaderUprights=[...prepared605.values()].reduce((sum,batch)=>sum+(batch.geometry.userData.postHoleShader?batch.matrices.length:0),0);renderer.domElement.dataset.shaderUprights=String(shaderUprights);
 for(const {geometry,tint,finish,matrices,protectedLod} of prepared605.values()){const surface=new Surface({color:tint,roughness:.42,metalness:finish==='galvanized'?.6:.4});materials.push(surface);const pattern=geometry.userData.postHoleShader,source=pattern&&uprightShaderSources.get(pattern);
 if(source){const material=applyUprightHoleShader(surface.clone(),pattern);materials.push(material);facingBatches.push(createLazyUprightBatch(scene,{geometry,material,exactMaterial:surface,matrices,source,deep:true,requestRender:()=>{statsDirty=true;render()}}));continue;}
 const facing=await createFacingBatch(scene,geometry,surface,matrices,budget,{screenLod:true,protectedLod,uprightPart:!!geometry.userData.uprightCandidate594});if(facing){facingBatches.push(facing);continue;}const mesh=new THREE.InstancedMesh(geometry,surface,matrices.length);await populateInstances(mesh,matrices,budget);scene.add(mesh);await yieldPreparation();}
 for(const ring of data.floorLoops||[]){const shape=new THREE.Shape(ring.map(p=>new THREE.Vector2(p.x,-p.z))),floorGeometry=new THREE.ShapeGeometry(shape),floorMaterial=new THREE.MeshBasicMaterial({color:0xffffff,side:THREE.DoubleSide});geometries.push(floorGeometry);materials.push(floorMaterial);const floor=new THREE.Mesh(floorGeometry,floorMaterial);floor.rotation.x=-Math.PI/2;floor.position.y=-.01;scene.add(floor);}
 const nativeBatches=nativeRenderBatches(data.racks,accessoryGeometries);
 for(const p of nativeBatches.batches){const mat=p.palletStop?new THREE.MeshLambertMaterial({color:p.color,emissive:p.color,emissiveIntensity:.22,side:THREE.DoubleSide}):new Surface({color:p.color,roughness:p.roughness,metalness:p.metalness});materials.push(mat);if(!geometries.includes(p.geometry))geometries.push(p.geometry);if(!p.load){const facing=await createFacingBatch(scene,p.geometry,mat,p.matrices,budget,{screenLod:true});if(facing){facingBatches.push(facing);continue;}}const mesh=new THREE.InstancedMesh(p.geometry,mat,p.matrices.length);await populateInstances(mesh,p.matrices,budget);mesh.name=p.name;scene.add(mesh);if(p.load)palletMeshes.push(mesh);}
 for(const p of [...protectionBatches(data.symbols,templates.protections),...backMeshBatches(data.racks,templates.backMesh)]){const mat=new Surface({color:p.color,roughness:.65,metalness:.2});materials.push(mat);const facing=await createFacingBatch(scene,p.geometry,mat,p.matrices,budget,{screenLod:true});if(facing){facingBatches.push(facing);continue;}const mesh=new THREE.InstancedMesh(p.geometry,mat,p.matrices.length);await populateInstances(mesh,p.matrices,budget);scene.add(mesh);}
 const surroundings=new THREE.Group();scene.add(surroundings);const surroundingParts=environmentParts(data),environmentColors={wall:'#cbd4ce',column:'#808e86',door:'#516b60',doorLeaf:'#78b9a0'};
 for(const kind of Object.keys(environmentColors)){const list=surroundingParts.filter(p=>p.kind===kind);if(!list.length)continue;const material=new Surface({color:environmentColors[kind],roughness:.85,transparent:kind==='doorLeaf',opacity:kind==='doorLeaf'?.5:1});materials.push(material);const mesh=new THREE.InstancedMesh(geometry,material,list.length);list.forEach((p,i)=>{dummy.position.set(p.x,p.y,p.z);dummy.rotation.set(0,p.ry,0);dummy.scale.set(p.w,p.h,p.d);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix)});mesh.userData.environmentKind=kind;mesh.userData.environmentParts=list;surroundings.add(mesh);}
 const typeHost=document.createElement('div');typeHost.className='rafex-layout3d-types-accessible';typeHost.style.cssText='position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);pointer-events:none';typeHost.textContent=data.racks.map(r=>r.name+(r.detailLabel?' · '+r.detailLabel:'')).join(', ');host.append(typeHost);
 const nameLayer=createStatic3DLabels(data.racks.map(r=>({text:r.name,detail:r.detailLabel||'',color:CSS.supports('color',r.typeColor)?r.typeColor:'#247fba',fontSize:13,position:[r.x,rackVisualTop(r)+.5,r.z]})),{maxTextureSize:renderer.capabilities.maxTextureSize,anchorY:.5});scene.add(nameLayer.group);renderer.domElement.dataset.nameLabels=String(data.racks.length);renderer.domElement.dataset.nameAtlases=String(nameLayer.atlasPages);
 const bounds=new THREE.Box3();for(const r of data.racks){const radius=Math.hypot(r.width,r.depth)/2;bounds.expandByPoint(new THREE.Vector3(r.x-radius,0,r.z-radius));bounds.expandByPoint(new THREE.Vector3(r.x+radius,rackVisualTop(r)+.6,r.z+radius));}for(const p of surroundingParts){const ex=(Math.abs(p.w*Math.cos(p.ry))+Math.abs(p.d*Math.sin(p.ry)))/2,ez=(Math.abs(p.w*Math.sin(p.ry))+Math.abs(p.d*Math.cos(p.ry)))/2;bounds.expandByPoint(new THREE.Vector3(p.x-ex,0,p.z-ez));bounds.expandByPoint(new THREE.Vector3(p.x+ex,p.h,p.z+ez));}for(const p of data.points)bounds.expandByPoint(new THREE.Vector3(p.x,0,p.z));
 for(const p of data.symbols||[]){const t=templates.protections?.[p.type];if(!t)continue;const radius=Math.hypot(p.type==='barrier'?p.width:t.width,p.type==='barrier'?p.depth:t.depth)/2;bounds.expandByPoint(new THREE.Vector3(p.x-radius,0,p.z-radius));bounds.expandByPoint(new THREE.Vector3(p.x+radius,t.height,p.z+radius));}
 const people=createPeople(data.floorMarks);
 if(people){
  surroundings.add(people);
  geometries.push(people.geometry);
  materials.push(people.material);
  bounds.union(people.boundingBox);
 }
 const floorMarks=createFloorMarks(data.floorMarks);
 if(floorMarks){
  surroundings.add(floorMarks);
  geometries.push(floorMarks.geometry);
  materials.push(floorMarks.material);
  bounds.union(floorMarks.geometry.boundingBox);
 }
 const center=bounds.getCenter(new THREE.Vector3()),size=bounds.getSize(new THREE.Vector3()),span=Math.max(size.x,size.z,size.y,5);

 const grid=new THREE.GridHelper(Math.ceil(span*1.4),Math.min(200,Math.ceil(span*1.4)),0x9aafa7,0xd6e0db);const clipped=gridOutsideWalls(grid.geometry.attributes.position.array,(data.floorLoops||[]).map(r=>r.map(p=>({x:p.x-center.x,z:p.z-center.z}))));grid.geometry.setAttribute('position',new THREE.Float32BufferAttribute(clipped,3));grid.geometry.setAttribute('color',new THREE.Float32BufferAttribute(clipped.map(()=>.78),3));grid.geometry.computeBoundingSphere();grid.position.set(center.x,-.02,center.z);scene.add(grid);geometries.push(grid.geometry);materials.push(...(Array.isArray(grid.material)?grid.material:[grid.material]));
 const vertices=[];for(let i=0;i<data.points.length;i++){const next=(i+1)%data.points.length;if((next===0&&!data.closed)||data.breaks.includes(i))continue;const a=data.points[i],b=data.points[next];vertices.push(a.x,.025,a.z,b.x,.025,b.z);}
 const outline=new THREE.BufferGeometry();outline.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geometries.push(outline);const lineMat=new THREE.LineBasicMaterial({color:0x19533e});materials.push(lineMat);surroundings.add(new THREE.LineSegments(outline,lineMat));
 scene.add(new THREE.HemisphereLight(0xffffff,0x8a9c93,2.5));const sun=new THREE.DirectionalLight(0xffffff,2);sun.position.set(center.x+30,50,center.z+20);scene.add(sun);
 const dimensionGroup=new THREE.Group();scene.add(dimensionGroup);const labelHost=document.createElement('div');labelHost.className='rafex-layout3d-labels';host.append(labelHost);labelHost.style.cssText='position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);pointer-events:none';let requestedMeasure=null,measureMode=false,firstMeasureId=null;let measurementLayer=null,measurementSize=measureFontSize,measurementSignature='',dimensionGeometry=null,selectedId=data.selectedId??data.racks[0]?.id,dimensionsVisible=true,wallsVisible=false;
 const dimensionMaterial=new THREE.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.65,depthTest:false,depthWrite:false});materials.push(dimensionMaterial);
 const savedMeasuresByBasis=new Map();
 function dimensions(visible=dimensionsVisible,id=selectedId){dimensionsVisible=visible;selectedId=id;
  const basis=measureBasis();
  let saved=[];
  if(options.savedMeasuresOnly&&dimensionsVisible){
   if(!savedMeasuresByBasis.has(basis))savedMeasuresByBasis.set(basis,savedCustomerMeasures(data,basis));
   saved=savedMeasuresByBasis.get(basis);
   if(requestedMeasure?.kind==='pair'){
    const ids=requestedMeasure.rackIds.map(String).sort();
    saved=saved.filter(d=>d.kind!=='pair'||d.rackIds?.length!==2||d.rackIds.map(String).sort().some((key,i)=>key!==ids[i]));
   }
  }
  const list=options.savedMeasuresOnly?[...saved,...(requestedMeasure?[requestedMeasure]:[])]:layoutClearances(data,id).filter(d=>d.key.startsWith('wall:')?wallsVisible:dimensionsVisible),signature=JSON.stringify([measurementSize,list]);
  if(signature===measurementSignature){render();return;}measurementSignature=signature;dimensionGroup.clear();measurementLayer?.dispose();dimensionGeometry?.dispose();
  const positions=[],colors=[];for(const d of list){if(d.labelOnly)continue;const color=new THREE.Color(d.key.startsWith('wall:')?'#b56a19':'#39735c');positions.push(...d.a,...d.b);colors.push(color.r,color.g,color.b,color.r,color.g,color.b);}
  dimensionGeometry=new THREE.BufferGeometry();dimensionGeometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));dimensionGeometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));const lines=new THREE.LineSegments(dimensionGeometry,dimensionMaterial);lines.renderOrder=100;dimensionGroup.add(lines);
  measurementLayer=createStatic3DLabels(list.map(d=>({text:dimensionNumber(d.label.replace(/^.* · /,'')),color:d.key.startsWith('wall:')?'#8e5214':'#204c42',background:'#ffffff',border:d.key.startsWith('wall:')?'#b56a19':'#739c87',fontSize:measurementSize,position:Array.isArray(d.at)?d.at:d.a.map((v,i)=>(v+d.b[i])/2)})),{maxTextureSize:renderer.capabilities.maxTextureSize});dimensionGroup.add(measurementLayer.group);staticTransforms?.refresh(dimensionGroup);measurementLayer.resize(viewWidth,viewHeight);labelHost.textContent=list.map(d=>dimensionNumber(d.label)).join(', ');render();
 }
 let viewWidth=host.clientWidth||1,viewHeight=host.clientHeight||1,pendingFrame=0,statsAt580=-Infinity;
 function movement580(){mobileQuality.move();render();}
 const draw=(rafTime)=>{const frameStarted566=performance.now();pendingFrame=0;if(paused||disposed)return;if(document.hidden)return;mobileQuality.frame(rafTime);clearTimeout(forkliftTimer);forkliftTimer=0;const now=performance.now();if(forkliftWanted&&forkliftFleet){forkliftFleet.tick(forkliftLast?(now-forkliftLast)/1000:0);staticTransforms?.refresh(forkliftFleet.group);forkliftLast=now;}renderFrames++;if(renderFrames===1)renderer.domElement.dataset.firstFrameMs=String(Math.round(performance.now()-(options.openingStarted??preparationStarted)));camera.updateMatrixWorld();cameraFrustum.setFromProjectionMatrix(viewProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));for(const batch of facingBatches)batch.update(camera.position,cameraFrustum,{camera,viewportHeight:viewHeight,maxPixelError:mobileQuality.pixelError(),exactProtected:!options.qualityPreference,hd:options.qualityPreference?.mode==="hd",moving:mobileQuality.isMoving(),pixelRatio:renderer.getPixelRatio()});gpuTimer.begin(mobileQuality.isMoving());try{renderer.render(scene,camera);}finally{gpuTimer.end();}renderer.domElement.dataset.drawTriangles=String(renderer.info.render.triangles);renderer.domElement.dataset.drawCalls=String(renderer.info.render.calls);renderer.domElement.dataset.renderFrames=String(renderFrames);const frameCpuMs=performance.now()-frameStarted566,gpuCost=gpuTimer.stats();renderer.domElement.dataset.frameCpuMs=frameCpuMs.toFixed(2);mobileQuality.cost(frameCpuMs,gpuCost.gpuMs,gpuCost.gpuSamples);mobileQuality.observeTriangles(renderer.info.render.triangles);if(statsDirty||now-statsAt580>=250){statsAt580=now;statsDirty=false;const qualityStats=mobileQuality.stats(),gpuStats=gpuTimer.stats();Object.assign(renderer.domElement.dataset,{frameP50Ms:qualityStats.frameP50Ms?.toFixed(2)||'',frameP95Ms:qualityStats.frameP95Ms?.toFixed(2)||'',frameSamples:String(qualityStats.frameSamples),gpuMs:gpuStats.gpuMs?.toFixed(2)||'',gpuTimingSupported:String(gpuStats.gpuTimingSupported)});const cadStats580=facingBatches.map(b=>b.stats());renderer.domElement.dataset.cadTrianglesFull=String(cadStats580.reduce((n,b)=>n+b.fullTriangles,0));renderer.domElement.dataset.cadTrianglesDrawn=String(cadStats580.reduce((n,b)=>n+b.triangles,0));renderer.domElement.dataset.cadBoxProxyInstances=String(cadStats580.reduce((n,b)=>n+b.boxProxyInstances,0));renderer.domElement.dataset.uprightExactGeometries=String(cadStats580.reduce((n,b)=>n+(b.exactGeometries||0),0));renderer.domElement.dataset.uprightBoxProxyInstances=String(facingBatches.reduce((n,b,i)=>n+(b.uprightPart?cadStats580[i].boxProxyInstances:0),0));renderer.domElement.dataset.staticTransformRefreshes=String(staticTransforms?.stats().refreshes||0);}if(forkliftWanted&&forkliftFleet)render();};
 const render=()=>{if(paused||disposed||pendingFrame)return;pendingFrame=requestAnimationFrame(draw);};
 async function forklifts(value){forkliftWanted=Boolean(value);stopForkliftClock();if(!forkliftWanted){if(forkliftFleet)forkliftFleet.group.visible=false;render();return 0;}if(!forkliftFleet){if(!forkliftPreparing)forkliftPreparing=prepareForklifts(scene,data,surroundingParts,()=>disposed||!forkliftWanted).then(fleet=>{if(disposed){fleet?.dispose();return;}forkliftFleet=fleet;}).finally(()=>{forkliftPreparing=null;});await forkliftPreparing;}if(disposed)return 0;if(forkliftFleet)forkliftFleet.group.visible=forkliftWanted;else forkliftWanted=false;render();return forkliftFleet?.count||0;}
 const forkliftVisibility=()=>{if(document.hidden)stopForkliftClock();else if(forkliftWanted&&!paused)render();};document.addEventListener('visibilitychange',forkliftVisibility);
 let selectedForklift=-1;const forkliftHint=document.createElement('div');forkliftHint.setAttribute('role','status');forkliftHint.style.cssText='position:absolute;left:12px;bottom:12px;max-width:55%;z-index:5;background:#ffffffeb;color:#173f31;padding:8px;border-radius:6px;font-size:13px';forkliftHint.hidden=true;host.append(forkliftHint);
 function selectForklift(index){selectedForklift=index;forkliftFleet?.select(index);renderer.domElement.style.cursor=index>=0?'crosshair':'';forkliftHint.hidden=index<0;if(index>=0)forkliftHint.textContent='Forklift '+(index+1)+' seçildi. Gideceği boş zemini tıklayın.';render();}
 const forkliftEscape=event=>{if(!paused&&event.key==='Escape')selectForklift(-1);};document.addEventListener('keydown',forkliftEscape);
 let forkliftButton=null,forkliftFocusButton=null,forkliftFocusIndex=0;
 function focusForklift(){const agents=forkliftFleet?.agents;if(!agents?.length)return;const index=forkliftFocusIndex++%agents.length;selectForklift(index);const a=agents[index],target=new THREE.Vector3(a.x,1,a.z),offset=new THREE.Vector3(-4.5,2,.65).applyAxisAngle(new THREE.Vector3(0,1,0),a.angle);controls.target.copy(target);camera.position.copy(target).add(offset);controls.update();render();}
 if(options.forkliftsControl){forkliftButton=document.createElement('button');forkliftButton.type='button';forkliftButton.textContent='Forklift dolaşımını başlat';forkliftButton.setAttribute('aria-pressed','false');forkliftButton.style.cssText='position:absolute;right:12px;bottom:12px;z-index:5;padding:10px 14px;border:1px solid #809b8d;border-radius:8px;background:#fff;color:#173f31;font-weight:700;cursor:pointer';host.append(forkliftButton);forkliftFocusButton=document.createElement('button');forkliftFocusButton.type='button';forkliftFocusButton.textContent='Forklifti göster';forkliftFocusButton.title='Forkliftler arasında geçiş yap';forkliftFocusButton.style.cssText=forkliftButton.style.cssText+';bottom:56px';forkliftFocusButton.hidden=true;forkliftFocusButton.onclick=focusForklift;host.append(forkliftFocusButton);forkliftButton.onclick=async()=>{const on=!forkliftWanted;forkliftButton.disabled=true;forkliftButton.textContent=on?'Koridorlar hazırlanıyor…':'Durduruluyor…';try{const count=await forklifts(on);if(disposed)return;forkliftButton.textContent=on&&count?'Forkliftler: '+count+' · Durdur':on?'Uygun genişlikte koridor bulunamadı':'Forklift dolaşımını başlat';forkliftButton.setAttribute('aria-pressed',String(forkliftWanted));forkliftFocusButton.hidden=!(on&&count);if(!on)selectForklift(-1);else{forkliftHint.hidden=!count;forkliftHint.textContent='Forklifte tıkla, ardından hedef zemini işaretle.';}forkliftButton.title=on&&!count?'Forkliftin güvenle dolaşabileceği boşluk bulunamadı.':'';}catch(error){forkliftWanted=false;stopForkliftClock();forkliftFocusButton.hidden=true;forkliftButton.textContent='Forklift dolaşımı hazırlanamadı';forkliftButton.title=error.message;}finally{if(!disposed)forkliftButton.disabled=false;}};}
 const resize=()=>{if(paused||disposed)return;const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;viewWidth=w;viewHeight=h;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);nameLayer.resize(w,h);measurementLayer?.resize(w,h);render();};
 function fit(top=false){controls.target.copy(center);const distance=span/Math.tan(camera.fov*Math.PI/360)*.55/Math.min(1,camera.aspect);camera.position.copy(center).add(top?new THREE.Vector3(.001,distance,0):new THREE.Vector3(distance*.6,distance*.65,distance*.7));camera.far=Math.max(1000,distance*20);camera.updateProjectionMatrix();controls.update();render();}
 const pickMaterial=new THREE.MeshBasicMaterial({visible:false});materials.push(pickMaterial);const pickTargets=[],selectionGroup=new THREE.Group();scene.add(selectionGroup);
 const selectionMaterial=new THREE.LineBasicMaterial({color:0xf59e0b,depthTest:false}),selectionEdges=new THREE.EdgesGeometry(geometry);materials.push(selectionMaterial);geometries.push(selectionEdges);

 let measureFrame=options.measureFrame??(data.gapBasis===frameMeasurementBasis),measuredPair=null;
 const measureBasis=()=>measureFrame?frameMeasurementBasis:palletMeasurementBasis;
 function markMeasureSelection(ids){selectionGroup.clear();for(const id of ids){
  const wall=id&&typeof id==='object'?customerWallParts(data)[id.wallIndex]:null;
  const r=wall?{x:wall.x,z:wall.z,height:wall.h,width:wall.w,depth:wall.d,angle:wall.ry}:data.racks.find(r=>String(r.id)===String(id));if(!r)continue;
  const marker=new THREE.LineSegments(selectionEdges,selectionMaterial);marker.position.set(r.x,r.height/2,r.z);marker.rotation.y=r.angle;marker.scale.set(r.width+.04,r.height+.04,r.depth+.04);marker.renderOrder=20;selectionGroup.add(marker);}staticTransforms?.refresh(selectionGroup);render();}
 function notifyMeasure(message,result=null){options.onMeasure?.({active:measureMode,firstId:firstMeasureId,message:dimensionNumber(message),result});}
 function measurementMode(value){if(value)selectForklift(-1);measureMode=Boolean(value);firstMeasureId=null;pickTargets.length=0;markMeasureSelection([]);renderer.domElement.style.cursor=measureMode?'crosshair':'';if(measureMode){requestedMeasure=null;measuredPair=null;dimensions();
  for(const r of data.racks){const target=new THREE.Mesh(geometry,pickMaterial);target.position.set(r.x,Math.max(r.height,rackVisualTop(r))/2,r.z);target.rotation.y=r.angle;target.scale.set(r.width,Math.max(r.height,rackVisualTop(r)),r.depth);target.userData.rackId=r.id;target.updateMatrixWorld(true);pickTargets.push(target);}
  if(surroundings.visible)customerWallParts(data).forEach((p,i)=>{const target=new THREE.Mesh(geometry,pickMaterial);target.position.set(p.x,p.h/2,p.z);target.rotation.y=p.ry;target.scale.set(p.w,p.h,Math.max(.12,p.d));target.userData.wallIndex=i;target.updateMatrixWorld(true);pickTargets.push(target);});
 }notifyMeasure(measureMode?'Bir rafı veya duvarı işaretleyin.':'Ölçüm seçimi iptal edildi.');}
 function selectMeasureRack(id){if(!measureMode)return;const isWall=v=>v&&typeof v==='object';
  if(firstMeasureId===null){firstMeasureId=id;markMeasureSelection([id]);notifyMeasure(isWall(id)?'Şimdi rafı işaretleyin.':'İkinci rafı veya duvarı işaretleyin.');return;}
  if(isWall(firstMeasureId)&&isWall(id)){notifyMeasure('Duvar ile ölçmek için bir rafı işaretleyin.');return;}
  if(!isWall(firstMeasureId)&&!isWall(id)&&String(firstMeasureId)===String(id)){notifyMeasure('Farklı bir rafı veya duvarı işaretleyin.');return;}
  if(!refreshRequestedMeasure(firstMeasureId,id))return;
  measuredPair=[firstMeasureId,id];
  markMeasureSelection(measuredPair);
 }
 function refreshRequestedMeasure(first,second){
  const isWall=value=>value&&typeof value==='object';
  const wall=isWall(first)?first:isWall(second)?second:null,rackId=isWall(first)?second:first;
  const result=wall?customerWallDistance(data,rackId,wall.wallIndex,measureBasis()):customerRackDistance(data,first,second,measureBasis());
  if(!result&&measureMode){notifyMeasure('Bu seçimler arasında mesafe hesaplanamadı.');return false;}
  requestedMeasure=result;measureMode=false;renderer.domElement.style.cursor='';dimensions();
  if(!result){notifyMeasure('Bu seçimler arasında mesafe hesaplanamadı.');return;}
  const name=v=>isWall(v)?'Duvar':data.racks.find(r=>String(r.id)===String(v))?.name||'Raf';
  notifyMeasure(name(first)+' ↔ '+name(second)+': '+result.label+' · '+(measureFrame?'Raf sınırından':'Palet / yük sınırından'),result);
  return true;
 }
 function setMeasureFrame(value){
  const next=Boolean(value);if(measureFrame===next)return;
  measureFrame=next;
  if(measuredPair)refreshRequestedMeasure(...measuredPair);else dimensions();
 }
 const raycaster=new THREE.Raycaster(),tapPointers=new Set();let tapStart=null,multiTap=false;
 const pickDown=event=>{tapPointers.add(event.pointerId);if(tapPointers.size>1)multiTap=true;if((measureMode||forkliftWanted)&&tapPointers.size===1&&(event.button===0||event.pointerType==='touch')){multiTap=false;tapStart={id:event.pointerId,x:event.clientX,y:event.clientY};}};
 const pickUp=event=>{const tap=tapStart;tapPointers.delete(event.pointerId);if(paused||(!measureMode&&!forkliftWanted)||multiTap||!tap||tap.id!==event.pointerId||Math.hypot(event.clientX-tap.x,event.clientY-tap.y)>6)return;tapStart=null;const rect=renderer.domElement.getBoundingClientRect();raycaster.setFromCamera(new THREE.Vector2((event.clientX-rect.left)/rect.width*2-1,-(event.clientY-rect.top)/rect.height*2+1),camera);if(!measureMode){pickForkliftDestination();return;}const hit=raycaster.intersectObjects(pickTargets,false)[0];if(hit)selectMeasureRack(hit.object.userData.wallIndex!==undefined?{wallIndex:hit.object.userData.wallIndex}:hit.object.userData.rackId);};

 const forkliftOccluders=[];const groundPlane=new THREE.Plane(new THREE.Vector3(0,1,0),0);
 function pickForkliftDestination(){
  if(!forkliftFleet)return;
  if(!forkliftOccluders.length){
   const add=(x,y,z,w,h,d,angle,environment=false)=>{const box=new THREE.Mesh(geometry,pickMaterial);box.position.set(x,y,z);box.scale.set(w,h,d);box.rotation.y=angle||0;box.userData.environment=environment;box.updateMatrixWorld(true);forkliftOccluders.push(box);};
   for(const r of data.racks){const h=Math.max(r.height,rackVisualTop(r));add(r.x,h/2,r.z,r.width,h,r.depth,r.angle);}
   for(const p of customerWallParts(data))add(p.x,p.h/2,p.z,p.w,p.h,Math.max(.12,p.d),p.ry,true);
  }
  const cover=raycaster.intersectObjects(forkliftOccluders.filter(o=>!o.userData.environment||surroundings.visible),false)[0];
  const hit=forkliftFleet.pick(raycaster);
  if(hit&&(!cover||hit.distance<cover.distance)){selectForklift(hit.index);return;}
  if(selectedForklift<0)return;
  const point=raycaster.ray.intersectPlane(groundPlane,new THREE.Vector3());
  forkliftHint.hidden=false;
  if(!point||(cover&&cover.distance<raycaster.ray.origin.distanceTo(point)-.05)){forkliftHint.textContent='Hedef için boş zemini tıklayın.';return;}
  const result=forkliftFleet.command(selectedForklift,point.x,point.z);
  forkliftHint.textContent=result.accepted?'Forklift '+(selectedForklift+1)+' için hedef belirlendi. Varınca otomatik dolaşıma döner.':result.message;
  render();
 }
 const pickCancel=event=>{tapPointers.delete(event.pointerId);tapStart=null;};
 renderer.domElement.addEventListener('pointerdown',pickDown);renderer.domElement.addEventListener('pointerup',pickUp);renderer.domElement.addEventListener('pointercancel',pickCancel);
 await spatializeInstancesAsync(scene,20,budget);
 staticTransforms=createStaticSceneTransforms(scene);
 // Compile before scheduling the first frame, using parallel shader compilation where supported.
 if(renderer.compileAsync)await renderer.compileAsync(scene,camera);
 const preparationMs=Math.round(performance.now()-preparationStarted),residentBytes=sceneBufferBytes(scene);renderer.domElement.dataset.preparationMs=String(preparationMs);renderer.domElement.dataset.nativeBatches=String(nativeBatches.batches.length);renderer.domElement.dataset.nativeTriangles=String(nativeBatches.batches.reduce((sum,p)=>sum+(p.geometry.index?.count??p.geometry.attributes.position.count)/3*p.matrices.length,0));
 const gpuTimer=createRenderGpuTimer(renderer);
 const fullCadTriangles=facingBatches.reduce((total,batch)=>total+batch.stats().fullTriangles,0);
 const mobileQuality=adaptiveRenderQuality({standardTriangleTarget:shaderUprights>=2000?2750000:15000000,motionPixelError:fullCadTriangles>=30000000?3:1.5,renderer,render:()=>{statsDirty=true;render();},idleRatio:2,mode:options.qualityPreference?.mode});mobileQuality.pause(paused);
 const qualityButton=options.qualityPreference?document.createElement("button"):null;
 if(qualityButton){
  qualityButton.type="button";qualityButton.className="rafex-3d-quality";
  qualityButton.style.cssText="position:absolute;top:12px;right:12px;z-index:5;padding:6px 12px;background:white;color:#173c2d;border:1px solid #a8bcb0;border-radius:6px";
  const labels={standard:"Kalite: Standart",lite:"Kalite: Lite",hd:"Kalite: HD"};
  const update=()=>{qualityButton.textContent=labels[options.qualityPreference.mode];};
  qualityButton.onclick=()=>{
   const next={standard:"lite",lite:"hd",hd:"standard"}[options.qualityPreference.mode];
   options.qualityPreference.mode=next;
   try{localStorage.setItem("rafexLayout3DQuality",next);}catch{}
   mobileQuality.setMode(next);update();
  };
  qualityButton.syncQuality=()=>{mobileQuality.setMode(options.qualityPreference.mode);update();};
  update();host.append(qualityButton);
 }
 controls.addEventListener('change',movement580);const observer=new ResizeObserver(resize);observer.observe(host);resize();fit();dimensions();
 function view(name){const r=data.racks.find(r=>String(r.id)===String(selectedId))||data.racks[0];if(!r){fit();return;}const target=new THREE.Vector3(r.x,r.height/2,r.z),distance=Math.max(r.height,(name==='front'?r.width:r.depth)/camera.aspect)*1.7+(name==='front'?r.depth:r.width)/2;controls.target.copy(target);const offset=(name==='front'?new THREE.Vector3(0,0,-distance):new THREE.Vector3(distance,0,0)).applyAxisAngle(new THREE.Vector3(0,1,0),r.angle);camera.position.copy(target).add(offset);controls.update();render();}
 return {forklifts,measureFrame:setMeasureFrame,measureMode:measurementMode,pause(value=true){paused=Boolean(value);if(paused)facingBatches.forEach(batch=>batch.pause?.());mobileQuality.pause(paused);if(!paused)qualityButton?.syncQuality();stopForkliftClock();if(pendingFrame){cancelAnimationFrame(pendingFrame);pendingFrame=0;}controls.enabled=!paused;if(!paused){statsDirty=true;renderer.domElement.dataset.nameLabels=String(nameLayer.count);renderer.domElement.dataset.nameAtlases=String(nameLayer.atlasPages);renderer.domElement.style.touchAction='none';renderer.domElement.style.cursor=measureMode||selectedForklift>=0?'crosshair':'';renderer.domElement.dataset.preparationMs=String(preparationMs);renderer.domElement.dataset.nativeBatches=String(nativeBatches.batches.length);renderer.domElement.dataset.nativeTriangles=String(nativeBatches.batches.reduce((sum,p)=>sum+(p.geometry.index?.count??p.geometry.attributes.position.count)/3*p.matrices.length,0));resize();}},performance(){return {...mobileQuality.stats(),...gpuTimer.stats(),preparationMs,residentBytes,...budget.stats(),nameAtlases:nameLayer.atlasPages,nameLabels:nameLayer.count,frames:renderFrames,nativeSourceMeshes:nativeBatches.sourceMeshes,nativeBatches:nativeBatches.batches.length,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,forklifts:forkliftWanted?(forkliftFleet?.count||0):0,paused};},fit,view,dimensions,wallDistances(value){wallsVisible=value;dimensions()},wallHeight(value){data.wallHeight=value;updateEnvironmentHeight(surroundings,dummy,value);render()},names(value){nameLayer.visible(value);typeHost.hidden=!value;render()},labelSize(value){if(measurementSize!==value){measurementSize=value;dimensions();}},environment(value){surroundings.visible=value;render()},loads(value){palletMeshes.forEach(m=>m.visible=value);render()},dispose(){if(disposed)return;qualityButton?.remove();forkliftHint.remove();document.removeEventListener('keydown',forkliftEscape);renderer.domElement.removeEventListener('pointerdown',pickDown);renderer.domElement.removeEventListener('pointerup',pickUp);renderer.domElement.removeEventListener('pointercancel',pickCancel);disposed=true;forkliftWanted=false;stopForkliftClock();forkliftFleet?.dispose();forkliftButton?.remove();forkliftFocusButton?.remove();document.removeEventListener('visibilitychange',forkliftVisibility);if(pendingFrame)cancelAnimationFrame(pendingFrame);disposePalletWeights599(scene);nameLayer.dispose();measurementLayer?.dispose();mobileQuality.dispose();gpuTimer.dispose();observer.disconnect();controls.dispose();dimensionGeometry?.dispose();labelHost.remove();typeHost.remove();facingBatches.forEach(batch=>batch.dispose());geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());scene.traverse(o=>{if(o.isInstancedMesh)o.dispose()});if(ownsRenderer){renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();}}};
}
function createViewSession(host,options={}){
 const qualityPreference={mode:"standard"};
 try{const stored=localStorage.getItem("rafexLayout3DQuality");if(["standard","lite","hd"].includes(stored))qualityPreference.mode=stored;}catch{}
 const renderer=new THREE.WebGLRenderer({antialias:options.customerFastOverview!==true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));
 host.replaceChildren();const status=document.createElement('p');status.setAttribute('role','status');host.append(status);
 const pool=createPreparedSceneSession({
  async create(data){
   const stage=document.createElement('div');stage.className='rafex-layout3d-scene';stage.style.cssText='position:absolute;inset:0;overflow:hidden;display:none';host.append(stage);
   let parts;
   try{const templates=options.customerFastOverview?{}:await loadViewerCad(data);parts=options.customerFastOverview?new Map():await loadPreparedAccessories(data.racks,templates);const viewer=await makeViewer(stage,data,templates,parts,{...options,renderer,startPaused:true,qualityPreference});return {viewer,stage,bytes:viewer.performance().residentBytes,dispose(){viewer.dispose();stage.remove();}};}
   catch(error){if(parts)disposeLayoutAccessories(parts);stage.remove();throw error;}
  },
  activate(value,{reused}){value.stage.style.display='block';value.stage.append(renderer.domElement);value.viewer.pause(false);if(!reused)value.viewer.fit();},
  deactivate(value){value.viewer.pause(true);value.stage.style.display='none';},
  disposeSurface(){renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();status.remove();}
 });
 return {
  retain(areas){pool.retain(areas.filter(a=>a.layout).map(a=>[String(a.id),layoutRevision(a.layout)]),{partial:areas.some(a=>!a.layout),ids:areas.map(a=>String(a.id))});},
  async show(id,data){status.hidden=false;status.textContent='Kayıtlı yerleşim 3D olarak hazırlanıyor…';const result=await pool.show(String(id),layoutRevision(data),data);if(!result)return null;status.hidden=true;const stats=pool.stats();Object.assign(renderer.domElement.dataset,{sceneBuilds:String(stats.builds),sceneReuses:String(stats.reuses),sceneCacheEntries:String(stats.entries),sceneCacheBytes:String(stats.bytes),sceneReused:String(result.reused),sceneArea:String(id),sceneSourceChanges:stats.sourceChanges.join(',')});return result.value.viewer;},
  status(message){status.hidden=false;status.textContent=message;},
  pause(){pool.hide();status.hidden=true;},
  dispose(){pool.dispose();}
 };
}
function rackPlanMeasureBounds(rack,scale){
 const intoMetres=box=>[box.left,box.right,box.top,box.bottom].map(n=>Math.round(n/scale*100)/100000);
 return {pallet:intoMetres(m2RackBounds(rack)),frame:intoMetres(m2GapBoundsV346(rack,true))};
}
function snapshot(){window.rafexVariantLabelSpacingV306?.paint();const data=layoutSnapshot(m2LayoutState,(r,system)=>{
 if(system==='b2b'){const o=window.rafexB2BDetailOptionsV117?.(r)||r.b2bViewerOptions||{};return window.rafexEndFrameOptions?.(r,o)||o;}
 if(system==='mekik2'||system==='drive')return {};
 const saved=window.rafexReadRackDetailV135?.(r,system);if(saved)return saved;
 if(system==='mr')return window.rafexMrConfigFromRackV37?.(r)||{};
 if(system==='konsol')return window.rafexKonsolDetailOptionsV135?.(r)||{};
 return {};
});try{data.measurePoints=m2FreeMeasure.points.map(p=>({x:p.x/(m2LayoutState.scale*1000),z:p.y/(m2LayoutState.scale*1000)}))}catch{}const source=m2LayoutState;data.getClearances=()=>[];data.clearancesByRack={};data.visibleClearances=visiblePlanClearances(document.getElementById('m2LayoutSvg'),source.scale);Object.assign(data,environmentSnapshot(source,typeof m2LayoutSymbols!=='undefined'?m2LayoutSymbols:source.symbols||[]));const sourceById530=new Map(source.racks.map(r=>[String(r.id),r])),labelGroups530=new Map(Array.from(document.getElementById('m2LayoutSvg')?.querySelectorAll('[data-rack]')||[]).map(g=>[g.getAttribute('data-rack'),g]));for(const r of data.racks){const original=sourceById530.get(String(r.id));if(typeof m2RackBounds==="function"&&typeof m2GapBoundsV346==="function"&&source.scale>0){r.planMeasureBounds=rackPlanMeasureBounds(original,source.scale);r.planJoinGroup=original.joinGroup||null;}if(typeof rafexPalletCapacity==='function')r.effectivePalletCapacity=rafexPalletCapacity(original);const label=planRackLabel(original,document.getElementById('m2LayoutSvg'),item=>typeof m2PalletVariantLabelV305==='function'?m2PalletVariantLabelV305(item):'',r.name,labelGroups530);r.name=label.name;r.detailLabel=label.detail;r.typeColor=original?.typeColor||(typeof m2TypeColor==='function'?m2TypeColor(original?.rafexGlobalTypeLetter||original?.typeName||r.name):r.typeColor);}data.gapBasis=source.rackGapBasis==='frame'?frameMeasurementBasis:palletMeasurementBasis;return data;}
async function captureAreas(selectedIds){const areas=[];const visit=window.rafexVisitAreasV522;if(!visit){const data=snapshot();return [{id:'current',name:'1. Alan',layout:JSON.parse(JSON.stringify(data)),originals:structuredClone(m2LayoutState.racks)}];}await visit(async area=>{const data=snapshot();areas.push({id:area.id,name:area.name,layout:JSON.parse(JSON.stringify(data)),originals:structuredClone(m2LayoutState.racks)});},selectedIds);return areas;}
function paintMeasureFrame(button,on){
 button.setAttribute('aria-pressed',String(on));button.textContent='Raftan rafa: '+(on?'Açık':'Kapalı');
}
async function open(requestedArea,preparedAreas){
 const token=++openToken,index=preparedAreas?null:window.rafexAreaIndex587?.(),areas=preparedAreas||index?.areas||await captureAreas(),chosen=areas.find(a=>a.id===requestedArea)||areas.find(a=>a.id===(index?.activeAreaId||window.rafexAreaDocument?.()?.activeAreaId))||areas[0];if(!chosen)return;if(!chosen.layout){const captured=await captureAreas([String(chosen.id)]);if(token!==openToken)return;Object.assign(chosen,captured.find(a=>a.id===chosen.id));}const data=chosen.layout;if(!data.floorMarks?.length&&!data.symbols?.some(s=>s.type==='column')&&!areas.some(a=>a.hasRacks||a.layout?.racks.length)){alert('Önce serbest yerleşime raf ekleyin.');return;}
 let dialog=document.getElementById('rafexLayout3DDialog');if(!dialog){dialog=document.createElement('dialog');dialog.id='rafexLayout3DDialog';dialog.setAttribute('aria-labelledby','rafexLayout3DTitle');dialog.innerHTML='<header><div><h2 id="rafexLayout3DTitle">Yerleşim 3D Görünümü</h2><p>Konum ve ölçülere göre yerleşim önizlemesi</p></div><button type="button" data-close aria-label="3D görünümü kapat">Kapat ×</button></header><nav><button type="button" data-fit>Tümünü sığdır</button><button type="button" data-environment aria-pressed="true">Duvar / kolon / kapıyı gizle</button><button type="button" data-names aria-pressed="true">Blok adlarını gizle</button><label>Duvar yüksekliği <input type="number" data-wall-height min="100" max="20000" step="100" value="1000" aria-label="Duvar yüksekliği (mm)"> mm</label><label hidden style="display:none!important">Mesafesi gösterilecek raf <select data-rack aria-label="Mesafesi gösterilecek raf"></select></label><label><input type="checkbox" data-dimensions checked> Serbest çizimde gösterilen ölçüler</label><label hidden style="display:none!important"><input type="checkbox" data-wall-distances> Duvara olan uzaklığı göster</label><label><input type="checkbox" data-loads checked> Palet / yük göster</label><label>Mesafe yazısı <input type="number" data-font-size min="8" max="32" step="1" value="11" aria-label="Mesafe yazısı boyutu"> px</label><button type="button" data-measure-frame aria-pressed="false">Raftan rafa: Kapalı</button><span data-count></span></nav><div class="rafex-layout3d-stage"></div><div data-areas style="display:flex;gap:8px;flex-wrap:wrap;padding:8px 16px"></div><footer><span data-dimension-units>Çizimdeki tüm ölçüler milimetre (mm) cinsindedir.</span> · Sürükle: döndür · Tekerlek: yakınlaştır · Sağ tuş: kaydır · Telefonda iki parmakla yakınlaştır / kaydır</footer>';document.body.append(dialog);dialog.querySelector('[data-close]').onclick=()=>dialog.close();dialog.addEventListener('close',()=>{openToken++;editorSession?.pause();active=null});dialog.querySelector('[data-fit]').onclick=()=>active?.fit();dialog.querySelector('[data-environment]').onclick=e=>{const button=e.currentTarget,visible=button.getAttribute('aria-pressed')!=='true';button.setAttribute('aria-pressed',String(visible));button.textContent=visible?'Duvar / kolon / kapıyı gizle':'Duvar / kolon / kapıyı göster';active?.environment(visible)};dialog.querySelector('[data-wall-height]').onchange=e=>{const value=Math.max(100,Math.min(20000,Number(e.target.value)||1000));e.target.value=String(value);active?.wallHeight(value/1000)};dialog.querySelector('[data-wall-height]').oninput=e=>{const value=Number(e.target.value);if(value>=100&&value<=20000)active?.wallHeight(value/1000)};dialog.querySelector('[data-names]').onclick=e=>{const button=e.currentTarget,visible=button.getAttribute('aria-pressed')!=='true';button.setAttribute('aria-pressed',String(visible));button.textContent=visible?'Blok adlarını gizle':'Blok adlarını göster';active?.names(visible)};dialog.querySelector('[data-wall-distances]').onchange=e=>active?.wallDistances(e.target.checked);dialog.querySelector('[data-dimensions]').onchange=e=>active?.dimensions(e.target.checked,dialog.querySelector('[data-rack]').value);dialog.querySelector('[data-rack]').onchange=e=>active?.dimensions(dialog.querySelector('[data-dimensions]').checked,e.target.value);dialog.querySelector('[data-measure-frame]').onclick=e=>{const button=e.currentTarget,on=button.getAttribute('aria-pressed')!=='true';paintMeasureFrame(button,on);active?.measureFrame(on);};dialog.querySelector('[data-loads]').onchange=e=>active?.loads(e.target.checked);const size=dialog.querySelector('[data-font-size]');const applySize=()=>{const value=size.valueAsNumber;if(!Number.isFinite(value)||value<8||value>32)return;measureFontSize=value;active?.labelSize(value);try{localStorage.setItem('rafex3DMeasureFontSize',String(value))}catch{}};size.oninput=applySize;size.onchange=()=>{size.value=String(Math.max(8,Math.min(32,Number(size.value)||11)));applySize()};}
 dialog.querySelector('[data-dimension-units]').textContent=dimensionUnitNotice(document.documentElement.lang);dialog.querySelector('[data-wall-height]').value='1000';const names=dialog.querySelector('[data-names]');names.setAttribute('aria-pressed','true');names.textContent='Blok adlarını gizle';dialog.querySelector('[data-font-size]').value=String(measureFontSize);const env=dialog.querySelector('[data-environment]');env.setAttribute('aria-pressed','true');env.textContent='Duvar / kolon / kapıyı gizle';const select=dialog.querySelector('[data-rack]');select.replaceChildren();const measureRack530=data.racks.find(r=>String(r.id)===String(data.selectedId))||data.racks[0];for(const r of measureRack530?[measureRack530]:[]){const o=document.createElement('option');o.value=String(r.id);o.textContent=r.name+' · '+({b2b:'B2B',mr:'MR',mekik2:'Mekik',drive:'Drive-In',konsol:'Konsol Kollu'}[r.system])+' · '+(data.racks.indexOf(r)+1);select.append(o)}select.value=String(data.selectedId??data.racks[0]?.id);if(!select.value)select.value=String(data.racks[0]?.id);dialog.querySelector('[data-dimensions]').checked=true;dialog.querySelector('[data-wall-distances]').checked=false;
 const areaButtons=dialog.querySelector('[data-areas]');areaButtons.replaceChildren();areaButtons.hidden=areas.length<2;areaButtons.style.display=areaButtons.hidden?'none':'flex';for(const area of areas){const b=document.createElement('button');b.type='button';b.textContent=area.name+' · '+(area.layout?.racks.length??area.rackCount??0)+' raf';b.setAttribute('aria-pressed',String(area===chosen));b.onclick=()=>open(area.id,areas);areaButtons.append(b);}
 dialog.querySelector('[data-loads]').checked=true;const measureFrameButton=dialog.querySelector('[data-measure-frame]');paintMeasureFrame(measureFrameButton,data.gapBasis===frameMeasurementBasis);dialog.querySelector('[data-count]').textContent=data.racks.length+' raf modülü';if(!dialog.open)dialog.showModal();const host=dialog.querySelector('.rafex-layout3d-stage');editorSession||=createViewSession(host,{forkliftsControl:true,savedMeasuresOnly:true});editorSession.retain(areas);active=null;
 try{const viewer=await editorSession.show(chosen.id,data);if(!viewer||token!==openToken||!dialog.open)return;active=viewer;active.measureFrame(measureFrameButton.getAttribute('aria-pressed')==='true');active.environment(env.getAttribute('aria-pressed')==='true');active.wallHeight(Number(dialog.querySelector('[data-wall-height]').value)/1000);active.loads(dialog.querySelector('[data-loads]').checked);active.labelSize(measureFontSize);active.names(true);active.dimensions(dialog.querySelector('[data-dimensions]').checked,select.value)}catch(e){if(token!==openToken)return;editorSession.status('3D parça detayları yüklenemedi: '+(e?.message||'Pencereyi yeniden açın.'));console.error(e)}
}
window.rafexLayout3D={createSession:createViewSession,captureAreas,mergeAreas:mergeAreaLayouts,async previewRack(host,r,options={}){const width=Number(r.totalWidth||r.widthMm),depth=Number(r.railLength||r.depthMm),data=layoutSnapshot({scale:1,racks:[{...r,rafexSystem:(r.rafexSystem==='drive'||r.systemType==='drive')?'drive':'mekik2',x:-width/2,y:-depth/2,w:width,h:depth,angle:0}],points:[],closed:false,pathBreaks:[]});Object.assign(data,{symbols:[],floorLoops:[],columns:[],walls:[],doors:[],clearancesByRack:{},visibleClearances:[],getClearances:()=>[]});const templates=await loadViewerCad(data);if(options.isCurrent&&!options.isCurrent())return {dispose(){},loads(){}};host.replaceChildren();return makeViewer(host,data,templates,new Map(),{savedMeasuresOnly:true});},capture(){const data=snapshot();return JSON.parse(JSON.stringify(data));},async mount(host,data,options={}){const templates=await loadViewerCad(data),parts=await loadPreparedAccessories(data.racks,templates);try{return await makeViewer(host,data,templates,parts,options);}catch(error){disposeLayoutAccessories(parts);throw error;}}};
window.rafexOpenLayout3D=open;
document.addEventListener('click',e=>{if(e.target.closest('[data-layout-3d]'))void open()});
