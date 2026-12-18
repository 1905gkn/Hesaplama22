import {namePalletVariantsV398} from './manual-pallet-weight-v398.mjs';
import {palletRowsV395} from './report-final-pallet-v393.mjs';
import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';import path from 'node:path';import {createRequire} from 'node:module';import {pathToFileURL} from 'node:url';
import {katWirePlan,transform,transformViewerSource,tunnelCoverItems,channelAccessoryCounts} from './kat-wire-v392.mjs';
import {nodeDraco} from './kat-wire-test-decoder-v392.mjs';
const html=fs.readFileSync(process.argv[2]||'dist/index.html','utf8'),source=fs.readFileSync(process.argv[3]||'dist/b2b-viewer.patched.entry.js','utf8'),asset=process.argv[4]||'assets/kat-teli.glb';
assert.equal(transform(html),html);assert.equal(transformViewerSource(source),source);
const rulesMarker=html.indexOf('root.rafexProductCodeRulesV322=Object.freeze'),rulesStart=html.lastIndexOf('(function(root){',rulesMarker),rulesEnd=html.indexOf('})(typeof window===',rulesMarker),rulesEnv={};vm.createContext(rulesEnv);vm.runInContext(html.slice(rulesStart,rulesEnd)+'})(globalThis);',rulesEnv);
const rules=rulesEnv.rafexProductCodeRulesV322;
for(const width of [890,1090])for(let depth=800;depth<=1200;depth+=50){
 const spec=`${width.toLocaleString('tr-TR')} × ${depth.toLocaleString('tr-TR')} mm`,code=`KT${String(depth).padStart(4,'0')}${String(width).padStart(4,'0')}3D`;
 assert.equal(rules.codeFor('Kat Teli',spec),code);assert.equal(rules.split(code+' · '+spec).code,code);assert.equal(rules.split(code+' · '+spec).description,spec);
}
assert.equal(rules.split('KT1100089030D · 890 × 1.100 mm').code,'KT1100089030D');
assert.equal(rules.codeFor('Kat Teli','1.133 × 1.100 mm · Özel ölçü'),'KT110011333D');
for(const [span,width,count,gap] of [[2700,890,3,30],[2200,1090,2,20],[1800,890,2,20],[3600,890,4,40],[2720,890,3,50]]){const p=katWirePlan(span);assert(p.valid);assert.equal(p.width,width);assert.equal(p.count,count);assert.equal(p.gap,gap);}
for(const span of [3400,2000,2721,500])assert(!katWirePlan(span).valid);
assert.equal(katWirePlan(3400).covered,3270);assert.equal(katWirePlan(3400).gap,130);
assert(katWirePlan(3400,1133).valid);assert.equal(katWirePlan(3400,1133).count,3);assert.equal(katWirePlan(3400,1133).gap,1);
for(const width of [1201,0,-1,NaN,1100,1200])assert(!katWirePlan(3400,width).valid);
assert.equal(katWirePlan(2700,1000).width,890,'Standards take priority when they fit');assert.equal(katWirePlan(97900).width,890);
let scripts=0;for(const m of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g))if(m[1].trim()){new vm.Script(m[1]);scripts++;}
const runtime=html.match(/<script data-kat-wire="v392">([\s\S]*?)<\/script>/)?.[1];assert(runtime);
const env={window:{dispatchEvent(){}},document:{},CustomEvent:class{},structuredClone};vm.createContext(env);vm.runInContext(runtime,env);
const api=env.window.rafexKatWireV392;assert(api.controls(3400,{customWidth:null},'noop()').includes('max="1200"'));assert(!api.controls(2700,{},'noop()').includes('<input'));
// Native serializers preserve custom dimensions across save/reopen and customization.
const cloneMain=html.match(/const cloneState = \(\) => accessories\.map\(([\s\S]*?)\n  \}\)\);/)?.[0];assert(cloneMain);
const item={type:'katWire',levels:[1,2],customWidth:1133};env.accessories=[item];vm.runInContext(cloneMain+'\nmainSaved=cloneState();',env);assert.equal(env.mainSaved[0].customWidth,1133);
const cloneCustom=html.match(/const clone=\(items\)=>[^\n]+;/)?.[0];assert(cloneCustom);vm.runInContext("const TYPES={katWire:'Kat Teli',tray:'Tava',palletStop:'Palet Dayama',hTraverse:'H Travers'};"+cloneCustom+'\ncustomSaved=clone(JSON.parse(JSON.stringify(mainSaved)));',env);assert.equal(env.customSaved[0].customWidth,1133);
const require=createRequire(path.resolve(fs.existsSync('node_modules/three')?'package.json':'Hesaplama22/package.json'));
const THREE=await import(pathToFileURL(require.resolve('three')).href);const {GLTFLoader}=await import(pathToFileURL(require.resolve('three/examples/jsm/loaders/GLTFLoader.js')).href);
const {MeshoptDecoder}=await import(pathToFileURL(require.resolve('three/examples/jsm/libs/meshopt_decoder.module.js')).href);
const loader=new GLTFLoader();loader.setDRACOLoader(await nodeDraco(require,THREE));loader.setMeshoptDecoder(MeshoptDecoder);
const buffer=fs.readFileSync(asset),gltf=await loader.parseAsync(buffer.buffer.slice(buffer.byteOffset,buffer.byteOffset+buffer.byteLength),'');
assert.equal(gltf.scene.children.length,4,'Original mesh and three supports retained');
env.THREE=THREE;vm.runInContext(source.replace(/^import .*;\s*$/gm,'')+'\nwindow.Model=B2BViewer;',env);
assert(env.katWireNeededV392({moduleOptions:[{accessories:[]},{accessories:[{type:'katWire',levels:[1]}]}]}),'Joined mixed modules load the wire asset');
const model=Object.create(env.window.Model.prototype);model.models={katWire:gltf.scene};
model.options=model.normalizeOptions({levels:4,firstPalletPosition:'traverse',palletDepth:1200,frontPalletGap:50,rearPalletGap:50,sectionWidth:2700,palletWidth:800,palletCount:3,accessories:[{type:'katWire',levels:[1]}]});
let section=new THREE.Group();model.addAccessories(section,1,1);assert.equal(section.children.length,3);
for(const wire of section.children){wire.updateMatrixWorld(true);const box=new THREE.Box3().setFromObject(wire),size=box.getSize(new THREE.Vector3());assert(Math.abs(size.x-890)<.01,JSON.stringify(size));assert(Math.abs(size.y-(1167.1944580078125-116.41129302978516))<.01);assert(Math.abs(size.z-48.2)<.01);assert(box.min.y>0);const mesh=new THREE.Box3().setFromObject(wire.children[0].children[0].children[0].children[0]),support=new THREE.Box3().setFromObject(wire.children[0].children[0].children[0].children[1]);assert(mesh.min.z<support.min.z,'Wire surface above supports in negative-Z CAD coordinates');}
// Use actual structural upright bounds, including a non-zero source origin.
const seated=new THREE.Group();for(const x of [0,2800]){const foot=new THREE.Mesh(new THREE.BoxGeometry(90,80,5000));foot.name='UPRIGHT';foot.position.set(x,190,-2500);seated.add(foot);const rear=foot.clone();rear.position.y=1210;seated.add(rear);}model.addAccessories(seated,1,1);for(const wire of seated.children.filter(o=>o.name.startsWith('Kat Teli'))){const box=new THREE.Box3().setFromObject(wire);assert(Math.abs(box.min.y-150)<.01);assert(Math.abs(box.max.y-1250)<.01);}
// Main-screen legacy placement override must preserve the new native GLB path.
const patchStart=html.indexOf('  function patchViewerAccessoryPlacement(viewer)'),patchEnd=html.indexOf('  function installViewerAccessoryPlacementFix()',patchStart);assert(patchStart>=0);vm.runInContext('const TRAVERSE_FRONT_OFFSET=81.59595,TRAVERSE_BACK_OFFSET=1077.32687;'+html.slice(patchStart,patchEnd),env);env.patchViewerAccessoryPlacement(model);section=new THREE.Group();model.addAccessories(section,1,1);assert.equal(section.children.length,3);
model.options={...model.options,sectionWidth:3400,accessories:[{type:'katWire',levels:[1],customWidth:1133}]};section=new THREE.Group();model.addAccessories(section,1,1);assert.equal(section.children.length,3);assert(model.options.accessories[0].customWidth===1133);
model.options={...model.options,accessories:[{type:'katWire',levels:[1]}]};section=new THREE.Group();model.addAccessories(section,1,1);assert.equal(section.children.length,0,'No invalid standard or filler model');
env.window.rafexB2BDetailOptionsV117=r=>({levels:r.levels,firstPalletPosition:r.b2b.firstPalletPosition,tunnelHeight:r.b2b.tunnelHeight||0});env.window.rafexPhysicalLevelsV121=o=>Array.from({length:o.levels},(_,i)=>({level:i+1,bottom:200+i*1300}));
const rack={levels:4,b2b:{firstPalletPosition:'traverse'},b2bLayout:{sectionWidth:2700,frameDepth:1100,rowCount:2}};
assert.equal(api.inventory(rack,{type:'katWire',levels:[1,2]})[0].qty,12);assert.equal(api.inventory({...rack,b2b:{...rack.b2b,tunnelHeight:500}},{type:'katWire',levels:[1,2]})[0].qty,6);
assert.equal(api.inventory({...rack,b2bLayout:{...rack.b2bLayout,sectionWidth:3400}},{type:'katWire',levels:[1]}).length,0);
assert.equal(api.inventory({...rack,b2bLayout:{...rack.b2bLayout,sectionWidth:3400}},{type:'katWire',levels:[1],customWidth:1133})[0].qty,6);
const inventoryMarker=html.indexOf('window.rafexLayoutInventoryRowsV44=rows;'),inventoryStart=html.lastIndexOf('<script',inventoryMarker),inventoryEnd=html.indexOf('</script>',inventoryMarker);let inventory=html.slice(html.indexOf('>',inventoryStart)+1,inventoryEnd);inventory=inventory.slice(0,inventory.indexOf('  function inventoryPdfPages'))+'window.rafexLayoutInventoryRowsV44=rows;})();';
const inventoryRack={...rack,id:1,b2b:{...rack.b2b,accessories:[{type:'katWire',levels:[1,2]}]}},inv={window:{rafexKatWireV392:api,rafexProductCodeRulesV322:{codeFor:()=>null},rafexSharedFramesV255:{stations:()=>new Map([[1,[{product:{profile:'HR90',height:5000,depth:1100}},{product:{profile:'HR90',height:5000,depth:1100}}]]])}},m2LayoutState:{racks:[inventoryRack]},m2LayoutSymbols:[],sharedRows:()=>0,m2B2BVisibleTraverseLevels:()=>4,console};vm.createContext(inv);vm.runInContext(inventory,inv);const product=inv.window.rafexLayoutInventoryRowsV44().find(row=>row.name==='Kat Teli');assert(product);assert.equal(product.qty,12);assert.equal(product.unit,'adet');assert(product.spec.includes('1.100'));
console.log('v392: 890/1090 uniform planning, 18 standard codes, 50 mm bounds, no mixed/filler widths, custom ≤1200, native saved serializers, real GLB depth/width, legacy live placement and tunnel-aware single/double inventory; '+scripts+' inline scripts parse');
// Tunnel coverings are separate from ordinary accessories and replace cleanly.
const ordinary=[{type:'palletStop',levels:[2,3]},{type:'tray',levels:[3]}];
let covered=tunnelCoverItems(ordinary,null,2);assert(covered.some(a=>a.tunnelCover&&a.type==='tray'&&a.levels[0]===2));
covered=tunnelCoverItems(covered,{type:'katWire',customWidth:1133},2);assert(!covered.some(a=>a.tunnelCover&&a.type==='tray'));assert.equal(covered.find(a=>a.tunnelCover).customWidth,1133);assert.deepEqual(covered.find(a=>a.type==='tray').levels,[3]);
covered=tunnelCoverItems(covered,{type:'katWire'},3);assert.deepEqual(covered.find(a=>a.tunnelCover).levels,[3]);assert.equal(tunnelCoverItems(covered,null,null).length,ordinary.length);
assert.equal(tunnelCoverItems([{type:'katWire',levels:[2]}],{type:'katWire'},2).length,1,'Do not double-count an ordinary wire on the same floor');
const physicalStart=html.indexOf(' const physicalLevels=function physicalLevels(o)'),planEnd=html.indexOf(' let boundsV120=null,lastPlanV120=null;',physicalStart);assert(physicalStart>0&&planEnd>physicalStart);
const tctx={window:{rafexKatWireV392:{tunnelItems:tunnelCoverItems}}};vm.createContext(tctx);vm.runInContext(html.slice(physicalStart,planEnd)+'\nglobalThis.plan=tunnelPlanV120;',tctx);
const to={levels:4,firstPalletPosition:'traverse',firstFloorGap:200,palletHeight:1200,palletTraverseGap:100,traverseHeight:125,tunnelHeight:1000,accessories:[],collectionFloors:[]};
let tp=tctx.plan(to);assert.equal(tp.accessories[0].type,'tray');tp=tctx.plan({...to,tunnelCover:{type:'katWire',customWidth:1133}});assert.equal(tp.accessories.length,1);assert.equal(tp.accessories[0].type,'katWire');assert.equal(tp.accessories[0].customWidth,1133);assert.equal(tp.accessories[0].levels[0],tp.visibleAccessoryLevels[0]);assert.equal(tp.collectionFloors.length,0);
const saveStart=html.indexOf(' window.rafexSaveTunnelV120=function(rack)'),saveEnd=html.indexOf('\n };',saveStart)+4;const savedRack={id:7,b2b:{}};Object.assign(tctx,{lastPlanV120:tp,rackId:7,clone:v=>JSON.parse(JSON.stringify(v)),savedRack});vm.runInContext(html.slice(saveStart,saveEnd)+'\nwindow.rafexSaveTunnelV120(savedRack);',tctx);assert.equal(savedRack.b2b.tunnelCover.type,'katWire');assert.equal(savedRack.b2b.accessories[0].customWidth,1133);assert.equal(JSON.parse(JSON.stringify(savedRack)).b2b.tunnelCover.type,'katWire');
// Execute the actual tunnel-only identity wrapper for both edit sources.
const identityStart=html.indexOf(' const commit=window.rafexCommitCustomTypeV184;',html.indexOf('/* tunnel-only-edits-v308 */')),identityEnd=html.indexOf('\n})();',identityStart);assert(identityStart>0);
for(const nonTunnelEdited of [false,true]){const original={id:7,typeName:'A',rafexCatalogKey:'b2b:1',b2b:{tunnelHeight:1000}},r={...original,typeName:'B',b2b:{tunnelHeight:1000,tunnelCover:{type:'katWire'}}},context={window:{rafexKatWireV392:{requiresNewType:()=>nonTunnelEdited},rafexCommitCustomTypeV184:()=>context.committed++},session:{rackId:7,original,saved:[{name:'A'}],nonTunnelEdited,tunnelEdited:true},m2SavedRackTypes:[],committed:0,r};vm.createContext(context);vm.runInContext(html.slice(identityStart,identityEnd)+'\nwindow.rafexCommitCustomTypeV184(r,{},{});',context);assert.equal(context.committed,nonTunnelEdited?1:0);assert.equal(r.typeName,nonTunnelEdited?'B':'A');}
assert(html.includes('id="m2CustomizeTunnelCover"'));assert(html.includes('rack.b2b?.tunnelCover?.type'));assert(!html.includes("tray.levels=[visible[0].level]"));
console.log('Tunnel cover: default tray, wire alternative/custom width, no stale/duplicate tray, visible level alignment, saved reload and tunnel-only identity versus ordinary accessory type changes passed.');
const fields={};env.document.getElementById=id=>fields[id]||null;
const editRack={id:70,typeName:'A',rafexCustomNameV203:'A',b2b:{accessories:[]},rackDetail:{views:{b2b:{accessories:[]}}}};
env.window.m2CollectCustomizeRackAccessories=()=>editRack.b2b.accessories;
api.begin(editRack);editRack.b2b.tunnelHeight=2000;editRack.b2b.tunnelCover={type:'katWire'};editRack.b2b.accessories=[{type:'katWire',levels:[2],tunnelCover:true}];assert(!api.requiresNewType(editRack),'Tunnel cover preserves identity');
for(const type of ['katWire','tray','hTraverse','palletStop']){editRack.b2b.accessories=[];api.begin(editRack);editRack.b2b.accessories=[{type,levels:[2]}];assert(api.requiresNewType(editRack),type+' must create a new type despite live rack mutation');}
editRack.b2b.accessories=[];api.begin(editRack);fields.m2CustomizePalletCount={value:'4'};assert(api.requiresNewType(editRack),'Other structural changes create a new type');delete fields.m2CustomizePalletCount;
editRack.b2b.accessories=[];api.begin(editRack);editRack.b2b.accessories=[{type:'katWire',levels:[2]}];
const commitStart=html.indexOf(' window.rafexCommitCustomTypeV184=(rack,entry,previous)=>{'),commitEnd=html.indexOf(' window.rafexHistoryPalletsV184=',commitStart);
const oldEntry={id:1,name:'A',system:'b2b',drawing:{typeName:'A'}},commitEnv={window:{rafexKatWireV392:api,rafexProjectTypesV133:[oldEntry]},m2SavedRackTypes:[oldEntry],structuredClone,rack:editRack,previous:{typeName:'A',rafexCatalogKey:'b2b:1',rackDetail:structuredClone(editRack.rackDetail)}};vm.createContext(commitEnv);vm.runInContext(html.slice(commitStart,commitEnd)+'\nwindow.rafexCommitCustomTypeV184(rack,{id:1,name:"A",system:"b2b",drawing:structuredClone(rack)},previous);',commitEnv);
assert.equal(editRack.typeName,'B');assert.equal(editRack.rafexCustomNameV203,'B');assert.equal(commitEnv.window.rafexProjectTypesV133[0].name,'A');assert.equal(commitEnv.window.rafexProjectTypesV133[1].name,'B');
console.log('Regression: live accessory mutation and identical previous sealed views still create B; original A retained; tunnel-only remains A; all normal accessories and structural fields trigger new type.');
editRack.b2b.accessories=[];api.begin(editRack);fields.m2CustomizeModal={dataset:{tunnelManualNameV237:'A - Tünel'}};fields.m2CustomizeName={value:'A - Tünel'};env.window.rafexManualCustomizeRowsV178=()=>[{bottom:3500}];api.tunnelManualApplied();assert(!api.requiresNewType(editRack),'Tunnel manual changes preserve source type');fields.m2CustomizeRowGap={value:'450'};api.noteNormal();assert(api.requiresNewType(editRack),'Normal changes alongside a manual tunnel create a new type');delete fields.m2CustomizeRowGap;

