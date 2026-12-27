import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {transform,installForeignProjectCopy} from './foreign-project-copy.mjs';
import {independentProject} from './independent-project-v133.mjs';
const html=transform(fs.readFileSync(process.argv[2]||'local-review/rack-record.html','utf8'));
assert.equal(transform(html),html);
const saveCode=html.slice(html.indexOf('      async function m2SaveProject() {'),html.indexOf('      /* pallet-variant-label-v305 */'));
assert(saveCode.includes('foreignCopy'));
for(const scenario of ['foreign','super-foreign','own','new','failed','retry','cancelled-open']){
  const calls=[],ui={m2ProjectName:{value:'Test'},rafexAuthorityProjectName:{value:'Test'},m2ProjectSaveMsg:{},m2ProjectSaveButton:{}},racks=[{id:20,plan:{feet:[1100],braces:[]},widthMm:3000}];
  let catalogWrites=0,fail=scenario==='failed'||scenario==='retry',opened=0;
  const ctx={window:{rafexIndependentProjectV133:independentProject,rafexProjectProductsV372:{capture:d=>d},rafexSaveDrawingCatalogV158:async()=>{catalogWrites++;return true;}},me:{id:7,role:scenario==='super-foreign'?'super':'user'},crypto:{randomUUID:()=> 'new-uuid'},Date,structuredClone,document:{querySelector:()=>({dataset:{page:'free'}})},$:id=>ui[id],m2LayoutState:{racks,points:[],scale:1},m2LastDrawing:{plan:{}},m2ActiveModule:'mekik2',m2LayoutZoom:1,m2LayoutSymbols:[],m2SavedRackTypes:[],m2PinnedDimensions:{},m2PinnedDimensionsByRack:{},m2DimensionOffsets:{},m2DimensionFontSizes:{},m2HiddenSummaryDimensions:new Set(),m2VisibleRackDimensions:{length:new Set(),depth:new Set()},m2UserNotes:[],m2FreeMeasure:{},m2ProjectPlacementError:()=>'',m2MeasurementRack:()=>null,m2UndoSnapshot:()=>({layout:{}}),req:async(url,opts)=>{calls.push(JSON.parse(opts.body));if(fail)throw Error('offline');return{serialNo:321};},loadProjects:async()=>{},m2RefreshProjects:async()=>{},showPage(){},showProjectSavedNotice(){},m2ApplyProjectRecord(p){if(p.cancel)return false;ctx.window.rafexProjectIdentityV133=structuredClone(p.payload.projectIdentity);return true;}};
  ctx.window.rafexOpenIndependentV133=d=>{opened++;ctx.m2ApplyProjectRecord({payload:d.payload});};
  ctx.window.rafexProjectSavedV156=(_,d)=>{ctx.window.rafexProjectIdentityV133=d.payload.projectIdentity;};
  vm.createContext(ctx);vm.runInContext(`(${installForeignProjectCopy.toString()})();`+saveCode,ctx);
  const original={created_by:scenario==='own'?7:8,payload:{projectIdentity:{uuid:'source-uuid',independent:true,drawingCatalogId:99}}};
  ui.m2ProjectReviseButton={};
  ctx.document.getElementById=id=>ui[id];
  Object.assign(original,{id:12,serial_no:176,history_revision:0});
  original.payload.projectIdentity.historySerialNo=176;
  ctx.m2ApplyProjectRecord(original);
  assert.equal(ui.m2ProjectReviseButton.disabled,scenario!=='own');
  if(scenario==='own'){
    const send=ctx.req, writes=[];
    ctx.req=async(url,opt)=>{
      writes.push([url,opt.method]);
      return {ok:true,id:12,serialNo:176,historyRevision:writes.length};
    };
    await Promise.all([ctx.m2SaveProject('revise'),ctx.m2SaveProject('revise')]);
    await ctx.m2SaveProject('revise');
    assert.deepEqual(writes,[['/api/projects/12?serial=176&revision=0','PUT'],['/api/projects/12?serial=176&revision=1','PUT']]);
    assert.equal(catalogWrites,0);
    ctx.req=async()=>{throw Error('old version');};
    await ctx.m2SaveProject('revise');
    assert.match(ui.m2ProjectSaveMsg.textContent,/old version/);
    assert.equal(ui.m2ProjectReviseButton.disabled,false);
    ctx.req=send;
  }else{
    await ctx.m2SaveProject('revise');
    assert.equal(calls.length,0);
  }
  if(scenario==='new')ctx.window.rafexProjectIdentityV133={uuid:'fresh-uuid'};
  if(scenario==='cancelled-open')ctx.m2ApplyProjectRecord({cancel:true});
  await ctx.m2SaveProject();
  assert.equal(ui.m2ProjectReviseButton.disabled,true);
  const foreign=!['own','new'].includes(scenario);
  assert.equal(calls[0].payload.projectIdentity.uuid,foreign?'new-uuid':scenario==='own'?'source-uuid':'fresh-uuid',scenario);
  assert.equal(catalogWrites,foreign?0:1,'Foreign save never writes source catalog');
  assert.equal(racks[0].id,20);assert.equal(original.payload.projectIdentity.uuid,'source-uuid');
  if(fail){assert.equal(opened,0);assert.equal(ctx.window.rafexForeignProjectCopyRequired(),true);}
  if(scenario==='retry'){fail=false;await ctx.m2SaveProject();assert.equal(opened,1);}
  if(!fail){const uuid=ctx.window.rafexProjectIdentityV133.uuid;await ctx.m2SaveProject();assert.equal(calls.at(-1).payload.projectIdentity.uuid,uuid,'Next save retains the users copy');}
  assert.equal(ui.m2ProjectSaveButton.disabled,false);
}
for(const s of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g))if(s[2].trim()&&!/type="(?:module|application\/json)"/.test(s[1]))new vm.Script(s[2]);
{
  const ctx={window:{rafexProjectIdentityV133:{uuid:'old'}},me:{id:7},projects:[{id:1,created_by:8}],async m2ApplyProjectRecord(p){await Promise.resolve();if(p.fail)return false;ctx.window.rafexProjectIdentityV133={uuid:'opened'};return true;}};
  vm.createContext(ctx);vm.runInContext(`(${installForeignProjectCopy.toString()})();`,ctx);
  await ctx.m2ApplyProjectRecord({id:1,__summary:true});
  assert.equal(ctx.window.rafexForeignProjectCopyRequired(),true,'Async hydration tracks activated identity and resolved owner');
  await ctx.m2ApplyProjectRecord({created_by:7,fail:true});
  assert.equal(ctx.window.rafexForeignProjectCopyRequired(),true,'Failed async open retains previous source');
}
console.log('PASS: foreign and super foreign copies, own/new save, failed save, retry, cancelled open, source catalog isolation, repeated save and runtime syntax.');
