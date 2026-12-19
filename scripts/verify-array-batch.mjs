import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const html=fs.readFileSync(process.argv[2]||'dist/index.html','utf8');
const start=html.indexOf('/* rack-array-v243 */'),end=html.indexOf('</script>',start);
assert(start>=0&&end>start);
const bounds=r=>({left:r.x,right:r.x+r.w,top:r.y,bottom:r.y+r.h});
const env={
 window:{},document:{addEventListener(){},querySelector:()=>null},
 m2ClearAllSelections(){},m2CommitMultiSelection(){},
 m2GapBoundsV346:bounds,m2SymbolBounds:bounds
};
vm.runInNewContext(html.slice(start,end),env);
const plan=env.window.rafexArrayPlanV243;
let serializations=0;
const racks=Array.from({length:18},(_,i)=>({
 id:i+1,x:i*32,y:0,w:32,h:20,joinGroup:'a',sharedFootWith:i||null,sharedFootSide:i?'left':null,
 b2b:{manualLevelSpecs:[{palletWeight:1000}],toJSON(){serializations++;return {manualLevelSpecs:this.manualLevelSpecs}}},
 seismicBraces:i<2?[{id:30,rackIds:[1,2]}]:[]
}));
const symbols=[{id:31,type:'barrier',rackId:1,tunnelRackId:2,x:1,y:3,w:3,h:4}];
const notes=[{id:32,text:'A',size:4,x:6,y:8}];
const result=plan(racks,'down',5,100,1,racks,symbols,[],notes,notes);
assert.equal(serializations,18,'Read each source once for 100 repetitions');
assert.equal(result.racks.length,1800);
assert.equal(result.symbols.length,100);
assert.equal(result.notes.length,100);
assert.equal(new Set(result.racks.map(r=>r.joinGroup)).size,100);
assert.equal(new Set([...result.racks,...result.symbols,...result.notes].map(o=>o.id)).size,2000);
for(let i=0;i<100;i++){
 const a=result.racks[i*18],b=result.racks[i*18+1];
 assert.equal(a.y,25*(i+1));
 assert.equal(b.sharedFootWith,a.id);
 assert.equal(a.seismicBraces[0].id,b.seismicBraces[0].id);
 assert.deepEqual([...b.seismicBraces[0].rackIds],[a.id,b.id]);
 assert.equal(result.symbols[i].rackId,a.id);
 assert.equal(result.symbols[i].tunnelRackId,b.id);
}
result.racks[0].b2b.manualLevelSpecs[0].palletWeight=800;
for(const r of [racks[0],result.racks[18]])assert.equal(r.b2b.manualLevelSpecs[0].palletWeight,1000);
assert.throws(()=>plan(racks,'down',5,100,1,racks,symbols,[],notes.concat(notes),notes),/2.000/);
console.log('PASS array of 2,000 items, one serialization per source, independent levels, ties, braces, attached barriers, notes and limit.');