delete fields.m2CustomizeModal;editRack.b2b.accessories=[{type:'tray',levels:[1,2,3]}];api.begin(editRack);fields.m2CustomizeTunnel={checked:true};env.window.rafexAccessoryLevelsV121=()=>[3];editRack.b2b.accessories=[{type:'tray',levels:[3]}];assert(!api.requiresNewType(editRack),'Tunnel removing hidden lower floors is still a tunnel-only edit');editRack.b2b.accessories.push({type:'katWire',levels:[3]});assert(api.requiresNewType(editRack));
// The visible-modal entry can bypass the older open wrapper; execute its initializer.
delete fields.m2CustomizeTunnel;delete env.window.rafexAccessoryLevelsV121;editRack.b2b.accessories=[];
const beginStart=html.indexOf(' function beginV310(){'),beginEnd=html.indexOf(' function observeModalV310()',beginStart),activeEntry={window:{rafexKatWireV392:api},m2LayoutState:{racks:[editRack]},m2CustomizeRackId:editRack.id,m2SavedRackTypes:[],structuredClone};vm.createContext(activeEntry);vm.runInContext(html.slice(beginStart,beginEnd)+'\nbeginV310();',activeEntry);editRack.b2b.accessories=[{type:'katWire',levels:[2]}];assert(api.requiresNewType(editRack),'Actual visible-modal initialization captures accessory baseline');
assert.deepEqual(channelAccessoryCounts('mekik2','fifo',24,4,4),{pad:48,rearStop:0,forkStop:48,entryConsole:48});assert.deepEqual(channelAccessoryCounts('mekik2','filo',24,4,4),{pad:24,rearStop:24,forkStop:4,entryConsole:24});assert.deepEqual(channelAccessoryCounts('drive','fifo',24,4,4),{pad:0,rearStop:0,forkStop:4,entryConsole:0});
assert.equal(channelAccessoryCounts('mekik2','filo',40,6,4).entryConsole,40);
assert.equal(channelAccessoryCounts('mekik2','fifo',40,6,4).entryConsole,80);
const shuttle={id:77,rafexSystem:'mekik2',systemType:'fifo',bays:3,levels:4,depth:5,railLength:6200,railThickness:1.5,plan:{feet:[],braces:[]}};inv.m2LayoutState.racks=[shuttle];let actualRows=inv.window.rafexLayoutInventoryRowsV44();const qty=name=>actualRows.filter(r=>r.name===name).reduce((sum,r)=>sum+r.qty,0);assert.equal(qty('Ray'),24);for(const name of ['Palet yastığı','Forklift stoperi','Giriş konsolu'])assert.equal(qty(name),48);assert.equal(qty('Arka stoper'),0);shuttle.systemType='filo';actualRows=inv.window.rafexLayoutInventoryRowsV44();assert.equal(qty('Palet yastığı'),24);assert.equal(qty('Arka stoper'),24);assert.equal(qty('Forklift stoperi'),4);assert.equal(qty('Giriş konsolu'),24);
console.log('Visible-modal baseline and FIFO canonical product quantities passed: each entrance accessory 2 × rails; no pallet backstop; FILO preserved; Drive-In omits pads, rear stops and entry consoles.');
const palletFunctionStart=html.indexOf('      function m2CorporatePalletTable(types, palletTotal, labels)'),palletFunctionEnd=html.indexOf('\n      }',palletFunctionStart)+8;
const palletFilters=fs.readFileSync(new URL('../client/pallet-capacity.js',import.meta.url),'utf8').split('function rafexPalletCapacity(')[0];
const palletFilterContext=vm.runInNewContext(palletFilters+'\n({rafexPalletReportTypes})');
const finalLine=html.split('\n').find(line=>line.includes('pages.push(`<section')&&line.includes('m2CorporateHeader(t.technical)')&&line.includes('m2-corporate-final'));
assert(finalLine);const finalContext={...palletFilterContext,window:{rafexUniquePalletRowsV184:types=>types,rafexPalletRowsV395:palletRowsV395,rafexNamePalletVariantsV398:namePalletVariantsV398},types:[{name:'A',drawing:{palD:1200,palW:800,palletHeight:1200,palletWeight:1000,b2bLayout:{}}}],palletTotal:12,t:{pallets:'PALET TİPLERİ',totalPallets:'TOPLAM PALET SAYISI',technical:'TEKNİK'},namedBlocks:[],images:'',pages:[],fmt:n=>String(n),esc:s=>String(s),m2CorporateHeader:()=>'<header>RAFEX</header>'};vm.createContext(finalContext);vm.runInContext(html.slice(palletFunctionStart,palletFunctionEnd)+'\n'+finalLine,finalContext);const finalPage=finalContext.pages[0];assert.equal((finalPage.match(/TOPLAM PALET SAYISI/g)||[]).length,1);assert(finalPage.indexOf('m2-report-pallet-model-v393')<finalPage.indexOf('m2-corporate-pallets'));assert(finalPage.indexOf('m2-final-pallet-total-v393')>finalPage.indexOf('rafex-drawing-note-footer'));assert(finalPage.includes('/report-pallet.png?v=v397'));assert(html.includes('grid-template-columns:minmax(0,1fr) minmax(0,1fr)!important'));
console.log('Final PDF page: original GLB illustration on left, pallet table in right half, exactly one full-width pallet total at bottom.');
const multiPallet={name:'A',drawing:{levels:3,palD:1200,palW:800,palletHeight:1200,palletWeight:1000,b2b:{palletCount:3,manualLevelSpecs:[{palletHeight:1200,weight:3000},{palletHeight:1600,weight:2400},{palletHeight:1200,weight:3000}]}}};let variants=palletRowsV395([multiPallet,multiPallet]);assert.equal(variants.length,2);assert.deepEqual(variants.map(r=>[r.drawing.palletHeight,r.drawing.palletWeight]),[[1200,1000],[1600,800]]);assert(variants.every(r=>r.name==='A'));variants=palletRowsV395([{...multiPallet,drawing:{...multiPallet.drawing,b2b:{palletCount:3,manualLevelSpecs:[{palletHeight:0,weight:0},{palletHeight:1200,weight:3000},{palletHeight:1600,weight:2400}]}}}]);assert.equal(variants.length,2);assert(html.includes('font-size:10px!important'));console.log('Pallet table: multiple heights/weights per block, per-pallet load conversion, duplicate suppression and hidden ground pallet passed.');

