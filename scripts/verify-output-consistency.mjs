import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const html=fs.readFileSync(process.argv[2]||'dist/workspace.html','utf8');
const start=html.indexOf('function checkOutputPlan(');
assert(start>0);
const racks=[{id:1},{id:2}], source={id:'m2LayoutSvg'};
const context=vm.createContext({window:{__rafexManualOutputBuild:true},m2LayoutState:{racks}});
vm.runInContext(html.slice(start,html.indexOf('(()=>{const clone=',start)),context);
const plan=(ids,light=false)=>({querySelectorAll:()=>ids.map(id=>({getAttribute:()=>String(id),hasAttribute:()=>light}))});
const old=plan([1,2]);
assert.equal(context.checkOutputPlan(source,old),old);
racks.push({id:3});
for(const invalid of [old,plan([1,2,2]),plan([1,2,4]),plan([1,2,3],true)]){
  assert.throws(()=>context.checkOutputPlan(source,invalid),/eşleşmiyor/);
}
context.checkOutputPlan(source,plan([3,2,1]));
assert(!html.includes('lastInventorySignature'));
assert(html.includes('pending.captureSignature===signature'));

// Corporate sections use their own viewer. Other output modes still need
// the legacy front/side captures and combined variants.
const beginViews=html.indexOf('async function ensureReportViews() {');
const endViews=html.indexOf('\n  }',beginViews);
assert(beginViews>=0&&endViews>beginViews);
const captured=[];
const views=vm.createContext({
  window:{__rafexManualOutputBuild:true,rafexRenderSelectedB2BSections(){}},
  document:{getElementById:id=>id==='m2ReportType'?{value:views.mode}:null},
  reportCards:()=>[{card:'K'},{card:'K'},{card:'L'}],cardKey:card=>card,
  captureDrawing:key=>captured.push(key),captureCombinedVariants:()=>captured.push('combined'),
  captureCorporateCombinedVariants:()=>captured.push('corporate'),applyCachedViews:()=>captured.push('apply')
});
vm.runInContext(html.slice(beginViews,endViews+4),views);
for(const [mode,manual,hasRenderer,skip] of [
  ['corporate',true,true,true],['summary',true,true,false],
  ['corporate',false,true,false],['corporate',true,false,false]
]){
  views.mode=mode;
  views.window.__rafexManualOutputBuild=manual;
  if(!hasRenderer)delete views.window.rafexRenderSelectedB2BSections;
  captured.length=0;
  await views.ensureReportViews();
  assert.deepEqual(captured,skip?[]:['K','L','combined','corporate','apply']);
}

const host={dataset:{},classList:{remove(){}},innerHTML:''};
let modules=1,revision=0,calls=0;
const inventory=html.indexOf('let previousInventoryInputs=null');
assert(inventory>0);
const state=vm.createContext({
  window:{rafexRegionSectionsV179:()=>{calls++;return [String(4*modules)];}},
  document:{getElementById:()=>host},m2InventoryInputs:()=>[revision],
  m2SameInventoryInputs:(a,b)=>a?.[0]===b[0],cleanup(){},inventoryWarnings:null
});
vm.runInContext(html.slice(inventory,html.indexOf('function schedule(',inventory)),state);
for(modules of [1,3,5]){
  revision++;
  state.render();state.render();
  assert(host.innerHTML.endsWith('>'+4*modules));
}
assert.equal(calls,3);

let notify,flush,count=0;
const ui=vm.createContext({window:{},document:{body:{}},requestAnimationFrame(fn){flush=fn;return 1;},
  MutationObserver:class{constructor(fn){notify=fn}observe(){}}
});
vm.runInContext(fs.readFileSync('client/ui-refresh-v321.js','utf8'),ui);
ui.window.rafexObserveUIV321(records=>{count+=records.length});
const target={nodeType:1,isConnected:true,closest:s=>s.startsWith('#page')};
notify(Array(180000).fill({target}));
flush();
assert.equal(count,180000);
console.log('Output plan, inventory revision and large UI batch passed');
