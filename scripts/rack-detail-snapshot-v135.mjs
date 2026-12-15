export function detailSystem(d) {
  if(d.b2b?.mr||d.plan?.mr)return 'mr';
  if(d.konsol||d.spec?.system==='konsol')return 'konsol';
  if(d.b2b)return 'b2b';
  return ['drive','drivein','drive-in'].includes(d.rafexSystem||d.systemType)?'drive':'mekik2';
}
export function detailSignature(d) {
  const system=detailSystem(d),data={system,levels:d.levels,palletHeight:d.palletHeight};
  if(system==='b2b'||system==='mr')data.settings=d.b2b;
  else if(system==='konsol')data.settings=d.konsol||d.spec;
  else {
    for(const k of ['bays','depth','palW','palD','palletWeight','railHeight','levelH','firstRailHeight','sideUprightHeight','firstPalletGap','palletGap','palletPositions','palletGaps','hasExtra','footType','footProfile','plan','mekikCustomizationV514','driveCustomizationV521','mekikFootColor','mekikTraverseColor','straightProfileLength'])data[k]=d[k];
    data.width=Number(d.widthMm||d.totalWidth)||0;data.length=Number(d.depthMm||d.railLength)||0;
    data.topVBraceBays=d.topVBraceBays||[];data.showPallets=d.showPallets!==false;data.showFlowArrows=d.showFlowArrows!==false;
  }
  const stable=value=>Array.isArray(value)?value.map(stable):value&&typeof value==='object'?Object.fromEntries(Object.keys(value).sort().filter(k=>value[k]!==undefined).map(k=>[k,stable(value[k])])):value;
  return JSON.stringify(stable(data));
}
export function mrDetailMatches(d,view) {
  if(!view)return false;
  const b=d.b2b||{},l=d.b2bLayout||{};
  const expected={width:b.width||l.palletWidth||d.palW,modules:b.modules||d.bays};
  return Object.entries(expected).every(([key,value])=>!(Number(value)>0)||Math.abs(Number(view[key])-Number(value))<.01);
}
export function b2bPlanDetail(d,view) {
  const out=JSON.parse(JSON.stringify(view)),layout=d.b2bLayout;
  if(!layout)return out;
  // A copied narrow bay retains its vertical detail, but its live plan owns
  // horizontal geometry. A three-pallet snapshot must not widen a two-pallet bay.
  for(const key of ['palletCount','palletWidth','palletDepth','sectionWidth'])if(Number(layout[key])>0)out[key]=Number(layout[key]);
  out.moduleCount=1;out.moduleOptions=null;
  if(Number(layout.rowCount)===1||Number(layout.rowCount)===2)out.rowType=Number(layout.rowCount)===2?'double':'single';
  if(out.rowType==='single'){out.rowGap=0;out.straightTieCount=0;out.straightTiePositions=[];}
  else if(layout.rowGap!=null)out.rowGap=Number(layout.rowGap);
  return out;
}
function validTopDetail(view) {
  if(!view||view.version!==1)return false;
  const coordinates=value=>Array.isArray(value)&&value.every(Number.isFinite);
  return ['width','length','bays','depth','foot','pitch','palW','palD'].every(key=>Number.isFinite(view[key]))
    &&coordinates(view.positions)&&coordinates(view.braces)
    &&Array.isArray(view.sequence)&&view.sequence.every(part=>part&&['feet','braces'].includes(part.kind)&&Number.isFinite(part.y)&&Number.isFinite(part.length))
    &&(view.lanePositions547===undefined||Array.isArray(view.lanePositions547)&&view.lanePositions547.every(coordinates))
    &&(view.footFinish===undefined||typeof view.footFinish==='string'&&/^#[0-9a-f]{6}$/i.test(view.footFinish));
}
export function readDetail(d,kind) {
  // Elevations are markup. Redraw them with the application renderer from the
  // saved drawing, including for legacy snapshots with cached SVG strings.
  if(kind==='front'||kind==='side')return null;
  const s=d?.rackDetail;
  if(!s?.views||s.version!==1||s.signature!==detailSignature(d))return null;
  if(kind==='top'&&!validTopDetail(s.views.top))return null;
  if(kind==='mr'&&!mrDetailMatches(d,s.views.mr))return null;
  return s.views[kind]==null?null:kind==='b2b'?b2bPlanDetail(d,s.views[kind]):JSON.parse(JSON.stringify(s.views[kind]));
}
export function sealDetail(d,views) {
  const out=JSON.parse(JSON.stringify(d));
  const structuredViews=JSON.parse(JSON.stringify(views));
  delete structuredViews.front;
  delete structuredViews.side;
  out.rackDetail={version:1,system:detailSystem(out),signature:detailSignature(out),views:structuredViews};
  return out;
}

export const runtime=String.raw`<script data-rafex-rack-detail="v135">
(function(){
 const detailSystem=${detailSystem.toString()},detailSignature=${detailSignature.toString()},mrDetailMatches=${mrDetailMatches.toString()},b2bPlanDetail=${b2bPlanDetail.toString()},validTopDetail=${validTopDetail.toString()},readDetail=${readDetail.toString()},sealDetail=${sealDetail.toString()};
 const clone=x=>JSON.parse(JSON.stringify(x));
 let copied=null;
 window.rafexReadRackDetailV135=readDetail;
 window.rafexCopiedDetailV135=system=>copied&&detailSystem(copied)===system?readDetail(copied,system):null;
 window.rafexCopiedDrawingV135=system=>copied&&detailSystem(copied)===system?clone(copied):null;
 window.rafexUseCopiedDetailV135=d=>{copied=clone(d);};
 // User edits start a draft. Programmatic form restoration does not discard the saved view.
 const invalidate=e=>{if(e.isTrusted)copied=null};
 document.addEventListener('input',invalidate,true);document.addEventListener('change',invalidate,true);
 document.addEventListener('click',e=>{if(e.isTrusted&&e.target?.closest('button')&&!e.target.closest('.rafex-free-copy,.m2-saved-type-copy,.rafex-global-copy-action'))copied=null},true);
 window.rafexSealRackDetailV135=function(d,preferLive=false){
   const sys=detailSystem(d),existing=readDetail(d,sys);
   if(existing)return sealDetail(d,d.rackDetail.views);
   const clean=clone(d);delete clean.rackDetail;
   const views={};
   if(sys==='b2b')views.b2b=clone((preferLive?window.RafexB2BViewer?.getSavedDetail?.():null)||clean.b2bViewerOptions||window.rafexB2BDetailOptionsV117(clean));
   else if(sys==='mr'){const live=preferLive?window.RafexMRViewer?.getSavedDetail?.():null;views.mr=clone(live&&mrDetailMatches(clean,live)?live:window.rafexMrConfigFromRackV37(clean));}
   else if(sys==='konsol')views.konsol=clone((preferLive?window.RafexKonsolViewer?.getSavedDetail?.():null)||window.rafexKonsolDetailOptionsV135(clean));
   else views[sys]=clone(clean);
   return sealDetail(clean,views);
 };
 window.rafexPrepareRackSaveV135=function(url,opt){
   if(!/^\/api\/(?:rack|b2b|mr|mekik2)-types$/.test(String(url))||String(opt.method).toUpperCase()!=='POST'||typeof opt.body!=='string')return opt;
   const payload=JSON.parse(opt.body);if(!payload.drawing)return opt;
   payload.drawing=window.rafexSealRackDetailV135(payload.drawing,true);
   return {...opt,body:JSON.stringify(payload)};
 };
})();</script>`;