// v419: semantic customization and visibility regressions.
{
const fields={},rack={id:7,typeName:'A',b2b:{accessories:[],collectionLevels:{enabled:false}},rackDetail:{views:{b2b:{}}}};
let accessories=[],manual=[],pallets=true,collection={enabled:false};
const defaults={m2CustomizeBlockName:'',m2CustomizeName:'A',m2CustomizePalletCount:'3',m2CustomizeLevels:'4',m2CustomizePalletHeight:'1200',m2CustomizeRowType:'single',m2CustomizeRowGap:'200'};
function reset(){for(const k of Object.keys(fields))delete fields[k];for(const [k,v] of Object.entries(defaults))fields[k]={value:v};fields.m2CustomizeManualLevels={type:'checkbox',checked:false};fields.m2CustomizeTunnel={checked:false};fields.m2CustomizeModal={dataset:{}};accessories=[];manual=[];pallets=true;collection={enabled:false};rack.b2b.accessories=[];rack.typeName='A';}
const original={id:1,name:'A',system:'b2b',drawing:{typeName:'A',b2b:{accessories:[]}}};
const env={window:{},document:{getElementById:id=>fields[id]||null},structuredClone,m2SavedRackTypes:[original],m2SelectedSavedType:0};
Object.assign(env.window,{m2CollectCustomizeRackAccessories:()=>accessories,m2CustomizePalletsVisible:()=>pallets,rafexCollectCustomizeCollectionV119:()=>collection,rafexManualCustomizeRowsV178:()=>manual,rafexAccessoryLevelsV121:()=>[1,2,3]});
vm.createContext(env);vm.runInContext(html.match(/<script data-kat-wire="v392">([\s\S]*?)<\/script>/)[1],env);const api=env.window.rafexKatWireV392;
const results=[];function check(name,change,expected=true){reset();env.m2SavedRackTypes=structuredClone([original]);api.begin(rack);change();assert.equal(api.requiresNewType(rack),expected,name);results.push({name,newType:expected});}
check('No change',()=>{},false);
for(const [id,v] of Object.entries({m2CustomizeBlockName:'zone',m2CustomizeName:'custom',m2CustomizePalletCount:'2',m2CustomizeLevels:'3',m2CustomizePalletHeight:'1000',m2CustomizeRowType:'double',m2CustomizeRowGap:'300'}))check(id,()=>{fields[id].value=v;});
check('Manual checkbox',()=>{fields.m2CustomizeManualLevels.checked=true;});
for(const type of ['palletStop','hTraverse','tray','katWire']){check(type+' add',()=>{accessories=[{type,levels:[2]}];});reset();accessories=[{type,levels:[2]}];rack.b2b.accessories=structuredClone(accessories);api.begin(rack);accessories=[];assert(api.requiresNewType(rack),type+' remove');results.push({name:type+' remove',newType:true});}
check('Tray width',()=>{accessories=[{type:'tray',levels:[2],width:200}];});
check('Wire custom width',()=>{accessories=[{type:'katWire',levels:[2],customWidth:900}];});
for(const prop of ['weight','palletWeight','palletHeight','distance','traverseType','selectionMode'])check('Manual '+prop,()=>{manual=[{[prop]:prop==='traverseType'?'CC120':500}];});
for(const prop of ['enabled','groundGap','floors'])check('Collection '+prop,()=>{collection={enabled:true,groundGap:600,floors:[{height:500,traverse:'CC120',load:100,thickness:1}]};});
check('Hide pallets',()=>{pallets=false;});
check('Tunnel enable/height/cover',()=>{fields.m2CustomizeTunnel.checked=true;rack.b2b.tunnelHeight=3000;accessories=[{type:'katWire',levels:[3],tunnelCover:true}];},false);
check('Tunnel + normal accessory',()=>{fields.m2CustomizeTunnel.checked=true;accessories=[{type:'katWire',levels:[3],tunnelCover:true},{type:'hTraverse',levels:[3]}];});
check('Tunnel + collection',()=>{fields.m2CustomizeTunnel.checked=true;collection={enabled:true,floors:[{height:500}]};});
reset();api.begin(rack);fields.m2CustomizeName.value='A - Tünel';fields.m2CustomizeManualLevels.checked=true;manual=[{distance:3500}];api.tunnelManualApplied();assert(!api.requiresNewType(rack));results.push({name:'Tunnel manual only',newType:false});fields.m2CustomizeRowGap.value='350';assert(api.requiresNewType(rack));results.push({name:'Tunnel manual + row gap',newType:true});fields.m2CustomizeRowGap.value='200';manual=[{distance:3600}];assert(api.requiresNewType(rack));results.push({name:'Normal manual change after tunnel manual',newType:true});
// Actual commit code must preserve the original local and unified catalogs.
reset();api.begin(rack);accessories=[{type:'katWire',levels:[2]}];env.window.rafexProjectTypesV133=structuredClone([original]);
const a=html.indexOf(' window.rafexCommitCustomTypeV184=(rack,entry,previous)=>{'),b=html.indexOf(' window.rafexHistoryPalletsV184=',a);
vm.runInContext(html.slice(a,b),env);env.window.rafexCommitCustomTypeV184(rack,{id:1,name:'A',system:'b2b',drawing:structuredClone(rack)},{typeName:'A',rafexCatalogKey:'b2b:1',rackDetail:structuredClone(rack.rackDetail)});
assert.equal(rack.typeName,'B');assert.deepEqual(Array.from(env.m2SavedRackTypes,x=>x.name),['A','B']);assert.equal(env.m2SavedRackTypes[0].drawing.b2b.accessories.length,0);assert.equal(env.window.rafexProjectTypesV133[0].name,'A');
// Visibility is an explicit saved boolean, including after JSON round-trip.
assert.equal(JSON.parse(JSON.stringify({b2b:{showPallets:false}})).b2b.showPallets,false);
assert(html.includes('requiresNewType(rack)||!sameStructure'));
assert(html.includes('m2SetCustomizePalletsVisible(rack.b2b?.showPallets!==false,false)'));
assert(!html.includes('m2SetCustomizePalletsVisible(true,false)'));
assert(html.includes('if(false&&!document.getElementById(\'m2CustomizeModal\')?.dataset.detailEditedV135)'));
console.log('PASS',results.length,'individual change cases + actual catalog commit + visibility reload guards.');



}

