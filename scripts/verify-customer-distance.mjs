import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
import {customerRackDistance,customerWallDistance,savedCustomerMeasures} from '../client/customer-distance.mjs';
const rack=(id,x,z=0,angle=0)=>({id,name:id,x,z,angle,system:'mr',width:2,depth:1,height:3,levels:2,foot:.06,beam:.07,modules:1,floors:[.2,1.2],palletHeights:[1,1],accessories:[]});
const data={racks:[rack('A',0),rack('B',5)],gapBasis:'Raftan rafa',visibleClearances:[],clearancesByRack:{A:[{key:'wall:A:left',kind:'wall',label:'999 mm',a:[-2,.12,0],b:[-1,.12,0]}]}};
const source=JSON.stringify(data);assert.deepEqual(savedCustomerMeasures(data),[],'Never show automatically computed clearances');
assert.equal(customerRackDistance(data,'A','B').mm,3000);assert.equal(customerRackDistance(data,'B','A').mm,3000);assert.equal(customerRackDistance(data,'A','A'),null);
data.racks[1]=rack('B',5,0,Math.PI/2);assert.equal(customerRackDistance(data,'A','B').mm,3500);
data.racks[1]=rack('B',3,2);assert.equal(customerRackDistance(data,'A','B').mm,1414);
data.racks[1]=rack('B',0);assert.equal(customerRackDistance(data,'A','B').mm,0);
const b2b={...rack('A',0),system:'b2b',rows:2,rowGap:.2,frameDepth:1.1,depth:2.4,palletDepth:1.2,palletWidth:.8,pallets:2,frameHeights:[],beamYs:[null,1.1],collectionFloors:[]};
const double={racks:[b2b,{...structuredClone(b2b),id:'B',z:5}],gapBasis:'Raftan rafa'};assert.equal(customerRackDistance(double,'A','B').mm,2600);
double.gapBasis='Paletten palete';assert.equal(customerRackDistance(double,'A','B').mm,2500);
const saved={key:'pair:A:B',kind:'pair',rackIds:['A','B'],mm:2222,label:'2.222 mm',a:[0,.12,0],b:[2.222,.12,0]};double.clearancesByRack={A:[saved]};assert.equal(customerRackDistance(double,'A','B').mm,2222,'Keep original plan measurement formula when available');assert.deepEqual(savedCustomerMeasures(double),[]);
double.visibleClearances=[saved];assert.equal(savedCustomerMeasures(double).length,1);assert.equal(JSON.stringify(saved).includes('requested'),false);
assert.equal(JSON.parse(source).racks[1].x,5);
const wallData={...double,wallSegments:[{a:{x:-10,z:5},b:{x:10,z:5}}],points:[],symbols:[]};
assert.equal(customerWallDistance(wallData,'A',0,'Raftan rafa').mm,3680);
assert.equal(customerWallDistance(wallData,'A',0,'Paletten palete').mm,3630);
assert.equal(customerWallDistance(wallData,'missing',0),null);
assert.equal(customerWallDistance(wallData,'A',999),null);
assert.equal(customerRackDistance(double,'A','B','Raftan rafa').mm,2600,'Explicit frame basis bypasses saved pallet relation');
const savedPair={...saved,rackIds:['B','A'],mm:2500,label:'2.500 mm',a:[0,.12,1.25],b:[0,.12,3.75]};
const free={...saved,key:'manual',kind:'saved',label:'7.500 mm'};
const front={...double,visibleClearances:[savedPair,free],gapBasis:'Paletten palete'};
const frame=savedCustomerMeasures(front,'Raftan rafa');
assert.equal(frame[0].mm,2600);assert.equal(frame[0].label,'2.600 mm');
assert(Math.abs(frame[0].a[2]-1.2)<1e-8&&Math.abs(frame[0].b[2]-3.8)<1e-8);
assert.equal(frame[1],free,'Manual marks are basis independent');
assert.equal(savedCustomerMeasures(front,'Paletten palete')[0],savedPair);
assert.equal(customerRackDistance(front,'A','B','Raftan rafa').mm,2600,'A picked pair follows the same basis');

const wide={...b2b,width:2.88,pallets:3};
const sideBySide={racks:[wide,{...wide,id:'B',x:4}]};
assert.equal(customerRackDistance(sideBySide,'A','B','Paletten palete').mm,1120,'Like the plan, a lateral gap uses the full shelf width');
assert.equal(customerRackDistance(sideBySide,'A','B','Raftan rafa').mm,1120);
const skew={racks:[{...b2b,planMeasureBounds:{pallet:[-.5,.5,0,1.2],frame:[-.5,.5,.05,1.15]}}],gapBasis:'Paletten palete',
 wallSegments:[{a:{x:-2,z:0},b:{x:-1,z:2}}],
 visibleClearances:[{key:'area:wall:A:left',kind:'wall',rackIds:['A'],mm:900,label:'900 mm',a:[-1.4,.12,1.2],b:[-.5,.12,1.2]}]};
const adjusted=savedCustomerMeasures(skew,'Raftan rafa')[0];
assert.equal(adjusted.mm,925,'Compute the nearest point on a skew wall over the new shelf depth');
assert.equal(adjusted.a[2],1.15);

const viewerSource=fs.readFileSync(new URL('../client/layout-3d.entry.js',import.meta.url),'utf8');
const begin=viewerSource.indexOf(' function refreshRequestedMeasure('),end=viewerSource.indexOf(' const raycaster=',begin);
assert(begin>=0&&end>begin);
const viewer=vm.createContext({data:front,customerRackDistance,customerWallDistance,dimensions(){},notifyMeasure(message,result){viewer.display=result;},
 measureFrame:false,measureMode:false,measuredPair:['A','B'],requestedMeasure:savedPair,renderer:{domElement:{style:{}}},
 measureBasis(){return viewer.measureFrame?'Raftan rafa':'Paletten palete';}});
vm.runInContext(viewerSource.slice(begin,end),viewer);
viewer.setMeasureFrame(true);assert.equal(viewer.display.mm,2600);
viewer.setMeasureFrame(false);assert.equal(viewer.display.mm,2500);
assert.deepEqual(viewer.measuredPair,['A','B'],'The selected pair stays active through a basis change');
const page=fs.readFileSync(new URL('./customer-view-page.mjs',import.meta.url),'utf8'),runtime=fs.readFileSync(new URL('../client/customer-view.entry.js',import.meta.url),'utf8');assert.ok(page.includes('Arasını Hesapla'));assert.ok(!page.includes('id="wallGaps"'));assert.ok(!page.includes('id="gaps"'));assert.ok(runtime.includes('savedMeasuresOnly:true'));assert.ok(!runtime.includes('const all=new Map(Object.values(data.clearancesByRack'));
console.log('PASS: saved-only dimensions; same/reversed/rotated/diagonal/overlapping racks; double-row frame vs pallet gap; original plan relations; read-only measurement UI');


