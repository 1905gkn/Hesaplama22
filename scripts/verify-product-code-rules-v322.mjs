import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {transform} from './product-codes-v322.mjs';
import {b2bTraverseProducts} from './rack-record-consistency.mjs';
const context={};vm.createContext(context);
vm.runInContext(fs.readFileSync(new URL('../client/product-code-rules-v322.js',import.meta.url),'utf8'),context);
const rules=context.rafexProductCodeRulesV322;
const barrier=(frameDepth,rowCount,rowGap)=>rules.codeFor('Bariyer koruma','','common',{b2bLayout:{frameDepth,rowCount,rowGap}});
assert.equal(barrier(900,1),'TBK0900');
assert.equal(barrier(1100,2,75),'CBK11000075');
assert.equal(barrier(900,2,200),'CBK09000200');
assert.equal(barrier(900,2),'');
assert.equal(rules.codeFor('Bariyer koruma','2.000 mm','common',null),'');
assert.equal(rules.codeFor('UAZ ayak koruma'),'UAKZ');
assert.equal(rules.split('12×110 · UAKS').code,'');
assert.equal(rules.split('UAKS').code,'UAKS');
assert.equal(rules.split('UAKZ · Bu raf tipine bağlı').code,'UAKZ');
assert.equal(rules.split('CBK09000200 · 2.000 mm').description,'2.000 mm');
const shuttleExtension={palW:1200,palD:800,systemType:'fifo',depth:16,railLength:14050,bays:5,levels:4};
assert.equal(rules.mekikStandardRailLength(16,'E','FIFO'),13850);
assert.equal(rules.mekikStandardRailLength(13,'A','FILO'),13750);
const [extension]=rules.mekikRailExtensionRows(shuttleExtension);
for(const systemType of [' FIFO ','FİFO','fıfo']){
  const imported={...shuttleExtension,systemType};
  assert.equal(rules.mekikRailExtensionRows(imported)[0].qty,20);
  assert.equal(rules.codeFor('Yatay çapraz seti','','mekik2',imported),'YCS16DEFIFO');
  assert.equal(rules.codeFor('Ray','2 mm kalınlık · H 150 mm · 16 derinlik','mekik2',imported),'MER16DE150FIFO200');
}
assert.equal(extension.qty,20);
assert.equal(rules.codeFor(extension.name,extension.spec,'mekik2'),'MRUP04150250');
assert.equal(rules.split('MRUP4 · 4 kat · 50 mm').code,'MRUP4');
assert.equal(rules.split('MRUP04150 · 4 kat · H 150 mm · 50 mm').code,'MRUP04150');
for(const railHeight of [150,170])for(const railThickness of [2,'2,5',3])for(let levels=1;levels<=15;levels++){
  const [row]=rules.mekikRailExtensionRows({...shuttleExtension,levels,railHeight,railThickness});
  const code='MRUP'+String(levels).padStart(2,'0')+railHeight+rules.thickness(railThickness);
  assert.equal(row.qty,20);
  assert.equal(rules.codeFor(row.name,row.spec,'mekik2'),code);
  assert.equal(rules.split(code+' · '+row.spec).code,code);
}
assert.equal(rules.mekikRailExtensionRows({...shuttleExtension,railLength:13850}).length,0);
assert.equal(rules.mekikRailExtensionRows({...shuttleExtension,railLength:13851})[0].qty,5);
assert.equal(rules.mekikRailExtensionRows({...shuttleExtension,levels:16}).length,0);
assert.equal(rules.codeFor('Kimyasal dübel','','mekik2'),'KIDM12120');
assert.equal(rules.split('KIDM12120 · ').code,'KIDM12120');
assert.equal(rules.split('KLDM12110 · ').code,'KLDM12110');
for(const [name,code] of [['Palet yastığı','PYL1200'],['Forklift stoperi','FS0600'],['Giriş konsolu','GKTHR'],['Arka stoper','ASSAC185']]){
  assert.equal(rules.codeFor(name,'','mekik2'),code);
  assert.equal(rules.codeFor(name,'','drive'),'');
  assert.equal(rules.split(code+' · ').code,code);
}
for(const [width,length,depth,mode,code] of [
  [1200,800,17,'fifo','YCS17DEFIFO'],
  [1000,1200,7,'FİLO','YCS7DAFILO'],
  [1200,1000,60,'filo','YCS60DAFILO'],
  [1200,900,17,'fifo','']
]){
  assert.equal(rules.codeFor('Yatay çapraz seti','','mekik2',{palW:width,palD:length,depth,systemType:mode}),code);
  if(code)assert.equal(rules.split(code+' · ').code,code);
}
for(const [input,result] of [[1.5,'150'],[2,'200'],['2,5','250'],[3,'300']])assert.equal(rules.thickness(input),result);
for(const [input,threshold,result] of [[4200,10000,'04200'],[10000,10000,'10000'],[600,1000,'0600'],[1000,1000,'1000']])assert.equal(rules.dimension(input,threshold),result);
assert.equal(rules.shim(90),'SIMK100090100');assert.equal(rules.shim(100),'SIMK100090100');
assert.equal(rules.shim(120),'SIMK120100');assert.equal(rules.shim(127),'SIMK12725016010');assert.equal(rules.shim(140),'SIM140100');
assert.equal(rules.weldedShoe(90),'APKHR090');assert.equal(rules.weldedShoe(140),'APKHR120240140');
assert.equal(rules.shim(80),'');assert.equal(rules.dimension(-1,1000),'');assert.equal(rules.thickness('unknown'),'');
assert.equal(rules.frame('HR100.80.2,0',4200,1100),'HR100042001100200');
assert.equal(rules.frame('HR090.80.2,5',10000,800),'HR090100000800250');
assert.equal(rules.ccBeam('CC150x50x1,50 ST52',3600),'CCT1503600150050150');
assert.equal(rules.ccBeam('CC80x50x1,50 ST37',600),'CCT0800600080050150');
assert.equal(rules.ccBeam('Kutu140x50x1,50 ST52',3600),'');
assert.equal(rules.frame('HR127.105.2,0',5000,750),'HR127105050000750200');
assert.equal(rules.codeFor('Ayak Profili','HR127.105.2,5 · L 10.050 mm'),'YDS10050375250');
assert.equal(rules.codeFor('Travers','950 mm · Kutu40.80.2,0 ST52'),'HRKT0950080040200');
assert.equal(rules.codeFor('Travers','Kutu80x40x2,0 ST52 · 950 mm','mr'),'MRKT0950080040200');
assert.equal(rules.codeFor('Travers','ST52 50×70×1,5 · 1.350 mm','drive'),'HRKT1350070050150');
assert.equal(rules.codeFor('Travers','80×40×1,5 ST52 · 1.350 mm','mekik2'),'MT1350080040150');
assert.equal(rules.codeFor('Travers','ST37 50×60×1,5 · 1.350 mm','mekik2'),'MT1350060050150');
assert.equal(rules.codeFor('Düz arabağ','1.100 mm','mekik2'),'MDAB1100K');
assert.equal(rules.split('MT1350080040150 · Travers').code,'MT1350080040150');
assert.equal(rules.split('MDAB1100K · 1.100 mm').code,'MDAB1100K');
assert.equal(rules.codeFor('ZS Travers','ZS35 · 2 mm · H 55 mm · L 550 mm'),'ZTmR350550200');
assert.equal(rules.codeFor('Toplama Katı Emniyet Pimi',''),'EPHR');
assert.equal(rules.split('EPHR').code,'EPHR');
assert.equal(rules.codeFor('Toplama Katı ZS Travers','ZS35 · 2 mm · L 550 mm'),'ZTHR350550200');
assert.equal(rules.codeFor('Tava','250 × 600 mm · 1,50 mm'),'TCC2500600150');
assert.equal(rules.codeFor('Tava','250 × 1.100 mm · 0,60 mm','mr'),'TZS2501100060');
assert.equal(rules.codeFor('Toplama katı tavası','250 × 1.100 mm · 0,60 mm'),'TZS2501100060');
assert.equal(rules.split('TZS2501100060 · Tava').code,'TZS2501100060');
const accessoryRack={footProfile:'HR100.80.2,0',b2bLayout:{sectionWidth:2700,frameDepth:1100}};
assert.equal(rules.codeFor('H Travers','Aksesuar','b2b',accessoryRack),'HTCC502700110080402');
assert.equal(rules.split('HTCC502700110080402 · H Travers').code,'HTCC502700110080402');
for(const [footType,family] of [[90,'090'],[100,'100'],[120,'120'],[127,'120'],[140,'120']]){
  const rack={footType,b2bLayout:{sectionWidth:1825,frameDepth:800}};
  assert.equal(rules.codeFor('H Travers','','b2b',rack),'HTCC501825080080402');
  assert.equal(rules.codeFor('Palet Dayama Profili','L 1.825 mm','b2b',rack),'PDP1825HR'+family);
  assert.equal(rules.codeFor('Palet Dayama L Parçası','','b2b',rack),'LPHR'+family);
}
assert.equal(rules.split('PDP1825HR120 · L 1.825 mm').code,'PDP1825HR120');
const euro={palW:1200,palD:800},american={palW:1200,palD:1000};
for(const [pallet,type] of [[euro,'E'],[american,'A']])for(const systemType of ['fifo','filo'])for(const height of [150,170])for(const gauge of [2,2.5,3])for(let depth=5;depth<=30;depth++){
 const spec=gauge+' mm kalınlık · H '+height+' mm · L 4.350 mm · '+depth+' derinlik';
 const code='MER'+depth+'D'+type+height+systemType.toUpperCase()+gauge*100;
 assert.equal(rules.codeFor('Ray',spec,'mekik2',{...pallet,systemType}),code);
 assert.equal(rules.split(code+' · '+spec).code,code);
}
assert.equal(rules.codeFor('Ray','2 mm kalınlık · H 150 mm · 4 derinlik','mekik2',euro),'');
assert.equal(rules.codeFor('Ray','2,5 mm kalınlık · H 150 mm · L 9.600 mm · 9 derinlik','drive',american),'DR09A250');
assert.equal(rules.codeFor('Ray','2 mm kalınlık · L 2.710 mm · 3 derinlik','drive',euro),'DR03E200');
assert.equal(rules.codeFor('Ray','L 2.710 mm · 3 derinlik','mekik2',euro),'');
assert.equal(rules.driveRail(2,euro,2),'DR02E200');
assert.equal(rules.driveRail(15,american,3),'DR15A300');
assert.equal(rules.driveRail(15,euro,'2,5'),'DR15E250');
assert.equal(rules.driveRail(5,euro,1.5),'');
assert.equal(rules.codeFor('Derinliğine profil','5 derinlik','drive',euro),'DPRE05');
assert.equal(rules.codeFor('Derinliğine profil','5 derinlik','drive',american),'DPRA05');
assert.equal(rules.codeFor('Kılavuz rayı','5 derinlik','drive',euro),'KR05DEST');
assert.equal(rules.codeFor('Kılavuz rayı','5 derinlik','drive',american),'KR05DAST');
assert.equal(rules.codeFor('Kılavuz rayı','5 derinlik','mekik2',american),'');
assert.equal(rules.split('KR05DAST · 5 derinlik').code,'KR05DAST');
assert.equal(rules.codeFor('Derinliğine profil','5 derinlik','mekik2',euro),'');
assert.equal(rules.driveRail(16,american,2),'');
assert.equal(rules.driveRail(3,{...euro,palW:1300},2),'');
assert.equal(rules.split('DP9DA10250200 · Ray').code,'DP9DA10250200');
assert.equal(rules.codeFor('Üst bağlantı traversi','1.350 mm','drive'),'UTTC901350200H');
assert.equal(rules.codeFor('Üst travers','1350 mm','drive'),'UTTC901350200H');
assert.equal(rules.codeFor('Üst bağlantı traversi','1.350 mm','mekik2'),'');
assert.equal(rules.codeFor('Üst travers','0 mm','drive'),'');
assert.equal(rules.split('UTTC901350200H · 1.350 mm').code,'UTTC901350200H');
assert.equal(rules.codeFor('Palet dayama traversi','1.350 mm','drive'),'PDTDH1350');
assert.equal(rules.codeFor('Palet dayama traversi','1.350 mm','mekik2'),'');
assert.equal(rules.split('PDTDH1350 · 1.350 mm').code,'PDTDH1350');
assert.equal(rules.codeFor('Tek yönlü konsol','','drive'),'TYKHR120');
assert.equal(rules.codeFor('Tek yönlü konsol','','mekik2'),'');
assert.equal(rules.split('TYKHR120 · ').code,'TYKHR120');
for(const [width,field] of [[90,'090'],[100,'100'],[120,'120'],[127,'127'],[140,'140']]){
  assert.equal(rules.codeFor('Deprem çaprazı','3 kat','drive',{footType:width}),'ACSKZ3'+field+'150');
}
assert.equal(rules.codeFor('Deprem çaprazı','10 kat','drive',{footProfile:'HR127.105.2,5'}),'ACSKZ10127150');
assert.equal(rules.codeFor('Deprem çaprazı','3 kat','mekik2',{footType:120}),'');
assert.equal(rules.codeFor('Deprem çaprazı','3 kat','drive',{footType:110}),'');
assert.equal(rules.split('ACSKZ3120150 · 3 kat').code,'ACSKZ3120150');
assert.equal(rules.codeFor('Deprem çaprazı','4 kat','drive',{footType:120}),'ACSKZ4120150');
assert.equal(rules.codeFor('Deprem çaprazı profili','','drive'),'ACP2500040060200E');
assert.equal(rules.codeFor('Deprem çaprazı profili','','mekik2'),'');
assert.equal(rules.split('ACP2500040060200E · ').code,'ACP2500040060200E');
assert.equal(rules.codeFor('ARKA ÇAPRAZ PROFİL L=3000','','drive'),'ACP3000');
assert.equal(rules.codeFor('L PARÇASI','','drive',{footType:90}),'LPHR090');
assert.equal(rules.codeFor('L PARÇASI','','drive',{footProfile:'HR120.80.2,0'}),'LPHR120');
assert.equal(rules.split('LPHR090 · ').code,'LPHR090');
assert.equal(rules.codeFor('ARKA ÇAPRAZ PROFİL L=3000','','mekik2'),'');
assert.equal(rules.split('ACP3000 · ').code,'ACP3000');
assert.equal(rules.codeFor('Düz arabağ','200 × 200 mm · galvaniz'),'DAB900200');
assert.equal(rules.codeFor('Düz arabağ','1.000 × 200 mm · galvaniz'),'DAB901000');
vm.runInContext(fs.readFileSync(new URL('./project-products-v372.js',import.meta.url),'utf8'),context);
const snapshot=context.rafexProjectProductsV372.snapshot([
  {name:'Tava',spec:'TCC2500600150 · 250 × 600 mm · 1,50 mm',qty:2},
  {name:'Tava',spec:'TZS2501100060 · 250 × 1.100 mm · 0,60 mm',qty:3},
  {name:'Travers',spec:'HRKT0950080040200 · 950 mm',qty:4},
  {name:'Ray',spec:'DR09A250 · 2,5 mm kalınlık · L 9.600 mm · 9 derinlik',qty:6},
  {name:'Derinliğine profil',spec:'DPRE05 · 5 derinlik',qty:6},
  {name:'Kılavuz rayı',spec:'KR05DEST · 5 derinlik',qty:6},
  {name:'Üst bağlantı traversi',spec:'UTTC901350200H · 1.350 mm',qty:2},
  {name:'Palet dayama traversi',spec:'PDTDH1350 · 1.350 mm',qty:12},
  {name:'Tek yönlü konsol',spec:'TYKHR120 · ',qty:20},
  {name:'Deprem çaprazı',spec:'ACSKZ3120150 · 3 kat',qty:2},
  {name:'Deprem çaprazı profili',spec:'ACP2500040060200E · ',qty:24},
  {name:'ARKA ÇAPRAZ PROFİL L=3000',spec:'ACP3000 · ',qty:8},
  {name:'L PARÇASI HR090',spec:'LPHR090 · ',qty:16}
]);
assert.equal(JSON.stringify(snapshot.products.map(p=>[p.code,p.quantity])),JSON.stringify([['TCC2500600150',2],['TZS2501100060',3],['HRKT0950080040200',4],['DR09A250',6],['DPRE05',6],['KR05DEST',6],['UTTC901350200H',2],['PDTDH1350',12],['TYKHR120',20],['ACSKZ3120150',2],['ACP2500040060200E',24],['ACP3000',8],['LPHR090',16]]));
if(process.argv[2]){
  const original=fs.readFileSync(process.argv[2],'utf8'),html=transform(original);
  assert.equal(transform(html),html);
  for(const match of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g))new vm.Script(match[1]);
  function inventory(source){
    const begin=source.indexOf('  function rows(targetSystem){'),end=source.indexOf('  function inventoryPdfPages(',begin);
    assert(begin>0&&end>begin);
    const racks=[90,100,120,127,140].map((width,index)=>({id:index+1,rafexSystem:'b2b',footProfile:'HR'+width+'.80.2,0',sideUprightHeight:4200,levels:3,b2bLayout:{rowCount:2,sectionWidth:3600,frameDepth:1100},b2b:{traverseType:'CC150x50x1,50 ST52'}}));
    const env={window:{rafexProductCodeRulesV322:rules,rafexSharedFramesV255:{stations:()=>new Map(racks.map(r=>[r.id,Array.from({length:4},()=>({product:{profile:r.footProfile,height:4200,depth:1100}}))]))}},m2LayoutState:{racks},racks:()=>racks,rackSystem:r=>r.rafexSystem,n:v=>Math.max(0,Math.round(Number(v)||0)),textNumber:v=>Number(v).toLocaleString('tr-TR'),sharedRows:()=>0,m2B2BEffectiveFootHeight:r=>r.sideUprightHeight,m2B2BFootDepth:r=>r.b2bLayout.frameDepth,m2B2BVisibleTraverseLevels:r=>r.levels,b2bStraightTiePlan:()=>({count:2,length:200,width:200}),b2bAccessoryRows:()=>[]};
    env.window.rafexB2BDetailOptionsV117=r=>({levels:r.levels});
    env.window.rafexPhysicalLevelsV121=o=>Array.from({length:o.levels},(_,index)=>({index}));
    env.rafexB2BTraverseProducts=b2bTraverseProducts;
    env.productOrder=()=>0;
    vm.createContext(env);vm.runInContext(source.slice(begin,end)+'\nresult=rows("b2b");',env);return Array.from(env.result);
  }
  const before=inventory(original),after=inventory(html);
  const totals=rows=>Object.fromEntries(rows.reduce((map,r)=>map.set(r.name,(map.get(r.name)||0)+r.qty),new Map()));
  assert.deepEqual(totals(after),totals(before));
  assert.equal(after.filter(r=>r.name==='Ayak pabucu').length,5);
  assert.equal(after.filter(r=>r.name==='Şim').length,5);
  assert(after.some(r=>r.spec.startsWith('SIMK12725016010 ·')));
  assert(after.some(r=>r.spec.startsWith('APKHR120240140 ·')));
  assert(after.some(r=>r.spec.startsWith('CCT1503600150050150 ·')));
  assert(html.includes('class="rafex-product-code"'));
}
console.log('PASS v322: confirmed frame/CC codes, dimension boundaries, profile-specific shoes/shims, unchanged inventory quantities and inline syntax.');