// v419: semantic customization and visibility regressions.
{
const start=html.indexOf(' function b2bCustomizeOptions(rack){'),end=html.indexOf('\n\n var customizeTimerV166',start);
const fields={m2CustomizeModal:{dataset:{}},m2CustomizePalletCount:{value:'3'},m2CustomizeLevels:{value:'4'},m2CustomizePalletHeight:{value:'1200'},m2CustomizeRowType:{value:'double'},m2CustomizeRowGap:{value:'200'},m2CustomizeTunnel:{checked:false}};
let visible=false;const updates=[];const context={document:{getElementById:id=>fields[id]},window:{rafexReadRackDetailV135:()=>({showPallets:true,footHeight:6500}),rafexCustomizeCollectionOptionsV119:o=>({...o,showPallets:visible})},b2bOptions:()=>({showPallets:true,footHeight:6500,palletWidth:800,palletHeight:1200,palletCount:3,levels:4,traverseHeight:125}),rafexSectionWidthV238:()=>2700};
vm.createContext(context);vm.runInContext(html.slice(start,end)+'\nglobalThis.get=b2bCustomizeOptions;',context);
for(const rowType of ['single','double'])for(const saved of [true,false]){fields.m2CustomizeRowType.value=rowType;for(const value of [false,true,false]){visible=value;const o=context.get({id:1,b2b:{showPallets:saved},b2bLayout:{}});assert.equal(o.showPallets,value);assert.equal(o.rowType,rowType);updates.push({rowType,saved,visible:value});}}
const fnStart=html.indexOf(' function normalizeRackPreviewV233('),fnEnd=html.indexOf(' function b2bOptions(',fnStart),nctx={window:{rafexManualPalletWeightsV398:()=>[]},copy:structuredClone};vm.createContext(nctx);vm.runInContext(html.slice(fnStart,fnEnd)+'\nglobalThis.normalize=normalizeRackPreviewV233;',nctx);assert.equal(nctx.normalize({showPallets:true},{b2b:{showPallets:false},b2bLayout:{rowCount:2}}).showPallets,false);
console.log('PASS',updates.length,'single/double row, stored/live visibility changes + sealed detail false preserved.');


}
