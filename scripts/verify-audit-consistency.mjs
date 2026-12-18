import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {BoxGeometry} from 'three';
import {layoutSnapshot} from '../client/layout-3d-data.mjs';
import {rackParts} from '../client/layout-3d-geometry.mjs';
import {driveStepped} from '../client/drive-stepped.mjs';
import {mekikStepped} from '../client/mekik-stepped.mjs';
import {loadPreparedAccessories} from '../client/layout-3d-prepared-cache.mjs';
import {summarizeCrmOffers,readCrmAssignments,crmWeeklyReport} from './crm-work-api.mjs';
import {aggregateCrmOffers} from './crm-offers.mjs';

const portal=process.argv[2]?fs.readFileSync(process.argv[2],'utf8'):'';
const ctx=vm.createContext({window:{},rafexCollectionOnlyRack:r=>r});
if(portal){
 const i=portal.indexOf('function rafexIsMrShelf('),j=portal.indexOf('\n}',portal.indexOf('function rafexPalletCapacityBaseV504',i));
 assert(i>0&&j>i);
 vm.runInContext(portal.slice(i,j+2),ctx);
 assert(portal.includes('inventoryParents??=new Map('));
 assert(portal.includes("String(rack&&rack.systemType||'fifo').trim().replace(/[İı]/g,'i').toLowerCase()"));
}else vm.runInContext(fs.readFileSync('client/pallet-capacity.js','utf8'),ctx);
// 128 has 9 single and 36 double six-level MR racks alongside 1,680 B2B pallets.
const mr=(rowCount)=>({b2b:{mr:true},b2bLayout:{rowCount,palletCount:1},levels:6});
const b2b=(rowCount)=>({b2b:{},b2bLayout:{rowCount,palletCount:3},levels:8});
const mixed=[...Array(9).fill(mr(1)),...Array(36).fill(mr(2)),...Array(14).fill(b2b(1)),...Array(28).fill(b2b(2))];
assert.equal(mixed.reduce((sum,r)=>sum+ctx.rafexPalletCapacity(r),0),1680);
for(const tag of [{rafexSystem:'mr'},{systemType:'mr'},{rackDetail:{system:'mr'}},{plan:{mr:true}},{b2bLayout:{palletType:'mr',palletCount:1,rowCount:2}}]){
 const old={bays:2,levels:6,depth:2,palletHeight:1200,...tag};
 assert.equal(ctx.rafexPalletCapacity(old),0);
 assert.equal(ctx.rafexPalletReportTypes([{drawing:old},{drawing:b2b(1)}]).length,1);
}
assert.equal(ctx.rafexPalletReportTypes([{__rafexSystem:'mr',drawing:{palletHeight:900}}]).length,0);
const rack={levels:2,b2bLayout:{rowCount:1,palletCount:3},b2b:{manualLevelSpecs:[{palletHeight:0}]}};
const drawn=()=>rackParts(layoutSnapshot({racks:[{id:1,x:0,y:0,widthMm:2900,depthMm:1100,...rack}]}).racks[0]).filter(p=>p.kind==='load').length;
assert.equal(ctx.rafexPalletCapacity(rack),3);
assert.equal(drawn(),3);
rack.b2bLayout.rowCount=2;
assert.equal(ctx.rafexPalletCapacity(rack),6);
assert.equal(drawn(),6);
rack.b2b.firstPalletPosition='traverse';
assert.equal(ctx.rafexPalletCapacity(rack),12);
assert.equal(drawn(),12);
rack.b2bLayout.rowCount=1;
rack.b2b={customLevels:[]};
rack.b2bViewerOptions={palletHeights:[0,1200],firstPalletPosition:'ground'};
assert.equal(drawn(),3);
assert.equal(ctx.rafexPalletCapacity(rack),3);
rack.b2bViewerOptions.firstPalletPosition='traverse';
assert.equal(drawn(),6);
assert.equal(ctx.rafexPalletCapacity(rack),6);
rack.b2bLayout.rowCount=2;
assert.equal(ctx.rafexPalletCapacity({...rack,b2b:{}}),12);

const deep={bays:2,levels:3,depth:10,palW:1200,palD:800,footType:100,totalWidth:2800,
 railLength:8750,depthMm:8750,railHeight:150,palletWeight:1000,palletHeight:1200,firstRailHeight:430,levelH:1580,
 sideUprightHeight:5900,palletPositions:[0,1000,1850,2700,3550,4400,5250,6100,6950,7950],
 plan:{feet:Array(5).fill(1100),braces:Array(4).fill(800)}};
const drive=railThickness=>driveStepped({...deep,rafexSystem:'drive',driveCustomizationV521:{},railThickness}).rows.filter(r=>r.name==='Ray');
assert(drive(2).length);
assert.deepEqual(drive('2,0'),drive(2));
assert.notDeepEqual(drive('2,0'),drive(2.5));
const shuttle=systemType=>mekikStepped({...deep,rafexSystem:'mekik2',mekikCustomizationV514:{},systemType}).rows;
assert.deepEqual(shuttle('FIFO'),shuttle('fifo'));
assert.notDeepEqual(shuttle('FIFO'),shuttle('filo'));

const same={TeklifBimno:15,ToplamKG:'20.000,00'};
const summary=summarizeCrmOffers([same,same]);
assert.equal(summary.count,1);
assert.equal(summary.totalKg,20000);
assert.equal(aggregateCrmOffers([...summary.offers,...summary.offers]).totalKg,20000);
const conflict=summarizeCrmOffers([same,{...same,ToplamKG:300},same]);
assert.equal(conflict.conflicts,1);
assert.equal(conflict.totalKg,null);
assert.equal(summarizeCrmOffers([{ToplamKG:2},{ToplamKG:3}]).totalKg,5);
const jobs=readCrmAssignments(['17.12.2026 11:00:00','2026-12-17T08:00:00Z','2026-02-30T10:00:00'].map((KayıtTarihi,i)=>({CRMNo:i+1,KayıtTarihi,Atanan1:'test'})));
assert.equal(jobs[0].assignedAt,jobs[1].assignedAt);
const [account]=crmWeeklyReport(jobs,[{id:1,assignees:['test']}],1,Date.parse('2026-12-17T10:00:00Z'));
assert.equal(account.undated,1);
assert.equal(account.weeks[0].received,2);

let builds=0;
const resolve=async()=>({layoutAccessoryGeometry(opts){
 builds++;
 return [{geometry:new BoxGeometry(1,opts.height,1),color:'#aa9922',roughness:.6,metalness:.3}];
}});
const large=Array.from({length:1216},(_,id)=>({system:'mr',id,x:id,metadata:'x'.repeat(480),nativeOptions:{height:2}}));
const [a,b]=await Promise.all([loadPreparedAccessories(large,{},resolve),loadPreparedAccessories(large,{},resolve)]);
assert.equal(builds,1);
assert.equal(a.get('1'),a.get('1215'));
assert.notEqual(a.get('1')[0].geometry,b.get('1')[0].geometry);
large[1].x=500;
await loadPreparedAccessories(large,{},resolve);
assert.equal(builds,1);
large[1].nativeOptions.height=3;
await loadPreparedAccessories(large,{},resolve);
assert.equal(builds,2);
console.log('PASS inventory, ground slots, shuttle flow, rail gauge, CRM and 1216-rack CAD cache.');
