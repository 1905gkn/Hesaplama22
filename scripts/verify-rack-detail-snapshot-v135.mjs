import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {sealDetail,readDetail,detailSignature} from './rack-detail-snapshot-v135.mjs';
import {planDetail} from './plan-detail-v143.mjs';
const file=process.argv[2]||'dist/server/index.js',source=fs.readFileSync(file,'utf8');
const html=Buffer.from(source.match(/const\s+HTML_BASE64\s*=\s*["']([A-Za-z0-9+/=]+)/)[1],'base64').toString();
for(const m of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g))if(m[1].trim()&&!m[0].includes('type="module"')&&!m[0].includes('application/json'))new vm.Script(m[1]);
const context=vm.createContext({window:{},document:{addEventListener:()=>{},getElementById:()=>null},console});
vm.runInContext(html.match(/<script data-rafex-rack-detail="v135">([\s\S]*?)<\/script>/)[1],context);
const fixtures={b2b:{b2b:{levels:7,traverseType:'CC200',dimensionTextScale:1.3}},mr:{b2b:{mr:true,levels:4,dimensionScale:.8}},konsol:{konsol:{count:5,arm:1200,levels:4}},drive:{rafexSystem:'drive',levels:4,plan:{feet:[8000]}},mekik2:{rafexSystem:'mekik2',levels:4,plan:{feet:[7000]}}};
const rendered={b2b:{levels:7,footHeight:12000,traverseHeight:200,dimensionLabelScale:1.3,traverseBottoms:[200,1800,3400,5000,6600,8200,9800]},mr:{levels:4,uprightHeight:4600,dimensionScale:.8,rowCount:2,rowGap:0},konsol:{uprightCount:5,height:6500,armLength:1200,doubleSided:true,loadType:'pipe'}};
context.window.RafexB2BViewer={getSavedDetail:()=>rendered.b2b};
context.window.RafexMRViewer={getSavedDetail:()=>rendered.mr};
context.window.RafexKonsolViewer={getSavedDetail:()=>rendered.konsol};
context.window.rafexPlanDetailV143=planDetail;
context.m2ReportElevationSvg=()=>{throw Error('The renderer must not run to create a saved snapshot.');};
for(const [system,fixture] of Object.entries(fixtures)){
  const before=JSON.stringify(fixture);
  const options=context.window.rafexPrepareRackSaveV135('/api/rack-types',{method:'POST',body:JSON.stringify({drawing:fixture})});
  const saved=JSON.parse(options.body).drawing;
  assert(saved.rackDetail,'save request must include persistent detail for '+system);
  assert.equal(saved.rackDetail.system,system);
  assert.equal(JSON.stringify(fixture),before);
  const copy=JSON.parse(JSON.stringify(saved));copy.x=100;copy.angle=90;copy.blockName='Changed';
  assert.deepEqual(readDetail(copy,system),readDetail(saved,system),'placement/name must not alter '+system);
  if(rendered[system])assert.deepEqual(readDetail(saved,system),rendered[system],'save must capture rendered '+system);
  context.window.rafexUseCopiedDetailV135(saved);
  assert.deepEqual(JSON.parse(JSON.stringify(context.window.rafexCopiedDetailV135(system))),readDetail(saved,system));
  const isolated=readDetail(copy,system);isolated.levels=999;
  assert.notEqual(readDetail(saved,system).levels,999);
  copy.levels=100;assert.equal(readDetail(copy,system),null,'technical edits must invalidate '+system);
  const resealed=sealDetail(copy,{[system]:{levels:100}});assert.equal(readDetail(resealed,system).levels,100);
  assert.notEqual(detailSignature(copy),detailSignature(saved));
}
const legacyElevation='<svg viewBox="0 0 100 50"><title>Eski yan görünüş</title></svg>';
const drawing=fixtures.drive;
const plan={...planDetail(drawing),footFinish:'#004f7c',lanePositions547:[[200]]};
const legacy=sealDetail(drawing,{drive:drawing,top:plan});
Object.assign(legacy.rackDetail.views,{front:legacyElevation,side:legacyElevation});
for(const kind of ['front','side']){
  assert.equal(readDetail(legacy,kind),null,'legacy markup must reach the existing redraw fallback');
  assert.equal(context.window.rafexReadRackDetailV135(legacy,kind),null,'the production browser runtime must ignore legacy markup');
}
assert.deepEqual(readDetail(legacy,'top'),plan,'validated top geometry preserves footprint, finishes, and lane positions');
const resaved=context.window.rafexSealRackDetailV135(legacy);
assert(!Object.hasOwn(resaved.rackDetail.views,'front'));
assert(!Object.hasOwn(resaved.rackDetail.views,'side'));
assert.equal(legacy.rackDetail.views.side,legacyElevation,'resaving must not mutate the source');
for(const bad of [
  {...plan,width:'unknown'},
  {...plan,positions:['unknown']},
  {...plan,sequence:[{kind:'feet',y:0,length:'unknown'}]},
  {...plan,lanePositions547:[['unknown']]},
  {...plan,footFinish:'unknown'},
]){
  const invalid=sealDetail(drawing,{drive:drawing,top:bad});
  assert.equal(context.window.rafexReadRackDetailV135(invalid,'top'),null,'invalid top geometry must reach the existing redraw fallback');
}
assert(html.includes('rackDetail:source.rackDetail?'),'floor insertion must preserve detail');
assert(html.includes('rack.rackDetail=drawing.rackDetail?'),'all-system insertion must preserve detail');
assert(html.includes("rafexReadRackDetailV135?.(d,'b2b')"));
assert(html.includes("rafexReadRackDetailV135?.(d,'mr')"));
assert(html.includes("rafexReadRackDetailV135?.(d,'konsol')"));
assert(html.includes('rafexReadRackDetailV135?.(drawing,mode)'));
console.log('PASS v135: saved details, redraw fallback for legacy elevations, top geometry validation, copy, placement, and inline syntax verified.');
