(()=>{
 const ns='http://www.w3.org/2000/svg';let svg=null,observer=null,resize=null,viewportTimer=0,rendering=false,visible=null,scene=null,full=0,finishing=false,viewportOnly=false;
 let pointerMatrix=null;
 const oldPoint=m2SvgPoint;m2SvgPoint=function(event){const drag=state()?.drag,node=document.getElementById('m2LayoutSvg');if(!drag||!node)return oldPoint.apply(this,arguments);const box=node.getAttribute('viewBox');if(!pointerMatrix||pointerMatrix.drag!==drag||pointerMatrix.node!==node||pointerMatrix.box!==box){const matrix=node.getScreenCTM();if(!matrix)return oldPoint.apply(this,arguments);pointerMatrix={drag,node,box,inverse:matrix.inverse()};}const p=new DOMPoint(event.clientX,event.clientY).matrixTransform(pointerMatrix.inverse);return{x:p.x,y:p.y};};
 const invalidatePointer=()=>{pointerMatrix=null;};window.addEventListener('scroll',()=>{invalidatePointer();if(svg&&state()?.racks.length>=80)schedule();},{capture:true,passive:true});window.addEventListener('resize',invalidatePointer,{passive:true});
 const state=()=>typeof m2LayoutState==='undefined'?null:m2LayoutState;
 let renderer=null,trimTimer=0,prefetchFrame=0;
 const paintedNodes=new WeakSet();
 // Keep the clip fixed while the compositor follows the mouse. Commit the
 // exact vector view on release, after a wheel burst, or before another tool.
 let pan=null,coverage=null;
 function stopPan(){
  if(!pan)return;
  const {node,parent,style,clip,grid,attrs,ruler,visibility}=pan;
  clearTimeout(pan.settle);
  pan=null;
  for(const [name,value,priority] of style)node.style.setProperty(name,value,priority);
  for(const [name,value,priority] of clip)parent.style.setProperty(name,value,priority);
  if(grid)for(const [name,value] of attrs)if(value===null)grid.removeAttribute(name);else grid.setAttribute(name,value);
  if(ruler)ruler.style.visibility=visibility;
 }
 function previewPan(drag,view,commitZoom){
  const node=drag.node,parent=node.parentElement;
  if(full||scene||state()?.drag||!visible||!node.isConnected||node!==svg||
     !parent?.classList.contains('m2-floor-canvas')||node.hasAttribute('data-canvas144'))return false;
  if(!pan){
   if(parent.scrollLeft||parent.scrollTop)return false;
   const rect=node.getBoundingClientRect(),matrix=node.getScreenCTM(),box=node.viewBox.baseVal;
   if(!matrix||matrix.a<=0||matrix.d<=0||matrix.b||matrix.c||!rect.width||!rect.height||
      !box.width||!box.height||Math.abs(view.w/view.h-box.width/box.height)>.001||
      getComputedStyle(node).transform!=='none')return false;
   const grid=node.querySelector(':scope > rect[fill="url(#m2FloorGrid)"]');
   const attrs=grid?['x','y','width','height'].map(name=>[name,grid.getAttribute(name)]):[];
   const save=(element,names)=>names.map(name=>[name,element.style.getPropertyValue(name),element.style.getPropertyPriority(name)]);
   const style=save(node,['overflow-x','overflow-y','transform','transform-origin','will-change']);
   const clip=save(parent,['overflow-x','overflow-y']);
   const ruler=node.querySelector('.m2-metre-ruler');
   pan={node,parent,rect,matrix,x:box.x,y:box.y,width:box.width,style,clip,grid,attrs,ruler,visibility:ruler?.style.visibility};
   parent.style.setProperty('overflow','clip','important');
   node.style.setProperty('overflow','visible','important');
   node.style.willChange='transform';
   node.style.transformOrigin='0 0';
   if(ruler)ruler.style.visibility='hidden';
   if(grid)for(const [name,value] of Object.entries({x:box.x-box.width/2,y:box.y-box.height/2,width:box.width*2,height:box.height*2}))grid.setAttribute(name,value);
  }
  const scale=Math.abs(pan.width-view.w)<.001?1:pan.width/view.w;
  if(scale<.66||scale>1.65||pan.node!==node)return false;
  const x=(pan.x-view.x)*pan.matrix.a*scale,y=(pan.y-view.y)*pan.matrix.d*scale;
  // Rebase before the visible clip can run past the extended grid.
  const fits=(d,w)=>d<=.49*w*scale&&d+1.49*w*scale>=w;
  if(!fits(x,pan.rect.width)||!fits(y,pan.rect.height))return false;
  node.style.transform='translate3d('+x+'px,'+y+'px,0) scale('+scale+')';
  if(commitZoom){
   clearTimeout(pan.settle);
   pan.settle=setTimeout(commitZoom,110);
  }
  // Stay on the compositor while the whole view fits inside the detailed
  // region. A change to the editing index invalidates this shortcut.
  const s=state();
  if(!coverage||!renderer||renderer.state!==s||renderer.racks!==s.racks||
     !renderer.layer.isConnected||coverage.revision!==m2EditingIndex.revision||
     view.x<coverage.left||view.y<coverage.top||
     view.x+view.w>coverage.right||view.y+view.h>coverage.bottom)schedule();
  else cancelBackground();
  return true;
 }
 function compute(buffered=false,capture=false){
  const s=state(),node=document.getElementById('m2LayoutSvg');if(full||!s||!node||s.racks.length<80)return null;
  const rect=pan?.node===node?pan.rect:node.getBoundingClientRect(),matrix=node.getScreenCTM(),ids=new Set();if(!matrix||rect.width<2||rect.height<2)return ids;
  const clip=node.closest('.m2-floor-canvas')?.getBoundingClientRect()||rect;
  const left=Math.max(0,rect.left,clip.left),top=Math.max(0,rect.top,clip.top);
  const right=Math.min(innerWidth,rect.right,clip.right),bottom=Math.min(innerHeight,rect.bottom,clip.bottom);
  if(right<=left||bottom<=top)return ids;
  const inv=matrix.inverse(),pad=buffered?Math.max(20,Math.min(140,(right-left)*.15,(bottom-top)*.22)):20;
  // A wider horizontal margin takes in complete leading bays before a pan.
  const padX=buffered&&s.racks.length>=1000?Math.max(pad,Math.min(312,(right-left)*.24)):pad;
  const a=new DOMPoint(left-padX,top-pad).matrixTransform(inv),b=new DOMPoint(right+padX,bottom+pad).matrixTransform(inv);
  const indexed=typeof m2EditingIndexReady==='function'&&m2EditingIndexReady(s.racks);
  const sharedFeet=new Set();
  function includeRack(rack){
   ids.add(Number(rack.id));
   // The preceding rack owns the upright shared with a visible module.
   if(rack.sharedFootWith)sharedFeet.add(Number(rack.sharedFootWith));
  }
  const include=(rack,box)=>{
   if(box.right<a.x||box.left>b.x||box.bottom<a.y||box.top>b.y)return;
   includeRack(rack);
  };
  if(indexed)for(const entry of m2IndexedViewportEntries({left:a.x,top:a.y,right:b.x,bottom:b.y}))include(entry.rack,entry.hit);
  else for(const rack of s.racks)include(rack,m2RackBounds(rack));
  // A retained SVG node can enter the viewport as its transform changes.
  for(const id of s.drag?.viewportDetailIds||[]){
   const rack=m2IndexedRackById(id);
   if(rack)includeRack(rack);
  }
  // A length label can be far from its owning rack, in the middle of a row.
  // Keep its owner detailed so its sibling text and drag bindings stay intact.
  if(typeof m2VisibleRackDimensions!=='undefined'){
   for(const dimension of [m2VisibleRackDimensions.length,m2VisibleRackDimensions.depth]){
    for(const id of dimension||[])if(m2IndexedRackById(id))ids.add(Number(id));
   }
  }
  for(const id of sharedFeet)ids.add(id);
  if(capture&&indexed&&Number.isFinite(m2EditingIndex.revision)){
   coverage={left:a.x,top:a.y,right:b.x,bottom:b.y,revision:m2EditingIndex.revision};
  }
  return ids;
 }
 function sameVisible(next){
  if(next===visible)return true;
  if(!next||!visible||next.size>visible.size)return false;
  for(const id of next)if(!visible.has(id))return false;
  return true;
 }
 function cancelBackground(){
  clearTimeout(trimTimer);trimTimer=0;
  if(prefetchFrame)cancelAnimationFrame(prefetchFrame);
  prefetchFrame=0;
 }
 function prepare(){
  cancelBackground();
  renderer=null;
  coverage=null;
  visible=compute(true,true);
  return visible;
 }
 function setRenderer(layer,markup){
  const s=state();
  renderer={layer,markup,state:s,racks:s.racks,scale:s.scale,outline:m2B2BOutline};
 }
 // Swap only whole, self-contained rack nodes. More complex plans, the canvas
 // trial and exports retain their normal renderer. Validate before touching SVG.
 function patchDetails(ids,detail){
  if(!ids.length)return true;
  if(!detail)coverage=null;
  const s=state(),context=renderer;
  if(!context||!visible||full||scene||context.state!==s||context.racks!==s.racks||
     context.scale!==s.scale||context.outline!==m2B2BOutline||!m2EditingIndexReady(s.racks)||
     !context.layer.isConnected||context.layer.ownerSVGElement?.hasAttribute('data-canvas144')||
     !window.rafexCommonSingleLineLetterV58?.decorateSubset)return false;
  const changes=[],byId=new Map(),groups=[],removed=[];
  for(const id of ids){
   const record=m2EditingIndex.records.get(id),rack=record?.rack;
   const old=m2PerfRackDomTable.get(id)?.node;
   if(!rack||s.racks[record.order]!==rack||old?.parentNode!==context.layer)return false;
   if(old.hasAttribute('data-rack-viewport-body')!==detail)continue;
   if(rack.layoutView!=='b2b-top'||!rack.b2bLayout||window.rafexViewportIsKonsol(rack,old)||m2PerfRackAuxDomTable.has(id))return false;
   changes.push({id,old,order:record.order,rack});
  }
  if(changes.length){
   const matrix=detail&&context.layer.getScreenCTM?.();
   const buffer=document.createElementNS(ns,'g');
   buffer.innerHTML=changes.map(c=>context.markup(c.rack,c.order,detail)).join('');
   const nodes=Array.from(buffer.children);
   if(nodes.length!==changes.length||nodes.some((node,i)=>node.dataset.rack!==String(changes[i].id)||
     node.hasAttribute('data-rack-viewport-body')===detail))return false;
   for(let i=0;i<changes.length;i++){
    const {old,id,rack}=changes[i],node=nodes[i];
    const entry={node,baseTransform:node.getAttribute('transform')||''};
    old.replaceWith(node);
    paintedNodes.add(node);
    m2PerfRackDomTable.set(id,entry);
    m2LayoutRuntimeCache.domNodes.set('rack:'+id,entry);
    if(detail){groups.push(node);byId.set(id,rack);}
    else removed.push(old);
   }
   window.rafexDecorateViewportRacks(groups,byId,removed,matrix);
  }
  for(const id of ids)if(detail)visible.add(id);else visible.delete(id);
  return true;
 }
 function refreshViewport(){
  viewportOnly=true;
  try{m2RenderLayout();}finally{viewportOnly=false;}
 }
 function missing(ids){
  return Array.from(ids).filter(id=>!visible.has(id)||m2PerfRackDomTable.get(id)?.node?.hasAttribute('data-rack-viewport-body'));
 }
 function idleReady(){
  return !!renderer&&!!visible&&!rendering&&!full&&!scene&&renderer.state===state()&&!state()?.drag;
 }
 function warmEdges(ids){
  // Visible details always take priority. Prepare nearby rows a few at a time.
  if(!ids.length)return;
  prefetchFrame=requestAnimationFrame(()=>{
   prefetchFrame=0;
   if(!idleReady()||pan)return;
   if(patchDetails(ids.splice(0,24),true))warmEdges(ids);
  });
 }
 function trimEdges(){
  trimTimer=0;
  if(!idleReady()||pan)return;
  const keep=compute(true);
  if(!keep)return;
  // A fast change of direction can interrupt a warm-up partway through.
  if(!prefetchFrame)warmEdges(missing(keep));
  const leaving=Array.from(visible).filter(id=>!keep.has(id));
  function trim(){
   trimTimer=0;
   if(!idleReady()||pan||!leaving.length)return;
   if(!patchDetails(leaving.splice(0,36),false)){refreshViewport();return;}
   if(leaving.length)trimTimer=setTimeout(trim,24);
  }
  trim();
 }
 function hasLightweightRack(ids){
  for(const id of ids||[])if(m2PerfRackDomTable.get(id)?.node?.hasAttribute('data-rack-viewport-body'))return true;
  return false;
 }
 function prepareDrag(drag){
  if(!visible||state()?.racks.length<80)return;
  cancelBackground();
  const ids=new Set((drag.groupMembers?.length?drag.groupMembers:[drag]).map(member=>Number(member.id)));
  drag.viewportDetailIds=ids;
  // Paint once at the original positions, before applying retained transforms.
  if(hasLightweightRack(ids)&&!patchDetails(missing(ids),true))m2RenderLayout();
 }
 function schedule(){
  clearTimeout(trimTimer);
  if(viewportTimer)return;
  viewportTimer=requestAnimationFrame(()=>{
   viewportTimer=0;
   if(rendering||full||state()?.drag)return;
   restore();
   const next=compute();
   if(sameVisible(next)&&!hasLightweightRack(next)){
    if(!pan&&visible&&visible.size>next.size)trimTimer=setTimeout(trimEdges,700);
    return;
   }
   cancelBackground();
   const nearby=compute(true);
   if(!next||!visible||!patchDetails(missing(next),true)){refreshViewport();return;}
   if(nearby){
    // Keep a long continuous pan bounded even if it never pauses for trimming.
    // Retire only distant rows, with a per-frame cap to protect pointer input.
    if(visible.size>nearby.size+Math.max(64,nearby.size*.4)){
     const distant=[];
     for(const id of visible){
      if(!nearby.has(id))distant.push(id);
      if(distant.length===36)break;
     }
     patchDetails(distant,false);
    }
    if(!pan)warmEdges(missing(nearby));
   }
   if(!pan)trimTimer=setTimeout(trimEdges,700);
  });
 }
 function bind(){const next=document.getElementById('m2LayoutSvg');if(next===svg)return;observer?.disconnect();resize?.disconnect();svg=next;if(!svg)return;observer=new MutationObserver(()=>{if(scene){scene.moving.setAttribute('viewBox',svg.getAttribute('viewBox'));if(scene.clip)restore();}invalidatePointer();schedule();});observer.observe(svg,{attributes:true,attributeFilter:['viewBox']});resize=new ResizeObserver(()=>{restore();invalidatePointer();schedule();});resize.observe(svg);const clip=svg.closest('.m2-floor-canvas');if(clip)resize.observe(clip);}
 function restore(){if(!scene)return;const old=scene;scene=null;for(const [node,base] of old.bases)node.setAttribute("transform","translate("+old.dx+" "+old.dy+") "+base);for(const item of old.items){if(item.marker.isConnected)item.marker.replaceWith(item.node);}old.moving.remove();old.clip?.remove();old.guide?.remove();old.svg.style.willChange=old.willChange;old.svg.style.transform=old.transform;if(old.position!==null)old.parent.style.position=old.position;}
 function positionScene(frame,dx,dy){
  frame.dx=dx;frame.dy=dy;
  if(frame.clip){
   const m=frame.matrix;
   frame.moving.style.transform='translate3d('+(m.a*dx+m.c*dy)+'px,'+(m.b*dx+m.d*dy)+'px,0)';
  }else frame.motion.setAttribute('transform','translate('+dx+' '+dy+')');
 }
 function isolate(){
  const s=state(),drag=s?.drag,node=document.getElementById('m2LayoutSvg');if(full||finishing||!drag||!node||s.racks.length<80)return;
  if(scene){if(scene.drag!==drag)restore();else return;}
  if(drag.releasingViewport)return;
  const parent=node.parentElement,rect=node.getBoundingClientRect(),pr=parent.getBoundingClientRect();if(!rect.width||!rect.height)return;
  const ids=new Set((drag.groupMembers?.length?drag.groupMembers:[drag]).map(r=>Number(r.id))),items=[];
  const parentStyle=getComputedStyle(parent),borderLeft=parseFloat(parentStyle.borderLeftWidth)||0,borderTop=parseFloat(parentStyle.borderTopWidth)||0;const position=parentStyle.position==='static'?parent.style.position:null;if(position!==null)parent.style.position='relative';
  function make(z){const root=document.createElementNS(ns,'svg');root.setAttribute('class',(node.getAttribute('class')||'')+' rafex-drag-scene-v248');root.setAttribute('viewBox',node.getAttribute('viewBox'));root.setAttribute('preserveAspectRatio',node.getAttribute('preserveAspectRatio')||'xMidYMid meet');root.setAttribute('aria-hidden','true');root.style.cssText='position:absolute!important;pointer-events:none!important;overflow:hidden!important;contain:strict;will-change:transform;transform:translateZ(0);margin:0!important;left:'+(rect.left-pr.left+parent.scrollLeft-borderLeft)+'px!important;top:'+(rect.top-pr.top+parent.scrollTop-borderTop)+'px!important;width:'+rect.width+'px!important;height:'+rect.height+'px!important;z-index:'+z;parent.appendChild(root);const content=document.createElementNS(ns,'g');content.classList.add('rafex-scene-content-v248');root.appendChild(content);return{root,content};}
  // A separate clipped surface lets the compositor move even a large selection
  // as one layer. Live measurements stay in world coordinates above it.
  const matrix=ids.size>=80?node.getScreenCTM():null;
  if(matrix&&!drag.perfAccessories){
   // Collect attachments before moving any rack into the separate SVG.
   m2PerfTranslateDragSymbols(drag,ids,0,0);
   m2PerfTranslateSharedFeet(drag,ids,0,0);
  }
  const moving=make(2),motion=document.createElementNS(ns,"g"),bases=new Map();moving.content.appendChild(motion);const willChange=node.style.willChange,transform=node.style.transform;node.style.willChange="transform";node.style.transform="translateZ(0)";
  let clip=null,guide=null;
  if(matrix){
   clip=document.createElement('div');
   clip.style.cssText=moving.root.style.cssText;
   parent.appendChild(clip);
   clip.appendChild(moving.root);
   moving.root.style.cssText+=';top:0!important;left:0!important;contain:none!important;overflow:visible!important;';
   guide=make(3);
   // The snap-line painter looks up the first drag surface. Its coordinates
   // are already in world space and must not acquire the group translation.
   parent.insertBefore(guide.root,clip);
  }
  function move(n,dest){const marker=document.createComment('drag-v248');n.before(marker);items.push({node:n,marker});dest.appendChild(n);}
  for(const id of ids){const n=m2PerfRackDomTable.get(id)?.node;if(n?.isConnected){const entry=m2PerfRackDomTable.get(id);bases.set(n,entry.baseTransform);if((n.getAttribute('transform')||'')!==entry.baseTransform)n.setAttribute("transform",entry.baseTransform);move(n,motion);}}
  for(const entry of [...(drag.perfSharedFootEntries||[]),...(drag.perfAccessories?.rigid||[])]){if(entry.node?.isConnected){bases.set(entry.node,entry.baseTransform);entry.node.setAttribute("transform",entry.baseTransform);move(entry.node,motion);}}
  const rack=s.racks.find(r=>Number(r.id)===Number(drag.id)),dx=Number(rack.x)-Number(drag.originX??rack.x),dy=Number(rack.y)-Number(drag.originY??rack.y);scene={drag,items,parent,position,svg:node,willChange,transform,moving:moving.root,content:guide?.content||moving.content,motion,bases,clip,guide:guide?.root,matrix};
  positionScene(scene,dx,dy);
 }
 function overlay(){if(!scene)return;const guide=m2PerfDragOverlay;if(guide?.isConnected&&guide.parentNode!==scene.content){const marker=document.createComment('drag-guide-v248');guide.before(marker);scene.items.push({node:guide,marker});scene.content.appendChild(guide);}}
 const baseRender=m2RenderLayout;m2RenderLayout=function(){restore();const drag=state()?.drag;if(drag){delete drag.perfAccessories;delete drag.perfSharedFootEntries;}rendering=true;try{return baseRender.apply(this,arguments)}finally{rendering=false;bind();}};
 const translate=m2PerfTranslateEntry;m2PerfTranslateEntry=function(entry,dx,dy){if(scene&&scene.bases.has(entry?.node)){if(Math.abs(scene.dx-dx)>1e-8||Math.abs(scene.dy-dy)>1e-8){positionScene(scene,dx,dy);}return true;}return translate.apply(this,arguments);};
 const paint=m2PerfRenderSingleRackDragFrame;m2PerfRenderSingleRackDragFrame=function(){
  if(!scene&&state()?.drag?.groupMembers?.length>=80)isolate();
  const result=paint.apply(this,arguments);
  if(result){isolate();overlay();}
  return result;
 };
 const ensureOverlay=m2PerfEnsureDragOverlay;m2PerfEnsureDragOverlay=function(layer,rackId){if(scene&&m2PerfDragOverlay?.isConnected)return m2PerfDragOverlay;return ensureOverlay.apply(this,arguments);};
 const finish=m2FinishRetainedDragV107;m2FinishRetainedDragV107=function(){finishing=true;restore();try{return finish.apply(this,arguments)}finally{finishing=false;schedule();}};
 const shared=m2PerfTranslateSharedFeet;m2PerfTranslateSharedFeet=function(drag,ids,dx,dy){if(!drag.perfSharedFootEntries){drag.perfSharedFootEntries=Array.from(document.querySelectorAll('#m2LayoutSvg .rafex-shared-foot-layer-v60 [data-shared-foot]')).map(node=>({node,ids:String(node.dataset.sharedFoot).split(':').map(Number),baseTransform:node.getAttribute('transform')||''})).filter(e=>e.ids.some(id=>ids.has(id)));}return shared.apply(this,arguments);};
 function withFull(fn){restore();full++;try{m2RenderLayout();return fn();}finally{full--;if(!full)m2RenderLayout();}}
 window.rafexViewportV248={prepare,prepareDrag,setRenderer,previewPan,stopPan,get panning(){return !!pan;},painted:node=>paintedNodes.has(node),visible:()=>visible,withFull,get exporting(){return full>0},get viewportOnly(){return viewportOnly&&full===0},restore,schedule,get scene(){return !!scene;}};
 const cache=new Map(),planRender=window.rafexRenderPlanV143;
 if(planRender)window.rafexRenderPlanV143=function(plan,options){const key=JSON.stringify([plan,options]);if(cache.has(key))return cache.get(key);const result=planRender(plan,options);if(cache.size>=256)cache.delete(cache.keys().next().value);cache.set(key,result);return result;};
 window.rafexLayoutBudgetV152={update:schedule,cache};

 function releaseScene(event){
  const drag=state()?.drag;
  if(drag?.pointerId!=null&&event.pointerId!==drag.pointerId)return;
  if(scene||drag?.viewportDetailIds){
   if(drag)drag.releasingViewport=true;
   restore();schedule();
  }
 }
 document.addEventListener('pointerup',releaseScene,true);document.addEventListener('pointercancel',releaseScene,true);window.addEventListener('blur',restore);window.addEventListener('resize',()=>{restore();schedule();},{passive:true});bind();
})();
