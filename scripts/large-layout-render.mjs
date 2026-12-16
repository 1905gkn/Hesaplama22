import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
import {createGroupSolver} from '../client/group-placement-worker.mjs';
import {wallCuts559} from './target-placement-v559.mjs';

export function optimizeLargeLayout(html) {
  const replace=(before,after)=>{
    if(!html.includes(before))throw Error('Large layout anchor missing: '+before);
    html=html.replace(before,after);
  };
  replace('const rackCacheV212=window.rafexCommonPerfV212.racks;',
    'for(const [id,peers] of peerGroupsV248)peerGroupsV248.set(id,JSON.stringify(peers));\n        const rackCacheV212=window.rafexCommonPerfV212.racks;');
  replace('hasSeismicLabel=m2LayoutState.racks.some((owner)=>(owner.seismicBraces||[]).some((brace)=>(brace.rackIds||[]).some((id)=>Number(id)===Number(rack.id))))',
    'hasSeismicLabel=seismicIdsV212.has(Number(rack.id))');
  replace('const state=()=>m2LayoutState,svg=()=>document.getElementById("m2LayoutSvg"),rackById=id=>(state().racks||[]).find(r=>Number(r.id)===Number(id));',
    'const state=()=>m2LayoutState,svg=()=>document.getElementById("m2LayoutSvg");');
  replace('function decorateRack(group,screenScaleV133)', 'function decorateRack(group,screenScaleV133,rack)');
  replace(',rack=rackById(group.getAttribute("data-rack"))', '');
  replace('node.querySelectorAll("[data-rack]").forEach(function(group){decorateRack(group,scale)})',
    'const racksById=new Map((state().racks||[]).map(rack=>[Number(rack.id),rack]));node.querySelectorAll("[data-rack]").forEach(function(group){decorateRack(group,scale,racksById.get(Number(group.getAttribute("data-rack"))))})');
  replace('if(!interactiveRender){m2RenderSelectedRackInfo();m2RenderLayoutProductList();',
    'if(!interactiveRender&&!window.rafexViewportV248?.viewportOnly)m2RenderSelectedRackInfo();\n        if(!interactiveRender&&!window.rafexViewportV248?.viewportOnly&&!m2LargeSelectionRender){m2RenderLayoutProductList();');
  replace("if(event.target?.closest?.('#m2LayoutSvg,.rafex-drag-scene-v248'))scheduleV428();",
    "if(event.button!==2&&event.target?.closest?.('#m2LayoutSvg,.rafex-drag-scene-v248')&&!$('m2LayoutSvg')?.classList.contains('rafex-pan-ready-v168'))scheduleV428();");
  replace('function(){syncRegionsV426(m2LayoutState,racks(),symbols(),m2RackBounds);const result=base.apply(this,arguments);install();draw();return result;};',
    'function(){if(!window.rafexViewportV248?.viewportOnly&&!m2LargeSelectionRender)syncRegionsV426(m2LayoutState,racks(),symbols(),m2RackBounds);const result=base.apply(this,arguments);install();draw();return result;};');
  replace('      function m2PerfBuildSpatialTable(){\n        const drag=m2LayoutState.drag;',
    `      let m2CopyCollisionScope=null,m2LargeSelectionRender=false;
      function m2WithCopyCollisionIndex(callback){
        if(m2CopyCollisionScope||m2LayoutState.racks.length<80)return callback();
        m2CopyCollisionScope={};
        try{return callback();}finally{m2CopyCollisionScope=null;}
      }
      function m2RenderSelectionOnly(){
        const previous=m2LargeSelectionRender;
        m2LargeSelectionRender=true;
        try{return m2RenderLayout();}finally{m2LargeSelectionRender=previous;}
      }
      function m2PerfBuildSpatialTable(){
        const drag=m2LayoutState.drag||m2CopyCollisionScope;`);
  replace('if(duplicateSelectedGroup())return;return baseDuplicate.apply(this,arguments)',
    'return m2WithCopyCollisionIndex(()=>{if(duplicateSelectedGroup())return;return baseDuplicate.apply(this,arguments)})');
  replace('window.rafexDuplicateSelectedBlocksV64=duplicateSelectedGroup;',
    'window.rafexDuplicateSelectedBlocksV64=()=>m2WithCopyCollisionIndex(duplicateSelectedGroup);');
  replace('m2RenderLayout();try{m2RefreshActiveReport()}catch(_){}return true;',
    'm2RenderLayout();return true;');
  replace('if(!offset){for(var y=0;y<=650-bounds.height&&!offset;y+=10)for(var x=0;x<=1000-bounds.width;x+=10)',
    `if(!offset){const points=m2LayoutState.points,xs=points.map(p=>p.x),ys=points.map(p=>p.y);
      const left=xs.length?Math.min(...xs):0,right=xs.length?Math.max(...xs):1000,top=ys.length?Math.min(...ys):0,bottom=ys.length?Math.max(...ys):650;
      for(var y=top;y<=bottom-bounds.height&&!offset;y+=10)for(var x=left;x<=right-bounds.width;x+=10)`);
  replace('[...selected].forEach((id)=>{const rack=m2LayoutState.racks.find((item)=>item.id===id);if(rack?.joinGroup)m2LayoutState.racks.filter((item)=>item.joinGroup===rack.joinGroup).forEach((item)=>selected.add(item.id));});',
    `const selectedGroups=new Set();
        for(const rack of m2LayoutState.racks)if(rack.joinGroup&&selected.has(rack.id))selectedGroups.add(rack.joinGroup);
        for(const rack of m2LayoutState.racks)if(selectedGroups.has(rack.joinGroup))selected.add(rack.id);`);
  replace(':"Tarama alanında raf bulunamadı.";m2RenderLayout();', ':"Tarama alanında raf bulunamadı.";m2RenderSelectionOnly();');
  replace('ids=new Set([...ids].filter(id=>racks().some(r=>r.id===id)));',
    'if(ids.size)ids=new Set(m2IndexedRacksForIds(ids).map(rack=>rack.id));');
  replace('return racks().filter(r=>selected.has(r.id));','return m2IndexedRacksForIds(selected);');
  replace('function render(){syncSelection();m2RenderLayout();syncUi();}',
    'function render(){syncSelection();m2RenderSelectionOnly();syncUi();}');
  const arrayCheckStart=html.indexOf('  for(let i=0;i<result.racks.length;i++){const r=result.racks[i];if(!m2RackInsideArea(r)||m2RackOverlaps(r))');
  const arrayCheckEnd=html.indexOf('\n',arrayCheckStart);
  if(arrayCheckStart<0||arrayCheckEnd<0)throw Error('Array placement checks missing');
  html=html.slice(0,arrayCheckStart)+'  m2WithCopyCollisionIndex(()=>{\n'+html.slice(arrayCheckStart,arrayCheckEnd)+'\n  });'+html.slice(arrayCheckEnd);
  replace('m2SyncAttachedProtections();dialog.close();m2RenderLayout();m2RefreshActiveReport();',
    'm2SyncAttachedProtections();dialog.close();m2RenderLayout();');
  const indexed=limitLayoutClickWork(addCanvasLayoutTrial(addGroupPlacementWorker(cacheLayoutInventory(reduceFreeLayoutWork(retainSelectionPreview(retainLayoutEdits(shareLayoutPlanGeometry(removeInvisiblePlanLines(html)))))))));
  return addRackCenterGuide(restoreEnteringRackDetails(indexed));
}

export function nearestRackCenter(points, source) {
  let lower=0,upper=points.length;
  while(lower<upper){
    const mid=(lower+upper)>>>1;
    if(points[mid].x<source.x)lower=mid+1;else upper=mid;
  }
  let left=lower-1,right=lower,nearest=null,best=Infinity;
  while(left>=0||right<points.length){
    const before=left>=0?source.x-points[left].x:Infinity;
    const after=right<points.length?points[right].x-source.x:Infinity;
    if(Math.min(before,after)**2>best)break;
    const point=before<=after?points[left--]:points[right++];
    if(point.id===source.id)continue;
    const squared=(point.x-source.x)**2+(point.y-source.y)**2;
    if(squared<best||(squared===best&&point.id<nearest?.id)){best=squared;nearest=point;}
  }
  return nearest;
}

export function obstacleEdgeDistance(origin,direction,a,b) {
  const dx=b.x-a.x,dy=b.y-a.y,ox=a.x-origin.x,oy=a.y-origin.y;
  const cross=direction.x*dy-direction.y*dx;
  if(Math.abs(cross)<1e-9){
    if(Math.abs(ox*direction.y-oy*direction.x)>1e-8)return Infinity;
    const first=ox*direction.x+oy*direction.y;
    const last=first+dx*direction.x+dy*direction.y;
    return Math.max(first,last)<0?Infinity:Math.max(0,Math.min(first,last));
  }
  const along=(ox*dy-oy*dx)/cross,edge=(ox*direction.y-oy*direction.x)/cross;
  return edge>=-1e-9&&edge<=1+1e-9&&along>=-1e-9?Math.max(0,along):Infinity;
}

export function obstacleRectDistance(origin,direction,rect,overhang=0) {
  const cx=Number(rect.x)+Number(rect.w)/2,cy=Number(rect.y)+Number(rect.h)/2,angle=(Number(rect.angle)||0)*Math.PI/180;
  const cos=Math.cos(angle),sin=Math.sin(angle),ox=origin.x-cx,oy=origin.y-cy;
  const axes=[
    [ox*cos+oy*sin,direction.x*cos+direction.y*sin,Number(rect.w)/2+overhang],
    [-ox*sin+oy*cos,-direction.x*sin+direction.y*cos,Number(rect.h)/2]
  ];
  let near=0,far=Infinity;
  for(const [pos,speed,half] of axes){
    if(!(half>0)||!Number.isFinite(pos))return Infinity;
    if(Math.abs(speed)<1e-9){
      if(Math.abs(pos)>half+1e-9)return Infinity;
      continue;
    }
    const a=(-half-pos)/speed,b=(half-pos)/speed;
    near=Math.max(near,Math.min(a,b));
    far=Math.min(far,Math.max(a,b));
    if(near>far+1e-9)return Infinity;
  }
  return near;
}

export function addRackCenterGuide(html) {
  if(html.includes('function m2PaintRackCenterGuide('))return html;
  const replace=(before,after)=>{
    if(!html.includes(before))throw Error('Rack center guide anchor missing: '+before);
    html=html.replace(before,()=>after);
  };
  replace('      function m2PaintSelectionV148(rackId){',[nearestRackCenter,obstacleEdgeDistance,obstacleRectDistance].map(fn=>fn.toString()).join('\n')+`
      let m2CenterGuide=null,m2CenterRackRevision=-1,m2RackCenters=[],m2GuideObstacles=[];
      function m2FirstGuideObstacle(origin,direction,limit,walls){
        let distance=Infinity;
        const consider=value=>{if(value<=limit+1e-8&&value<distance)distance=value;};
        for(const {a,b} of walls.segments)consider(obstacleEdgeDistance(origin,direction,a,b));
        for(const obstacle of m2GuideObstacles){
          if(obstacle.rackId!=null&&Number(obstacle.rackId)===origin.id)continue;
          const polygon=obstacle.cadImported&&window.rafexCadGeometryV362?.points(obstacle);
          if(polygon?.length>=3){
            for(let i=0;i<polygon.length;i++)consider(obstacleEdgeDistance(origin,direction,polygon[i],polygon[(i+1)%polygon.length]));
          }else consider(obstacleRectDistance(origin,direction,obstacle));
        }
        if(Number.isFinite(limit)&&distance!==0){
          const stop=Math.min(limit,distance),endX=origin.x+stop*direction.x,endY=origin.y+stop*direction.y;
          const cellSize=m2PerfSpatialTable.cellSize;
          const cellCount=(Math.abs(endX-origin.x)/cellSize+2)*(Math.abs(endY-origin.y)/cellSize+2);
          const candidates=cellCount>m2EditingIndex.records.size?m2EditingIndex.records.values():
            m2IndexedViewportEntries({left:Math.min(origin.x,endX)-.001,right:Math.max(origin.x,endX)+.001,
              top:Math.min(origin.y,endY)-.001,bottom:Math.max(origin.y,endY)+.001});
          for(const {rack} of candidates){
            if(Number(rack.id)===origin.id||rack.staged)continue;
            consider(obstacleRectDistance(origin,direction,rack,m2RackVisualSideOverhang(rack)));
          }
        }
        return Number.isFinite(distance)?{x:origin.x+distance*direction.x,y:origin.y+distance*direction.y,distance}:null;
      }
      function m2PaintRackCenterGuide(layer,id){
        function clear(){m2CenterGuide?.remove();m2CenterGuide=null;}
        const state=m2LayoutState,drag=state.drag,scale=Number(state.scale);
        if(!layer||id==null||!(scale>0)||drag&&!drag.pendingSelectionV148||window.rafexViewportV248?.exporting){clear();return;}
        if(!m2EditingIndexReady(state.racks)){clear();return;}
        const source=m2IndexedRackById(id);
        if(!source){clear();return;}
        const center=rack=>({id:Number(rack.id),x:Number(rack.x)+Number(rack.w)/2,y:Number(rack.y)+Number(rack.h)/2});
        const revision=m2EditingIndex.revision;
        if(m2CenterRackRevision!==revision){
          m2RackCenters=Array.from(m2EditingIndex.records.values(),record=>record.rack)
            .filter(rack=>!rack.staged).map(center).filter(point=>Number.isFinite(point.x)&&Number.isFinite(point.y))
            .sort((a,b)=>a.x-b.x||a.id-b.id);
          m2GuideObstacles=m2LayoutSymbols.filter(symbol=>symbol.type==='column'||symbol.type==='barrier'||symbol.blocking);
          m2CenterRackRevision=revision;
        }
        const a=center(source);
        if(!Number.isFinite(a.x)||!Number.isFinite(a.y)){clear();return;}
        const ids=m2MultiSelect.rackIds;
        const otherId=ids.size===2&&ids.has(source.id)?[...ids].find(value=>value!==source.id):null;
        const other=otherId==null?null:m2IndexedRackById(otherId);
        const target=other?center(other):nearestRackCenter(m2RackCenters,a);
        const walls=m2PerfWallGeometryTable(),key=[revision,walls.version,scale,a.id,target?.id].join(':');
        if(m2CenterGuide?.parentNode===layer&&m2CenterGuide.dataset.signature===key)return;
        let b=null;
        if(target){
          const dx=target.x-a.x,dy=target.y-a.y,limit=Math.hypot(dx,dy);
          if(limit>0)b=m2FirstGuideObstacle(a,{x:dx/limit,y:dy/limit},limit,walls);
          else if(limit===0)b={...a,distance:0};
        }else{
          const angle=(Number(source.angle)||0)*Math.PI/180,cos=Math.cos(angle),sin=Math.sin(angle);
          for(const direction of [{x:cos,y:sin},{x:-cos,y:-sin},{x:-sin,y:cos},{x:sin,y:-cos}]){
            const hit=m2FirstGuideObstacle(a,direction,Infinity,walls);
            if(hit&&(!b||hit.distance<b.distance))b=hit;
          }
        }
        clear();
        if(!b)return;
        const g=document.createElementNS('http://www.w3.org/2000/svg','g');
        const mm=Math.round(b.distance/scale),label=fmt(mm)+' mm';
        g.dataset.signature=key;g.dataset.rackCenterDistance=String(mm);g.dataset.rackCenterFrom=String(a.id);
        g.setAttribute('pointer-events','none');g.setAttribute('role','img');g.setAttribute('aria-label','İlk engele olan mesafe '+label);
        g.innerHTML='<line x1="'+a.x+'" y1="'+a.y+'" x2="'+b.x+'" y2="'+b.y+'" stroke="#1064a5" stroke-width="2" stroke-dasharray="5 3" vector-effect="non-scaling-stroke"/>'
          +'<circle cx="'+a.x+'" cy="'+a.y+'" r="3" fill="#1064a5" stroke="#fff" vector-effect="non-scaling-stroke"/>'
          +'<circle cx="'+b.x+'" cy="'+b.y+'" r="3" fill="#1064a5" stroke="#fff" vector-effect="non-scaling-stroke"/>'
          +'<text x="'+((a.x+b.x)/2)+'" y="'+((a.y+b.y)/2-9)+'" text-anchor="middle" font-size="12" font-weight="800" fill="#104875" stroke="#fff" stroke-width="4" paint-order="stroke" stroke-linejoin="round">'+label+'</text>';
        layer.appendChild(g);m2CenterGuide=g;
      }
      function m2PaintSelectionV148(rackId){`);
  replace('window.rafexFitNameplatesV136?.(Array.from(changedV148));}',
    'window.rafexFitNameplatesV136?.(Array.from(changedV148));} window.rafexSyncSeparateButtonV145?.();m2PaintRackCenterGuide(layer,rackId);');
  replace('m2PerfRefreshLayoutDomTable(layer);\n        const symbolsV135=',
    'm2PerfRefreshLayoutDomTable(layer);\n        window.rafexSyncSeparateButtonV145?.();\n        const symbolsV135=');
  replace('window.rafexDimensionLayoutV499?.(layer);\n        const areaDimsButton',
    'window.rafexDimensionLayoutV499?.(layer);\n        m2PaintRackCenterGuide(layer,m2LayoutState.selected);\n        const areaDimsButton');
  replace('drag.pendingSelectionV148=false;m2PushFastDragUndo(drag);',
    'drag.pendingSelectionV148=false;m2PaintRackCenterGuide(null,null);m2PushFastDragUndo(drag);');
  return html;
}

export function restoreEnteringRackDetails(html){
  if(html.includes('rafexViewportV248?.prepareDrag?.(drag)'))return html;
  const replace=(before,after)=>{
    if(!html.includes(before))throw Error('Rack detail restoration anchor missing: '+before);
    html=html.replace(before,()=>after);
  };
  replace('drag.pendingSelectionV148=false;m2PushFastDragUndo(drag);',
    'drag.pendingSelectionV148=false;m2PushFastDragUndo(drag);window.rafexViewportV248?.prepareDrag?.(drag);');
  replace('if(drag)try{drag.node.releasePointerCapture(drag.id)}catch(_){}',
    'if(drag){try{drag.node.releasePointerCapture(drag.id)}catch(_){}window.rafexViewportV248?.schedule();}');
  return html;
}

export function limitLayoutClickWork(html){
  if(html.includes('function m2IndexedGapBounds(rack)'))return html;
  const replace=(before,after)=>{
    if(!html.includes(before))throw Error('Indexed selection anchor missing: '+before);
    html=html.replace(before,()=>after);
  };
  replace('const pendingV148=!rack.freePlacement&&!rack.staged&&!(groupMembers||[]).some(origin=>{const member=m2LayoutState.racks.find(r=>r.id===origin.id);return member?.freePlacement||member?.staged});',
    'const pendingV148=true;');
  replace('const id = Number(rackNode.dataset.rack), rack = m2LayoutState.racks.find((item) => item.id === id);',
    'const id = Number(rackNode.dataset.rack), rack = m2IndexedRackByExactId(id);if(!rack)return;');
  const pointerDetails=html.indexOf('            const selectionState=m2LayoutState;',html.indexOf('if(pendingV148?.pendingSelectionV148){'));
  const pointerDetailsEnd=html.indexOf('            });return;',pointerDetails);
  if(pointerDetails<0||pointerDetailsEnd<0)throw Error('Missing selection pointer-up details');
  html=html.slice(0,pointerDetails)+'            m2RenderSelectionOnly();return;'+html.slice(pointerDetailsEnd+'            });return;'.length);
  replace('&&!m2LayoutState.drag&&!Object.keys(m2PinnedDimensionsByRack||{}).length)',
    '&&!m2LayoutState.drag)');
  replace(`            if(rack){
              const overlay=m2PerfEnsureDragOverlay(layer,id);
              overlay.innerHTML=m2WallDistanceGuides(rack,{left:true,right:true,top:true,bottom:true,gap:true})+m2RackDistanceGuide(rack)+m2ColumnDistanceGuide(rack);
              window.rafexDimensionLayoutV499?.(overlay);
            }`, `            const overlay=m2PerfEnsureDragOverlay(layer,id);
            overlay.innerHTML=rack?m2WallDistanceGuides(rack,{left:true,right:true,top:true,bottom:true,gap:true})+m2RackDistanceGuide(rack)+m2ColumnDistanceGuide(rack):m2PinnedLayoutRacks().map(pinned=>{
              const pins=m2PinnedForRack(pinned.id);
              return m2WallDistanceGuides(pinned,pins)+(pins.gap?m2RackDistanceGuide(pinned)+m2ColumnDistanceGuide(pinned):'');
            }).join('');
            window.rafexDimensionLayoutV499?.(overlay);`);
  replace('distanceBounds:new Map(),distanceGrid:new Map()};','distanceBounds:new Map(),distanceGrid:new Map(),gapBasis:null};');
  replace('m2EditingIndex.racks=racks;','m2EditingIndex.racks=racks;m2EditingIndex.gapBasis=m2LayoutState.rackGapBasis;');
  replace('function m2IndexedGapCandidates(bounds,racks){',`function m2IndexedViewportEntries(bounds){
        const {grid,cellSize}=m2PerfSpatialTable,ids=new Set();
        for(let x=Math.floor(bounds.left/cellSize);x<=Math.floor(bounds.right/cellSize);x++)
          for(let y=Math.floor(bounds.top/cellSize);y<=Math.floor(bounds.bottom/cellSize);y++)
            for(const id of grid.get(x+':'+y)||[])ids.add(id);
        return Array.from(ids,id=>m2EditingIndex.records.get(id));
      }
      function m2IndexedGapBounds(rack){
        const record=m2EditingIndex.records.get(rack.id);
        if(!m2LayoutState.drag&&m2EditingIndexReady(m2LayoutState.racks)&&record?.rack===rack&&m2EditingIndex.gapBasis===m2LayoutState.rackGapBasis)return record.gap;
        return m2GapBoundsV346(rack);
      }
      function m2IndexedRackBounds(rack){
        const record=m2EditingIndex.records.get(rack.id);
        if(!m2LayoutState.drag&&m2EditingIndexReady(m2LayoutState.racks)&&record?.rack===rack)return record.bounds;
        return m2RackBounds(rack);
      }
      function m2IndexedGapCandidates(bounds,racks,direction){`);
  replace('        for(let y=Math.floor(bounds.top/25);y<=Math.floor(bounds.bottom/25);y++)for(const id of m2EditingIndex.rows.get(y)||[])ids.add(id);',
    `        if(!m2EditingIndexReady(racks)||m2EditingIndex.gapBasis!==m2LayoutState.rackGapBasis)return racks;
        if(!direction||direction==='left'||direction==='right')for(let y=Math.floor(bounds.top/25);y<=Math.floor(bounds.bottom/25);y++)for(const id of m2EditingIndex.rows.get(y)||[])ids.add(id);`);
  replace('        for(let x=Math.floor(bounds.left/25);x<=Math.floor(bounds.right/25);x++)for(const id of m2EditingIndex.columns.get(x)||[])ids.add(id);\n        if(m2EditingIndex.records.size!==racks.length)return racks;',
    `        if(!direction||direction==='top'||direction==='bottom')for(let x=Math.floor(bounds.left/25);x<=Math.floor(bounds.right/25);x++)for(const id of m2EditingIndex.columns.get(x)||[])ids.add(id);`);
  replace('m2IndexedGapCandidates(a,table.racks),other=>m2GapBoundsV346(other),', 'm2IndexedGapCandidates(a,table.racks),m2IndexedGapBounds,');
  replace('m2IndexedGapCandidates(bounds,table.racks),m2GapBoundsV346,','m2IndexedGapCandidates(bounds,table.racks),m2IndexedGapBounds,');
  replace('const a=m2CombinedGapBoundsV346(rack);\n  return m2LayoutState.racks.some(other=>other.id!==rack.id&&!(rack.joinGroup&&rack.joinGroup===other.joinGroup)&&blocksWall(a,m2GapBoundsV346(other),d,item.px));',
    `const a=m2CombinedGapBoundsV346(rack),racks=m2LayoutState.racks;
  const candidates=m2LayoutState.drag?racks:m2IndexedGapCandidates(a,racks,d);
  return candidates.some(other=>other.id!==rack.id&&!(rack.joinGroup&&rack.joinGroup===other.joinGroup)&&blocksWall(a,m2IndexedGapBounds(other),d,item.px));`);
  replace('const b=m2GapBoundsV346(r);return Math.min(b.right-b.left,b.bottom-b.top)',
    'const b=m2IndexedGapBounds(r);return Math.min(b.right-b.left,b.bottom-b.top)');
  replace('boxes=(selectedMembers||m2JoinedRackMembers(rack)).map((member)=>m2RackBounds(member));',
    'boxes=(selectedMembers||m2JoinedRackMembers(rack)).map(m2IndexedRackBounds);');
  replace('m2JoinedRackMembers(rack),boxes=selected.map(m2GapBoundsV346);','m2JoinedRackMembers(rack),boxes=selected.map(m2IndexedGapBounds);');
  replace('const boxes=m2MovementMembersV267(rack).map(m2GapBoundsV346);','const boxes=m2MovementMembersV267(rack).map(m2IndexedGapBounds);');
  replace('const box=m2WallMovementBoundsV552(rack),actual=m2ActualWallsV228(box)',
    'const box=distanceBox,actual=m2ActualWallsV228(box)');
  replace('const other=table.racks.find(r=>Number(r.id)===Number(id)),bounds=m2LayoutState.rackGapBasis===\'frame\'&&other?m2GapBoundsV346(other):table.bounds.get(Number(id));',
    'const other=m2LayoutState.rackGapBasis===\'frame\'?m2IndexedRackById(id):null,bounds=other?m2IndexedGapBounds(other):table.bounds.get(Number(id));');
  replace('node.querySelectorAll("[data-rack]").forEach(function(group){decorateRack(group,scale,racksById.get(Number(group.getAttribute("data-rack"))))})',
    'node.querySelectorAll("[data-rack]:not([data-rack-viewport-body])").forEach(function(group){decorateRack(group,scale,racksById.get(Number(group.getAttribute("data-rack"))))})');
  replace('const rect=group?.querySelector(".m2-layout-rack"),color=group?.dataset.typeColor',
    'const rect=group?.matches("[data-rack-viewport-body]")?group:group?.querySelector(".m2-layout-rack"),color=group?.dataset.typeColor');
  replace(String.raw`const starts=/<g\s+data-rack="([^"]+)"[^>]*>/g;`,
    String.raw`const starts=/<(g|path)\s+data-rack="([^"]+)"[^>]*>/g;`);
  replace(String.raw`      const tags=/<\/?g(?=[\s>])[^>]*>/g;tags.lastIndex=starts.lastIndex;
      let depth=1,tag;
      while(depth&&(tag=tags.exec(html)))depth+=tag[0].startsWith('</')?-1:tag[0].endsWith('/>')?0:1;
      if(depth)break;
      const end=tags.lastIndex,raw=html.slice(match.index,end),previous=old.get(match[1]);`,
    String.raw`      let end=starts.lastIndex;
      if(match[1]==='g'){
        const tags=/<\/?g(?=[\s>])[^>]*>/g;tags.lastIndex=end;
        let depth=1,tag;
        while(depth&&(tag=tags.exec(html)))depth+=tag[0].startsWith('</')?-1:tag[0].endsWith('/>')?0:1;
        if(depth)break;
        end=tags.lastIndex;
      }
      const raw=html.slice(match.index,end),previous=old.get(match[2]);`);
  replace('}else{parts.push(raw);freshMarkup.set(match[1],raw);}',
    '}else{parts.push(raw);freshMarkup.set(match[2],raw);}');
  replace('liveIdsV212.add(rack.id);if(visibleV248&&!visibleV248.has(Number(rack.id)))return;',`liveIdsV212.add(rack.id);
          if(visibleV248&&!visibleV248.has(Number(rack.id))){
            const {x,y,w,h}=rack,cx=x+w/2,cy=y+h/2,color=m2TypeColor(rack.typeName);
            const selected=rack.id===m2LayoutState.selected||m2MultiSelect.rackIds.has(rack.id);
            html+='<path data-rack="'+rack.id+'" data-rack-viewport-body="" data-type-color="'+color+'" class="m2-layout-rack'+(selected?' selected':'')+'" transform="rotate('+(Number(rack.angle)||0)+' '+cx+' '+cy+')" d="M'+x+' '+y+'h'+w+'v'+h+'h'+(-w)+'Z" fill="'+color+'" fill-opacity="'+(selected?'.22':'.14')+'" stroke="'+color+'" vector-effect="non-scaling-stroke"/>';
            return;
          }`);
  return html;
}


export function shareLayoutPlanGeometry(html){
  const replace=(before,after)=>{
    if(!html.includes(before))throw Error('Shared plan geometry anchor missing: '+before);
    html=html.replace(before,()=>after);
  };
  replace('        const rackCacheV212=window.rafexCommonPerfV212.racks;',
    `        const rackCacheV212=window.rafexCommonPerfV212.racks;
        const planSvg=layer.ownerSVGElement,exporting=window.rafexViewportV248?.exporting;
        const sharedPlans=!exporting&&!planSvg?.hasAttribute('data-canvas144')&&m2LayoutState.racks.length>=80;
        const templateRegistry=sharedPlans&&m2SharedPlanRegistry(planSvg);
        const usedPlans=new Set();`);
  replace('const globalKeyV212=JSON.stringify([m2LayoutState.scale,',
    'const globalKeyV212=JSON.stringify([Boolean(templateRegistry),m2LayoutState.scale,');
  replace('if(cachedV212?.key===keyV212){html+=cachedV212.html;',
    'if(cachedV212?.key===keyV212&&(!cachedV212.plan||templateRegistry?.templates?.get(cachedV212.plan.key)===cachedV212.plan)){if(cachedV212.plan)usedPlans.add(cachedV212.plan);html+=window.rafexRetainKnownRackV133?.(layer,rack.id,cachedV212)||cachedV212.html;');
  replace("const rackHtmlV212=(()=>{let html='';","let planTemplate=null;const rackHtmlV212=(()=>{let html='';");
  replace('          html+=window.rafexRenderPlanV143({...savedPlanV143,shared:window.rafexDepthSharedV524(rack)},{x:rack.x,y:rack.y,scale:planScaleV143});',
    `          const geometry={...savedPlanV143,shared:window.rafexDepthSharedV524(rack)};
          if(templateRegistry){
            planTemplate=m2SharedPlanTemplate(templateRegistry,geometry);
            usedPlans.add(planTemplate);
            html+='<use class="rafex-plan-detail-v143" href="#'+planTemplate.id+'" transform="translate('+rack.x+' '+rack.y+') scale('+planScaleV143+')" data-plan-width-mm="'+geometry.width+'" data-plan-depth-mm="'+geometry.length+'"/>';
          }else html+=window.rafexRenderPlanV143(geometry,{x:rack.x,y:rack.y,scale:planScaleV143});`);
  replace('{key:keyV212,html:rackHtmlV212}',"{key:keyV212,html:rackHtmlV212,plan:planTemplate,groupEnd:rackHtmlV212.lastIndexOf('</g>')+4}");
  replace('window.rafexCommitLayoutV133(layer,html); m2PerfRefreshLayoutDomTable(layer);',
    'window.rafexCommitLayoutV133(layer,html);if(templateRegistry)m2PruneSharedPlans(templateRegistry,usedPlans);else m2SharedPlanRegistries.get(planSvg)?.defs.remove();m2PerfRefreshLayoutDomTable(layer);');
  replace('      function m2QueueLayoutRender() {',`      const m2SharedPlanRegistries=new WeakMap();
      let m2SharedPlanNextId=0;
      function m2SharedPlanRegistry(svg){
        if(!svg)return null;
        let registry=m2SharedPlanRegistries.get(svg);
        if(registry?.defs.parentNode===svg)return registry;
        const defs=document.createElementNS("http://www.w3.org/2000/svg","defs");
        defs.setAttribute("data-rafex-shared-plans","");
        svg.prepend(defs);
        registry={defs,templates:new Map()};
        m2SharedPlanRegistries.set(svg,registry);
        return registry;
      }
      function m2SharedPlanTemplate(registry,geometry){
        const key=JSON.stringify(geometry);
        let template=registry.templates.get(key);
        if(template)return template;
        const id="rafex-shared-plan-"+(++m2SharedPlanNextId);
        const node=document.createElementNS("http://www.w3.org/2000/svg","g");
        node.id=id;
        node.innerHTML=window.rafexRenderPlanV143(geometry);
        registry.defs.append(node);
        template={id,node,key};
        registry.templates.set(key,template);
        return template;
      }
      function m2PruneSharedPlans(registry,used){
        for(const template of registry.templates.values())if(!used.has(template)){
          template.node.remove();
          registry.templates.delete(template.key);
        }
      }
      function m2QueueLayoutRender() {`);
  replace('  const markup = new WeakMap();\n  window.rafexCommitLayoutV133=',`  const markup = new WeakMap(),groupTransforms=new WeakMap();
  window.rafexRetainKnownRackV133=function(layer,id,entry){
    const node=m2PerfRackDomTable.get(Number(id))?.node;
    if(node?.parentNode!==layer||markup.get(node)!==entry.html.slice(0,entry.groupEnd)||
      (node.getAttribute('transform')||'')!==groupTransforms.get(node))return null;
    return '<g data-rafex-known-rack="'+Number(id)+'"></g>'+entry.html.slice(entry.groupEnd);
  };
  window.rafexCommitLayoutV133=`);
  replace('if(freshMarkup.has(fresh.dataset.rack))markup.set(fresh,freshMarkup.get(fresh.dataset.rack));',
    'if(freshMarkup.has(fresh.dataset.rack)){markup.set(fresh,freshMarkup.get(fresh.dataset.rack));groupTransforms.set(fresh,fresh.getAttribute("transform")||"");}');
  replace('const desiredV135=Array.from(buffer.childNodes).map(node=>node.nodeType===1&&node.hasAttribute(\'data-rafex-retain-v133\')?retained[Number(node.dataset.rafexRetainV133)]:node);',`    const desiredV135=Array.from(buffer.childNodes).map(node=>{
      if(node.nodeType!==1)return node;
      if(node.hasAttribute('data-rafex-retain-v133'))return retained[Number(node.dataset.rafexRetainV133)];
      if(node.hasAttribute('data-rafex-known-rack'))return old.get(node.dataset.rafexKnownRack);
      return node;
    });`);
  replace('<div class="m2-floor-canvas-wrap">',
    '<div class="m2-outline-toolbar"><button type="button" id="m2B2BOutlineButton" aria-pressed="false" onclick="m2ToggleB2BOutline()">B2B Çizgi Görünümü</button></div><div class="m2-floor-canvas-wrap">');
  replace('      const m2SharedPlanRegistries=new WeakMap();',`      let m2B2BOutline=false;
      function m2ToggleB2BOutline(){
        m2B2BOutline=!m2B2BOutline;
        const button=$("m2B2BOutlineButton");
        button.setAttribute("aria-pressed",String(m2B2BOutline));
        button.textContent=m2B2BOutline?"Ayrıntılı Görünüme Dön":"B2B Çizgi Görünümü";
        m2RenderLayout();
      }
      function m2B2BOutlineRack(rack,index){
        const {id,x,y,w,h}=rack,angle=Number(rack.angle)||0,cx=x+w/2,cy=y+h/2;
        const selected=id===m2LayoutState.selected||m2MultiSelect.rackIds.has(id);
        const name=String(rack.blockName||"").trim()||rack.typeName||("RAF "+(index+1));
        const color=m2TypeColor(rack.typeName);
        const layout=rack.b2bLayout;
        const double=Number(layout.rowCount)===2||(layout.rowCount==null&&rack.b2b?.rowType==="double");
        const palletDepth=Number(layout.palletDepth)||Number(rack.palD)||1200;
        const gap=Math.max(0,(Number(layout.rowGap)||0)-2*(Number(layout.palletOverhang)||0));
        const rowHeight=h*palletDepth/(2*palletDepth+gap);
        const rows=double?\`<rect class="m2-b2b-outline-row" x="\${x}" y="\${y}" width="\${w}" height="\${rowHeight}"/><rect class="m2-b2b-outline-row" x="\${x}" y="\${y+h-rowHeight}" width="\${w}" height="\${rowHeight}"/>\`:"";
        const footMm=m2B2BFootWidth(rack);
        const footW=footMm*w/Math.max(1,(Number(layout.sectionWidth)||0)+2*footMm);
        const depthScale=(double?rowHeight:h)/palletDepth;
        const frameDepth=Math.min(palletDepth,Number(layout.frameDepth)||palletDepth);
        const frameInset=Math.max(0,(palletDepth-frameDepth)/2)*depthScale;
        const footH=Math.min(frameDepth/2,footMm===127?105:80)*depthScale;
        let feetPath="";
        for(const rowY of double?[y,y+h-rowHeight]:[y]){
          const front=rowY+frameInset,back=front+frameDepth*depthScale-footH;
          for(const left of [x,x+w-footW])for(const top of [front,back]){
            feetPath+="M"+left+" "+top+"h"+footW+"v"+footH+"h"+(-footW)+"z";
          }
        }
        return \`<g data-rack="\${id}" data-rack-type="\${esc(rack.typeName||name)}" data-type-color="\${color}" data-rafex-b2b-outline="\${double?"double":"single"}" transform="rotate(\${angle} \${cx} \${cy})"><rect class="m2-layout-rack\${selected?" selected":""}" x="\${x}" y="\${y}" width="\${w}" height="\${h}"/>\${rows}<path class="m2-b2b-outline-feet" d="\${feetPath}"/></g>\`;
      }
      const m2SharedPlanRegistries=new WeakMap();`);
  replace('          const dimensionsV212=',`          if(m2B2BOutline&&!exporting&&rack.b2bLayout&&!rack.b2b?.mr&&rack.rafexSystem!=="mr"){
            html+=m2B2BOutlineRack(rack,index);
            return;
          }
          const dimensionsV212=`);
  replace('        const sharedPlans=!exporting','        planSvg?.toggleAttribute("data-rafex-b2b-outline-view",m2B2BOutline&&!exporting);\n        const sharedPlans=!exporting');
  const outlineCss='<style data-rafex-b2b-outline-style>.m2-outline-toolbar{display:flex;flex-wrap:wrap;align-items:stretch;justify-content:flex-start;gap:8px;margin:0 0 6px}.m2-outline-toolbar button{background:#f1f6f2;border:1px solid #b8cbbd;color:#194a35}.m2-outline-toolbar button[aria-pressed="true"]{background:#194a35;color:#fff}[data-rafex-b2b-outline]>.m2-layout-rack{fill:transparent!important;stroke:#305548!important;stroke-width:1;vector-effect:non-scaling-stroke}[data-rafex-b2b-outline]>.m2-layout-rack.selected{stroke:#e05524!important;stroke-width:2.5!important}[data-rafex-b2b-outline="double"]>.m2-layout-rack,[data-rafex-b2b-outline="double"]>.m2-layout-rack.selected{stroke:transparent!important}[data-rafex-b2b-outline]>.m2-b2b-outline-row{fill:none;stroke:#305548;stroke-width:1;vector-effect:non-scaling-stroke;pointer-events:none}[data-rafex-b2b-outline]>.m2-layout-rack.selected~.m2-b2b-outline-row{stroke:#e05524;stroke-width:2.5}[data-rafex-b2b-outline]>.m2-b2b-outline-feet{fill:#305548;pointer-events:none}</style>';
  replace('</head>',outlineCss+'</head>');
  const sharedFeetStart=html.indexOf('  function renderSharedFeet(state,svg){');
  const sharedFeetEnd=html.indexOf('  function decorate(){',sharedFeetStart);
  if(sharedFeetStart<0||sharedFeetEnd<0)throw Error('Shared frame layer missing');
  html=html.slice(0,sharedFeetStart)+`  const m2SharedFootHolders=new WeakMap();
  function renderSharedFeet(state,svg){
    const ns="http://www.w3.org/2000/svg";
    let layer=svg.querySelector(':scope > .rafex-shared-foot-layer-v60');
    if(!layer){
      layer=document.createElementNS(ns,'g');
      layer.setAttribute('class','rafex-shared-foot-layer-v60');
      layer.setAttribute('pointer-events','none');
    }
    const keep=new Set();
    let cursor=layer.firstChild;
    svg.querySelectorAll('[data-rack]').forEach(group=>{
      const signature=group.__uprightSignatureV133;
      let entry=m2SharedFootHolders.get(group);
      if(!entry||entry.signature!==signature){
        const profiles=group.querySelectorAll('.m2-b2b-plan-upright:not(.rafex-profile-merge-source-v61)');
        const holder=profiles.length?document.createElementNS(ns,'g'):null;
        if(holder){
          holder.setAttribute('data-shared-foot',group.getAttribute('data-rack'));
          profiles.forEach(source=>{
            const clone=source.cloneNode(true);
            clone.removeAttribute('id');
            clone.classList.add('rafex-shared-upright-v60');
            clone.style.setProperty('opacity','1','important');
            holder.appendChild(clone);
          });
        }
        entry={holder,signature};
        m2SharedFootHolders.set(group,entry);
      }
      const {holder}=entry;
      if(!holder)return;
      const transform=group.getAttribute('transform')||'';
      if(holder.getAttribute('transform')!==transform)holder.setAttribute('transform',transform);
      keep.add(holder);
      if(holder===cursor)cursor=cursor.nextSibling;
      else layer.insertBefore(holder,cursor);
    });
    for(const child of [...layer.children])if(!keep.has(child))child.remove();
    if(!keep.size)layer.remove();
    else if(svg.lastChild!==layer)svg.appendChild(layer);
  }
`+html.slice(sharedFeetEnd);
  const palletStart=html.indexOf('              for (let pallet = 0;',html.indexOf('const rackHtmlV212='));
  const palletEnd=html.indexOf('            const variantLabelV305=',palletStart);
  const rowEnd=html.lastIndexOf('            }',palletEnd);
  if(palletStart<0||palletEnd<0||rowEnd<palletStart)throw Error('Pallet row geometry missing');
  const originalPalletRow=html.slice(palletStart,rowEnd);
  const loop=originalPalletRow
    .replace('if(m2ColumnPalletBlockedV504(rack,row,pallet))continue;','if(blocked.has(pallet))continue;')
    .replace('rack.x + uprightW','uprightW')
    .replaceAll('palletY','0')
    .replaceAll('html+=','rowHtml+=')
    .replaceAll('html +=','rowHtml +=')
    .replace(/const trayAccessory=.*?trayTotal=/,'const trayTotal=');
  html=html.slice(0,palletStart)+`              if(!sharedPlans){
${originalPalletRow}              }else{
              const blocked=new Set((rack.columnPassageV504?.slots||[]).filter(slot=>slot.row===row).map(slot=>slot.pallet));
              const trayAccessory=rack.b2b?.mr&&(rack.b2b.accessories||[]).find(item=>item?.type==='tray'&&(item.levels||[]).length);
              const trayPieces=trayAccessory&&typeof mrTrayPlanV5==='function'?mrTrayPlanV5(Number(rack.b2b.width)||layout.palletWidth,Number(trayAccessory.width)||300).pieces:[];
              const rowKey=JSON.stringify([layout.palletCount,uprightW,planGapPx,planPalletW,palletH,!!rack.b2b?.mr,rack.b2b?.showPallets!==false,trayPieces,[...blocked]]);
              let rowHtml=m2PalletRowTemplates.get(rowKey);
              if(rowHtml===undefined){
                rowHtml='';
${loop}                if(m2PalletRowTemplates.size>=256)m2PalletRowTemplates.delete(m2PalletRowTemplates.keys().next().value);
                m2PalletRowTemplates.set(rowKey,rowHtml);
              }
              if(rowHtml)html+='<g transform="translate('+rack.x+' '+palletY+')">'+rowHtml+'</g>';
              }
`+html.slice(rowEnd);
  return html.replace('const m2SharedPlanRegistries=new WeakMap();','const m2SharedPlanRegistries=new WeakMap(),m2PalletRowTemplates=new Map();');
}

export function removeInvisiblePlanLines(html){
  const start=html.indexOf('const rackHtmlV212='),end=html.indexOf('rackCacheV212.set(rack.id',start);
  if(start<0||end<0)throw Error('Rack SVG template missing');
  const before=html.slice(start,end);
  // The editor and PDF stylesheet already hide these two sets of internal lines.
  // Keep the pallet/tray outlines and every interactive element.
  const after=before.replace(/<line\b[^>]*\bclass="(?:m2-b2b-plan-pallet-line|m2-mr-plan-tray-fold)"[^>]*\/>/g,'');
  if(after===before)throw Error('Hidden pallet and tray lines missing');
  return html.slice(0,start)+after+html.slice(end);
}

export function cacheLayoutInventory(html){
  const replace=(before,after)=>{
    if(!html.includes(before))throw Error('Layout inventory anchor missing: '+before);
    html=html.replace(before,()=>after);
  };
  replace('      let m2LayoutTotals=null;',
    `      let m2LayoutTotals=null,m2InventoryRevision=0;
      function m2InvalidateLayoutInventory(){m2InventoryRevision++;m2LayoutTotals=null;}
      function m2InventoryInputs(){
        return [m2InventoryRevision,m2LayoutState,m2LayoutState.racks,m2LayoutState.racks.length,
          m2LayoutSymbols,m2LayoutSymbols.length,m2LayoutState.rafexRegionsV426];
      }
      function m2SameInventoryInputs(a,b){return Boolean(a&&b&&a.every((value,i)=>value===b[i]));}
      function m2InventoryUsesPosition(){
        return Boolean(m2LayoutState.rafexRegionsV426?.length||
          m2LayoutSymbols.some(symbol=>symbol.type==="column"||symbol.type==="barrier"));
      }`);
  replace('function m2PushUndo(label){m2UndoHistory.push(m2UndoSnapshot(label));',
    `function m2PushUndo(label){
        if(!/^(?:Ölçü yerini taşı|Arası ölçü türü)$/.test(label))m2InvalidateLayoutInventory();
        m2UndoHistory.push(m2UndoSnapshot(label));`);
  replace('const snapshot=m2UndoHistory.pop();if(!snapshot){m2UpdateUndoButton();return;}',
    'const snapshot=m2UndoHistory.pop();if(!snapshot){m2UpdateUndoButton();return;}m2InvalidateLayoutInventory();');
  replace('const racks=m2LayoutState.racks;\n        if(m2LayoutTotals?.racks===racks&&m2LayoutTotals.count===racks.length)return m2LayoutTotals;',
    'const racks=m2LayoutState.racks,inputs=m2InventoryInputs();\n        if(m2SameInventoryInputs(m2LayoutTotals?.inputs,inputs))return m2LayoutTotals;');
  replace('return m2LayoutTotals={racks,count:racks.length,pallets,feet};',
    'return m2LayoutTotals={inputs,pallets,feet};');
  replace('{m2LayoutTotals=null;m2SyncEditingIndex();}', 'm2SyncEditingIndex();');
  replace('for(const member of members)if(m2UpdateIndexedRack(member))m2LayoutTotals=null;',
    'for(const member of members)m2UpdateIndexedRack(member);');
  replace('if (!targets.length) return;\n        targets.forEach((rack) => {',
    'if (!targets.length) return;\n        m2InvalidateLayoutInventory();\n        targets.forEach((rack) => {');
  replace('function render(force){\n    var host=document.getElementById(\'m2LayoutProductList\');if(!host)return false;\n    window.rafexRegionsV179?.sync?.();',
    `let previousInventoryInputs=null,previousInventoryHost=null;
  function render(force){
    var host=document.getElementById('m2LayoutProductList');if(!host)return false;
    if(window.rafexProjectPaintPendingV271?.())return true;
    const inputs=m2InventoryInputs();
    if(force!==true&&host===previousInventoryHost&&host.dataset.rafexInventoryStable==='v46'&&m2SameInventoryInputs(previousInventoryInputs,inputs))return true;
    window.rafexRegionsV179?.sync?.();
    previousInventoryInputs=m2InventoryInputs();previousInventoryHost=host;`);
  replace('if(revision===refreshedRevision)return;refreshedRevision=revision;syncV428();m2RenderLayoutProductList();draw();',
    'if(revision===refreshedRevision)return;refreshedRevision=revision;if(m2InventoryUsesPosition()){m2InvalidateLayoutInventory();syncV428();m2RenderLayoutProductList();draw();}');
  replace('if(!interactiveRender&&!window.rafexViewportV248?.viewportOnly&&!m2LargeSelectionRender){m2RenderLayoutProductList();const placingRack=m2LayoutState.racks.some((rack)=>rack?.staged||rack?.freePlacement);if(!placingRack)m2ScheduleReportRefresh(650);}',
    'if(!interactiveRender&&!window.rafexViewportV248?.viewportOnly&&!m2LargeSelectionRender&&!m2SameInventoryInputs(m2LastLayoutInventoryInputs,m2InventoryInputs())){m2RenderLayoutProductList();const placingRack=m2LayoutState.racks.some((rack)=>rack?.staged||rack?.freePlacement);if(!placingRack){m2LastLayoutInventoryInputs=m2InventoryInputs();m2ScheduleReportRefresh(650);}}');
  replace('let m2LayoutTotals=null,m2InventoryRevision=0;',
    'let m2LayoutTotals=null,m2LastLayoutInventoryInputs=null,m2InventoryRevision=0;');
  replace('if(!interactiveRender&&!window.rafexViewportV248?.viewportOnly)m2RenderSelectedRackInfo();',
    `if(!window.rafexViewportV248?.viewportOnly){
          if(!interactiveRender)m2RenderSelectedRackInfo();
          else if(!m2SameInventoryInputs(m2LayoutTotals?.inputs,m2InventoryInputs())){
            const count=fmt(m2ReadLayoutTotals().pallets);
            for(const total of document.querySelectorAll("#rafexLayoutPalletTotalV342 strong, #m2SelectedRackInfo .m2-selected-pallet-total strong")){
              if(total.textContent!==count)total.textContent=count;
            }
          }
        }`);
  return html;
}

export function addCanvasLayoutTrial(html){
  const at=html.lastIndexOf('</body>');
  if(at<0)throw Error('Canvas trial body missing');
  const runtime=fs.readFileSync(new URL('./canvas-layout-trial.js',import.meta.url),'utf8');
  return html.slice(0,at)+'<script data-canvas-layout-trial>'+runtime+'</script>'+html.slice(at);
}

export function addGroupPlacementWorker(html){
  const replace=(before,after)=>{
    if(!html.includes(before))throw Error('Group worker anchor missing: '+before);
    html=html.replace(before,()=>after);
  };
  const runtime=fs.readFileSync(new URL('./group-placement-runtime.js',import.meta.url),'utf8');
  replace('      function m2ApplyLiveRackDragBaseV266(svg,drag,clientX,clientY){',
    runtime+'\n      function m2ApplyLiveRackDragBaseV266(svg,drag,clientX,clientY,workerResult,workerCompleted=false){');
  replace('const nextX=point.x-drag.dx,nextY=point.y-drag.dy;\n        if(drag.selectionGroup){',
    `const nextX=point.x-drag.dx,nextY=point.y-drag.dy;
        if(!workerCompleted&&m2QueueGroupPlacement(drag,nextX-drag.originX,nextY-drag.originY,result=>{
          const previous=m2MemberFrameV266;
          m2MemberFrameV266=++m2MemberFrameSerialV266;
          try{m2ApplyLiveRackDragBaseV266(svg,drag,clientX,clientY,result,true);}
          finally{m2MemberFrameV266=previous;}
        }))return;
        const workerPosition=workerResult&&m2GroupTranslationValid(drag.groupMembers,workerResult.dx,workerResult.dy)?workerResult:null;
        if(drag.selectionGroup){`);
  replace('adjusted=m2SmoothGroupTranslation(drag.groupMembers,targetDx,targetDy);m2ApplyGroupTranslation',
    'adjusted=workerPosition||m2SmoothGroupTranslation(drag.groupMembers,targetDx,targetDy);m2ApplyGroupTranslation');
  replace('adjusted=freeGroup?m2SmoothFreeGroupTranslation(drag.groupMembers,targetDx,targetDy):m2SmoothGroupTranslation(drag.groupMembers,targetDx,targetDy);',
    'adjusted=freeGroup?m2SmoothFreeGroupTranslation(drag.groupMembers,targetDx,targetDy):workerPosition||m2SmoothGroupTranslation(drag.groupMembers,targetDx,targetDy);');
  replace('m2ApplyLiveRackDrag(svg,drag,clientX,clientY);\n      }\n      function m2ClearMultiSelection',
    'm2CloseGroupPlacement(drag);drag.groupWorkerFlush=true;\n        try{m2ApplyLiveRackDrag(svg,drag,clientX,clientY);}finally{drag.groupWorkerFlush=false;}\n      }\n      function m2ClearMultiSelection');
  return html;
}

export function groupPlacementWorkerSource(){
  return createGroupSolver.toString()+'\n'+wallCuts559.toString()+`
let solver;
self.onmessage=({data})=>{
 if(data.geometry){solver=createGroupSolver(data.geometry,wallCuts559);return;}
 if(solver)self.postMessage(solver.solve(data.startDx,data.startDy,data.targetDx,data.targetDy));
};
`;
}

export function reduceFreeLayoutWork(html){
  const replace=(before,after)=>{
    if(!html.includes(before))throw Error('Free layout work anchor missing: '+before);
    html=html.replace(before,()=>after);
  };
  replace('window.rafexPinRulerV221?.();window.rafexDimensionLayoutV499?.(node);',
    'window.rafexPinRulerV221?.();scheduleCameraDimensions(node);');
  replace('  function expectedViewBox(){',
    `  let cameraDimensionTimer=0,cameraDimensionScale=null,cameraDimensionSvg=null;
  function scheduleCameraDimensions(node){
    const scale=view.w+':'+view.h;
    clearTimeout(cameraDimensionTimer);
    if(node===cameraDimensionSvg&&scale===cameraDimensionScale)return;
    cameraDimensionTimer=setTimeout(()=>{
      if(node!==svg()||!node.isConnected)return;
      cameraDimensionSvg=node;cameraDimensionScale=scale;
      window.rafexDimensionLayoutV499?.(node);
    },140);
  }
  function expectedViewBox(){`);
  replace('      function m2RenderSelectedRackInfo() {',
    `      let m2LayoutTotals=null;
      function m2ReadLayoutTotals(){
        const racks=m2LayoutState.racks;
        if(m2LayoutTotals?.racks===racks&&m2LayoutTotals.count===racks.length)return m2LayoutTotals;
        const byId=new Map(racks.map(rack=>[rack.id,rack]));
        let pallets=0,feet=0;
        for(const rack of racks){
          pallets+=rafexPalletCapacity(rack);
          if(rack.b2bLayout)feet+=2*(Number(rack.b2bLayout.rowCount)||1)-sharedRows(rack,byId);
        }
        return m2LayoutTotals={racks,count:racks.length,pallets,feet};
      }
      function m2RenderSelectedRackInfo() {`);
  replace('const parent=racks.find(r=>r.id===rack.sharedFootWith);if(!parent)return false;',
    'const parent=racks instanceof Map?racks.get(rack.sharedFootWith):racks.find(r=>r.id===rack.sharedFootWith);if(!parent)return false;');
  replace('const layoutTotalPallets = m2LayoutState.racks.reduce((total, item) => total + rafexPalletCapacity(item), 0);',
    'const {pallets:layoutTotalPallets,feet:layoutB2BFootCount}=m2ReadLayoutTotals();');
  replace('        const layoutB2BFootCount = m2LayoutState.racks.reduce((total,item) => total + (item.b2bLayout ? 2 * (Number(item.b2bLayout.rowCount) || 1) - (sharedRows(item,m2LayoutState.racks)) : 0),0);','');
  replace('if(!m2LayoutState.drag&&!window.rafexViewportV248?.viewportOnly)m2SyncEditingIndex();',
    'if(!m2LayoutState.drag&&!window.rafexViewportV248?.viewportOnly&&!m2LargeSelectionRender){m2LayoutTotals=null;m2SyncEditingIndex();}');
  replace('for(const member of members)m2UpdateIndexedRack(member);',
    'for(const member of members)if(m2UpdateIndexedRack(member))m2LayoutTotals=null;');
  replace('      function m2NearestColumnGap(rack) {\n        const table=',
    '      function m2NearestColumnGap(rack) {\n        if(!m2LayoutSymbols.some(symbol=>symbol.type==="column"))return null;\n        const table=');
  replace('function m2RackOverlapsBlockingSymbol(rack,x=rack.x,y=rack.y,angle=rack.angle){const a=m2RackBounds(rack,x,y,angle);',
    'function m2RackOverlapsBlockingSymbol(rack,x=rack.x,y=rack.y,angle=rack.angle){if(!m2LayoutSymbols.length)return false;const symbols=m2PerfBlockingSymbols();if(!symbols.length)return false;const a=m2RackBounds(rack,x,y,angle);');
  replace('};const symbols=m2PerfBlockingSymbols();return m2ColumnExtensionContextV504?',
    '};return m2ColumnExtensionContextV504?');
  replace('function m2MekikColumnGroupTargetV512(origins,targetDx,targetDy){\n let fraction=',
    'function m2MekikColumnGroupTargetV512(origins,targetDx,targetDy){\n if(!m2PerfColumnObstacles().length)return{dx:targetDx,dy:targetDy};\n let fraction=');
  replace('function m2MekikColumnTargetV512(rack,targetX,targetY){\n if(!m2IsMekikV512(rack))',
    `function m2PerfColumnObstacles(){
 const drag=m2LayoutState.drag;
 if(drag?.perfColumns)return drag.perfColumns;
 const columns=m2LayoutSymbols.length?m2PerfBlockingSymbols().filter(symbol=>symbol.type==='column'):[];
 if(drag)drag.perfColumns=columns;
 return columns;
}
function m2MekikColumnTargetV512(rack,targetX,targetY){
 if(!m2IsMekikV512(rack))`);
  replace('const dx=targetX-rack.x,dy=targetY-rack.y,a=m2RackBounds(rack);let fraction=1;\n for(const symbol of m2PerfBlockingSymbols()){if(symbol.type!==\'column\')continue;',
    'const columns=m2PerfColumnObstacles();if(!columns.length)return{x:targetX,y:targetY};\n const dx=targetX-rack.x,dy=targetY-rack.y,a=m2RackBounds(rack);let fraction=1;\n for(const symbol of columns){');
  return html;
}

export function retainSelectionPreview(html){
  const replace=(before,after)=>{
    if(!html.includes(before))throw Error('Selection preview anchor missing: '+before);
    html=html.replace(before,()=>after);
  };
  replace('      function m2QueueLayoutRender() {',
    `      let m2SelectionPreview, m2SelectionPreviewFrame=0;
      function m2PaintSelectionPreview(){
        const svg=$("m2LayoutSvg"),start=m2MultiSelect.start,end=m2MultiSelect.hover;
        if(!svg||!m2MultiSelect.active||!start||!end){m2SelectionPreview?.remove();return false;}
        if(m2SelectionPreview?.parentNode!==svg){
          m2SelectionPreview?.remove();
          const ns="http://www.w3.org/2000/svg";
          m2SelectionPreview=document.createElementNS(ns,"g");
          m2SelectionPreview.setAttribute("pointer-events","none");
          m2SelectionPreview.setAttribute("aria-hidden","true");
          const rect=document.createElementNS(ns,"rect"),label=document.createElementNS(ns,"text");
          rect.setAttribute("class","m2-multi-selection-area");
          label.setAttribute("class","m2-multi-selection-label");
          label.setAttribute("text-anchor","middle");
          label.textContent="TOPLU SEÇİM";
          m2SelectionPreview.append(rect,label);svg.append(m2SelectionPreview);
        }
        const [rect,label]=m2SelectionPreview.children;
        const x=Math.min(start.x,end.x),y=Math.min(start.y,end.y),width=Math.abs(start.x-end.x),height=Math.abs(start.y-end.y);
        for(const [key,value] of Object.entries({x,y,width,height}))rect.setAttribute(key,value);
        label.setAttribute("x",x+width/2);label.setAttribute("y",y+height/2);
        return true;
      }
      function m2QueueSelectionPreview(){
        if(!m2SelectionPreviewFrame)m2SelectionPreviewFrame=requestAnimationFrame(()=>{
          m2SelectionPreviewFrame=0;m2PaintSelectionPreview();
        });
      }
      function m2QueueLayoutRender() {
        if(m2MultiSelect.active&&m2MultiSelect.start){m2QueueSelectionPreview();return;}`);
  replace('m2MultiSelect.start=point;m2MultiSelect.hover=point;svg.setPointerCapture?.(event.pointerId);m2RenderLayout();return;',
    'm2MultiSelect.start=point;m2MultiSelect.hover=point;svg.setPointerCapture?.(event.pointerId);m2QueueSelectionPreview();return;');
  replace('"Toplu seçim kapatıldı.";m2RenderLayout();','"Toplu seçim kapatıldı.";m2RenderSelectionOnly();');
  replace('function m2RenderSelectionOnly(){\n        const layer=', 'function m2RenderSelectionOnly(){\n        m2PaintSelectionPreview();\n        const layer=');
  replace('function m2ClearMultiSelection(keepMode=false){m2MultiSelect.rackIds.clear();',
    'function m2ClearMultiSelection(keepMode=false){m2SelectionPreview?.remove();m2MultiSelect.rackIds.clear();');
  const start=html.indexOf('        if(m2MultiSelect.active&&m2MultiSelect.start&&m2MultiSelect.hover){const x=');
  const end=html.indexOf('\n',start);
  if(start<0||end<0)throw Error('Missing legacy selection preview');
  html=html.slice(0,start)+html.slice(end+1);
  replace('if(m2MultiSelect.active&&m2MultiSelect.start){m2CommitMultiSelection();return;}',
    'if(m2MultiSelect.active&&m2MultiSelect.start){m2MultiSelect.hover=m2SvgPoint(event);try{m2CommitMultiSelection();}finally{m2QueueSelectionPreview();}return;}');
  replace('const layer = $("m2LayoutContent"); if (!layer) return;\n        m2NormalizeSeismicBraces();',
    'const layer = $("m2LayoutContent"); if (!layer) return;\n        m2PaintSelectionPreview();\n        m2NormalizeSeismicBraces();');
  replace('window.rafexFitNameplatesV136=groups=>(groups||svg()?.querySelectorAll("[data-rack]"))?.forEach(compactNameplateV136);',
    `const resizeQueue=new Set();
    let resizeFrame=0;
    function resizeNameplates(){
      resizeFrame=0;
      const deadline=performance.now()+5;
      for(const group of resizeQueue){
        resizeQueue.delete(group);
        if(group.isConnected)compactNameplateV136(group);
        if(performance.now()>=deadline)break;
      }
      if(resizeQueue.size)resizeFrame=requestAnimationFrame(resizeNameplates);
    }
    window.rafexFitNameplatesV136=groups=>{
      for(const group of groups||svg()?.querySelectorAll("[data-rack]")||[])resizeQueue.add(group);
      if(resizeQueue.size&&!resizeFrame)resizeFrame=requestAnimationFrame(resizeNameplates);
    };`);
  return html;
}

export function retainLayoutEdits(html) {
  if (html.includes('function m2SyncEditingIndex()')) return html;
  const replace=(before,after)=>{
    if(!html.includes(before))throw Error('Retained layout anchor missing: '+before);
    html=html.replace(before,()=>after);
  };
  const start=html.indexOf('      function m2PerfBuildSpatialTable(){');
  const end=html.indexOf('      function m2PerfCollisionCandidates(',start);
  if(start<0||end<0)throw Error('Missing spatial index');
  html=html.slice(0,start)+`      const m2EditingIndex={records:new Map(),revision:0,rows:new Map(),columns:new Map(),racks:null,symbolRevision:'',
        distanceBounds:new Map(),distanceGrid:new Map()};
      function m2EditBuckets(map,from,to,id,add){
        for(let bucket=Math.floor(from/25);bucket<=Math.floor(to/25);bucket++){
          let ids=map.get(bucket);
          if(add){if(!ids)map.set(bucket,ids=new Set());ids.add(id);}
          else if(ids?.delete(id)&&!ids.size)map.delete(bucket);
        }
      }
      function m2IndexRack(rack,add){
        const table=m2PerfSpatialTable,id=rack.id;
        const bounds=add?m2RackBounds(rack):m2EditingIndex.records.get(id).bounds;
        const gap=add?m2GapBoundsV346(rack):m2EditingIndex.records.get(id).gap;
        const angle=(Number(rack.angle)||0)*Math.PI/180;
        const width=rack.w+2*m2RackVisualSideOverhang(rack);
        const halfW=(Math.abs(Math.cos(angle))*width+Math.abs(Math.sin(angle))*rack.h)/2;
        const halfH=(Math.abs(Math.sin(angle))*width+Math.abs(Math.cos(angle))*rack.h)/2;
        const hit=add?{left:Math.min(bounds.left,bounds.cx-halfW),right:Math.max(bounds.right,bounds.cx+halfW),
          top:Math.min(bounds.top,bounds.cy-halfH),bottom:Math.max(bounds.bottom,bounds.cy+halfH)}:m2EditingIndex.records.get(id).hit;
        const cell=table.cellSize;
        for(let x=Math.floor(hit.left/cell);x<=Math.floor(hit.right/cell);x++)
          for(let y=Math.floor(hit.top/cell);y<=Math.floor(hit.bottom/cell);y++){
            const key=x+':'+y;
            let ids=table.grid.get(key);
            if(add){if(!ids)table.grid.set(key,ids=new Set());ids.add(id);}
            else if(ids?.delete(id)&&!ids.size)table.grid.delete(key);
          }
        const distanceId=Number(id),distanceCell=m2PerfDistanceIndex.cellSize,margin=.001;
        for(let x=Math.floor((bounds.left-margin)/distanceCell);x<=Math.floor((bounds.right+margin)/distanceCell);x++)
          for(let y=Math.floor((bounds.top-margin)/distanceCell);y<=Math.floor((bounds.bottom+margin)/distanceCell);y++){
            const key=m2PerfDistanceCellKey(x,y),grid=m2EditingIndex.distanceGrid;
            let ids=grid.get(key);
            if(add){if(!ids)grid.set(key,ids=new Set());ids.add(distanceId);}
            else if(ids?.delete(distanceId)&&!ids.size)grid.delete(key);
          }
        m2EditBuckets(m2EditingIndex.rows,Math.min(gap.top,bounds.top),Math.max(gap.bottom,bounds.bottom),id,add);
        m2EditBuckets(m2EditingIndex.columns,Math.min(gap.left,bounds.left),Math.max(gap.right,bounds.right),id,add);
        if(add){
          table.rackById.set(id,rack);
          m2EditingIndex.distanceBounds.set(distanceId,bounds);
          m2EditingIndex.records.set(id,{rack,bounds,gap,hit,key:m2EditingRackKey(rack),topDetail:rack.rackDetail?.views?.top});
        }else{
          table.rackById.delete(id);
          m2EditingIndex.distanceBounds.delete(distanceId);
          m2EditingIndex.records.delete(id);
        }
      }
      function m2EditingRackKey(rack){
        const layout=rack.b2bLayout;
        return [m2PerfRackGeometryKey(rack),rack.staged,rack.joinGroup,m2LayoutState.rackGapBasis,
          rack.railLength,layout?.rowCount,layout?.palletOverhang,layout?.frameDepth,layout?.palletDepth,layout?.rowGap,
          layout?.sectionWidth,rack.rafexMrRowCount,rack.footType,rack.footProfileKey,rack.footProfile,rack.typeName,rack.bays,
          rack.widthMm,rack.hasExtra,rack.sharedFootWith,rack.sharedFootSide,rack.plan?.braces?.join(','),
          rack.konsol?.spacing,rack.konsol?.count,rack.konsol?.side,rack.konsol?.doubleSided].join('|');
      }
      function m2UpdateIndexedRack(rack){
        const previous=m2EditingIndex.records.get(rack.id);
        if(previous?.rack===rack&&previous.topDetail===rack.rackDetail?.views?.top&&previous.key===m2EditingRackKey(rack))return false;
        if(previous)m2IndexRack(previous.rack,false);
        m2IndexRack(rack,true);
        m2EditingIndex.records.get(rack.id).order=previous?.order;
        m2EditingIndex.revision++;
        return true;
      }
      function m2SyncEditingIndex(){
        const racks=m2LayoutState.racks,live=new Set();
        m2EditingIndex.racks=racks;
        racks.forEach((rack,order)=>{live.add(rack.id);m2UpdateIndexedRack(rack);m2EditingIndex.records.get(rack.id).order=order;});
        for(const [id,record] of m2EditingIndex.records)if(!live.has(id)){m2IndexRack(record.rack,false);m2EditingIndex.revision++;}
        const symbolRevision=JSON.stringify(m2LayoutSymbols.map(s=>[
          s.id,s.type,s.x,s.y,s.w,s.h,s.angle,s.blocking,s.rackId,s.cadImported,s.cadElement?.points
        ]));
        if(symbolRevision!==m2EditingIndex.symbolRevision){
          m2EditingIndex.symbolRevision=symbolRevision;
          m2EditingIndex.revision++;
        }
      }
      function m2PerfBuildSpatialTable(){
        const scope=m2LayoutState.drag||m2CopyCollisionScope;
        if(!scope)return null;
        if(m2PerfSpatialTable.drag!==scope){
          const racks=m2LayoutState.racks;
          if(m2EditingIndex.racks!==racks||m2EditingIndex.records.size!==racks.length)m2SyncEditingIndex();
          m2PerfSpatialTable.drag=scope;
        }
        return m2PerfSpatialTable;
      }
      function m2IndexedGapCandidates(bounds,racks){
        const ids=new Set();
        for(let y=Math.floor(bounds.top/25);y<=Math.floor(bounds.bottom/25);y++)for(const id of m2EditingIndex.rows.get(y)||[])ids.add(id);
        for(let x=Math.floor(bounds.left/25);x<=Math.floor(bounds.right/25);x++)for(const id of m2EditingIndex.columns.get(x)||[])ids.add(id);
        if(m2EditingIndex.records.size!==racks.length)return racks;
        return Array.from(ids,id=>m2EditingIndex.records.get(id)).sort((a,b)=>a.order-b.order).map(entry=>entry.rack);
      }
`+html.slice(end);
  replace('const visibleV248=window.rafexViewportV248?.prepare();',
    'if(!m2LayoutState.drag&&!window.rafexViewportV248?.viewportOnly)m2SyncEditingIndex();\n        const visibleV248=window.rafexViewportV248?.prepare();');
  replace("const p=m2SvgPoint(event),racks=m2LayoutState.racks;",
    `const p=m2SvgPoint(event),entries=m2EditingIndex.records,cell=m2PerfSpatialTable.cellSize;
    const ids=m2PerfSpatialTable.grid.get(Math.floor(p.x/cell)+':'+Math.floor(p.y/cell));
    const racks=entries.size===m2LayoutState.racks.length&&!m2LayoutState.drag
      ? Array.from(ids||[],id=>entries.get(id)).sort((a,b)=>a.order-b.order).map(entry=>entry.rack)
      : m2LayoutState.racks;`);
  replace('nearest=rackGapSearchV148(rack,a,table.racks,','nearest=rackGapSearchV148(rack,a,m2LayoutState.drag?table.racks:m2IndexedGapCandidates(a,table.racks),');
  replace('return rackGapSearchV148(owner,m2CombinedGapBoundsV346(owner),table.racks,',
    'const bounds=m2CombinedGapBoundsV346(owner);return rackGapSearchV148(owner,bounds,m2LayoutState.drag?table.racks:m2IndexedGapCandidates(bounds,table.racks),');
  replace('      function m2IndexedGapCandidates(bounds,racks){', `      function m2EditingIndexReady(racks){
        return m2EditingIndex.racks===racks&&m2EditingIndex.records.size===racks.length;
      }
      function m2IndexedRackById(id){
        const racks=m2LayoutState.racks,records=m2EditingIndex.records;
        if(m2EditingIndexReady(racks)){
          const candidate=records.get(Number(id))??records.get(id);
          if(candidate&&racks[candidate.order]===candidate.rack)return candidate.rack;
        }
        return racks.find(rack=>String(rack.id)===String(id));
      }
      function m2IndexedRacksForIds(ids){
        const racks=m2LayoutState.racks;
        if(!ids.size)return [];
        if(m2EditingIndexReady(racks)){
          const entries=Array.from(ids,id=>m2EditingIndex.records.get(id));
          if(entries.every(entry=>entry&&racks[entry.order]===entry.rack))
            return entries.sort((a,b)=>a.order-b.order).map(entry=>entry.rack);
        }
        return racks.filter(rack=>ids.has(rack.id));
      }
      function m2IndexedRackByExactId(id){
        const racks=m2LayoutState.racks,entry=m2EditingIndex.records.get(id);
        if(m2EditingIndexReady(racks)&&entry&&racks[entry.order]===entry.rack)return entry.rack;
        return racks.find(rack=>rack.id===id);
      }
      function m2PinnedLayoutRacks(){
        const racks=m2LayoutState.racks,records=m2EditingIndex.records;
        if(m2EditingIndex.racks!==racks||records.size!==racks.length)
          return racks.filter(rack=>Object.hasOwn(m2PinnedDimensionsByRack||{},String(rack.id)));
        return Object.keys(m2PinnedDimensionsByRack||{}).map(id=>records.get(Number(id))??records.get(id))
          .filter(Boolean).sort((a,b)=>a.order-b.order).map(entry=>entry.rack);
      }
      function m2IndexedGapCandidates(bounds,racks){`);
  replace('function m2SelectedRack() { return m2LayoutState.racks.find((item) => item.id === m2LayoutState.selected); }',
    'function m2SelectedRack() {const id=m2LayoutState.selected;return id==null?undefined:m2IndexedRackByExactId(id);}');
  replace('m2LayoutState.racks.filter((member)=>m2MultiSelect.rackIds.has(member.id)):null,boxes=',
    'm2IndexedRacksForIds(m2MultiSelect.rackIds):null,boxes=');
  replace('m2LayoutState.racks.filter(r=>m2MultiSelect.rackIds.has(r.id)):m2JoinedRackMembers(rack),boxes=',
    'm2IndexedRacksForIds(m2MultiSelect.rackIds):m2JoinedRackMembers(rack),boxes=');
  replace('overlay.innerHTML=m2LayoutState.racks.map(rack=>{const p=m2PinnedForRack(rack.id);',
    'overlay.innerHTML=m2PinnedLayoutRacks().map(rack=>{const p=m2PinnedForRack(rack.id);');
  replace('m2LayoutState.racks.forEach((rack)=>{if(selectedRack||rack.id===selectedRack?.id)return;const pinned=m2PinnedForRack(rack.id);',
    'if(!selectedRack)m2PinnedLayoutRacks().forEach((rack)=>{const pinned=m2PinnedForRack(rack.id);');
  replace('var active=activeId==null?null:racks.find(function(rack){return Number(rack.id)===Number(activeId);});',
    'var active=activeId==null?null:m2IndexedRackById(activeId);');
  replace("a=racks.find(function(r){return Number(r.id)===ids[0];}),b=racks.find(function(r){return Number(r.id)===ids[1];}),pair=pairCandidate(a,b);",
    "a=m2IndexedRackById(ids[0]),b=m2IndexedRackById(ids[1]),pair=pairCandidate(a,b);");
  replace('function m2RenderSelectionOnly(){\n        const previous=',
    `function m2RenderSelectionOnly(){
        const layer=$("m2LayoutContent"),id=m2LayoutState.selected;
        if(layer?.isConnected&&(!id||m2PerfRackDomTable.get(Number(id))?.node?.isConnected)&&!m2LayoutState.drag&&!Object.keys(m2PinnedDimensionsByRack||{}).length){
          m2PaintSelectionV148(id);
          const selected=new Set([...m2MultiSelect.symbolIds].map(String));
          if(m2SelectedSymbolId!=null)selected.add(String(m2SelectedSymbolId));
          layer.querySelectorAll('.m2-layout-symbol.selected').forEach(node=>node.classList.toggle('selected',selected.has(node.dataset.layoutSymbol)));
          for(const symbol of selected)m2PerfSymbolDomTable.get(symbol)?.node?.classList.add('selected');
          const selectionState=m2LayoutState;
          m2QueueSelectionDetails(()=>{
            if(selectionState!==m2LayoutState||id!==m2LayoutState.selected||m2LayoutState.drag||layer!==$("m2LayoutContent"))return;
            const rack=m2SelectedRack();
            layer.querySelectorAll('.m2-wall-guide[data-wall-rack],.m2-distance-guide[data-rack-gap]').forEach(node=>node.remove());
            layer.querySelectorAll('[data-dimension-key^="column-gap:"]').forEach(node=>node.closest('.m2-distance-guide')?.remove());
            if(rack){
              const overlay=m2PerfEnsureDragOverlay(layer,id);
              overlay.innerHTML=m2WallDistanceGuides(rack,{left:true,right:true,top:true,bottom:true,gap:true})+m2RackDistanceGuide(rack)+m2ColumnDistanceGuide(rack);
              window.rafexDimensionLayoutV499?.(overlay);
            }
            m2PerfRefreshStaticSelectionUi(id);
          });
          return;
        }
        const previous=`);
  replace('Number(symbol.rackId)===Number(rackId)&&/^(uaks|uakz)$/.test(symbol.type)',
    'Number(symbol.rackId)===Number(rackId)&&(/^(uaks|uakz)$/.test(symbol.type)||symbol.type==="barrier"&&symbol.barrierScan)');
  replace('!movingIds.has(Number(symbol.rackId))||!/^(uaks|uakz)$/.test(symbol.type)',
    '!movingIds.has(Number(symbol.rackId))||!(/^(uaks|uakz)$/.test(symbol.type)||symbol.type==="barrier"&&symbol.barrierScan)');
  replace('if(Number(group?.dataset.rack)!==Number(rackId))paint(group,false)});paint(layer.querySelector(\'[data-rack="\'+rackId+\'"]\'),true);',
    'if(!selected.has(Number(group?.dataset.rack)))paint(group,false)});for(const id of selected)paint(m2PerfRackDomTable.get(id)?.node,true);');
  replace('if(layer){const changedV148=new Set();',
    'if(layer){const selected=new Set([...m2MultiSelect.rackIds].map(Number));if(rackId!=null)selected.add(Number(rackId));const changedV148=new Set();');
  replace('const pendingV148=!selectionGroup&&!rack.freePlacement',
    'const pendingV148=!rack.freePlacement');
  replace("||m2LayoutSymbols.some(s=>!['uaks','uakz','column'].includes(s.type)))return false;",
    `||Object.keys(m2PinnedDimensionsByRack||{}).length)return false;
        const barrierDependsOnMovement=m2LayoutSymbols.some(symbol=>{
          if(symbol.type!=='barrier')return false;
          const {cx,cy}=m2SymbolBounds(symbol);
          return members.some((member,i)=>{
            const old=origins[i];
            const includes=box=>cx>=box.left&&cx<=box.right&&cy>=box.top&&cy<=box.bottom;
            return includes(m2RackBounds(member))||includes(m2RackBounds(member,old.x??drag.originX,old.y??drag.originY));
          });
        });
        if(barrierDependsOnMovement)return false;`);
  replace('movingV135.has(Number(s.rackId))&&/^(uaks|uakz)$/.test(s.type)',
    'movingV135.has(Number(s.rackId))&&(/^(uaks|uakz)$/.test(s.type)||s.type==="barrier"&&s.barrierScan)');
  replace('(drag.perfSharedFootEntries||[]).forEach(rebase);',
    `(drag.perfSharedFootEntries||[]).forEach(rebase);
        for(const member of members)m2UpdateIndexedRack(member);`);
  replace('function m2PerfDistancePrepareBaseV104(){\n        const table=m2PerfDistanceIndex;if(table.activeComputes>0)return table;const signature=m2PerfDistanceSignature();',
    'function m2PerfDistancePrepareBaseV104(){\n        const table=m2PerfDistanceIndex;if(table.activeComputes>0)return table;const signature=m2LayoutState.drag?m2PerfDistanceSignature():JSON.stringify([m2EditingIndex.revision,m2LayoutState.points,m2LayoutState.pathBreaks,m2LayoutState.closed,m2LayoutState.openFinished,m2LayoutState.cadElements,m2LayoutState.scale,m2LayoutState.rackGapBasis]);');
  replace('const grid=new Map(),bounds=new Map(),cellSize=table.cellSize,add=(gx,gy,id)=>',
    `const indexed=!m2LayoutState.drag&&m2EditingIndex.racks===m2LayoutState.racks&&
          m2EditingIndex.distanceBounds.size===m2LayoutState.racks.length;
        const grid=indexed?m2EditingIndex.distanceGrid:new Map(),bounds=indexed?m2EditingIndex.distanceBounds:new Map(),cellSize=table.cellSize,add=(gx,gy,id)=>`);
  replace('(m2LayoutState.racks||[]).forEach((rack)=>{const box=m2RackBounds(rack);bounds.set(Number(rack.id),box);',
    'if(!indexed)(m2LayoutState.racks||[]).forEach((rack)=>{const box=m2RackBounds(rack);bounds.set(Number(rack.id),box);');
  replace('function refreshV428(){\n  refreshFrameV428=0;syncV428();m2RenderLayoutProductList();draw();',
    'let refreshedRevision=m2EditingIndex.revision;\n function refreshV428(){\n  refreshFrameV428=0;const revision=m2EditingIndex.revision;if(revision===refreshedRevision)return;refreshedRevision=revision;syncV428();m2RenderLayoutProductList();draw();');
  replace('refs=m2LayoutState.racks.filter(r=>!ids.has(Number(r.id))&&!r.staged).flatMap(r=>physicalFootPoints556(r));return drag.endpointsV556={origins,anchors,index:{x:index(refs,\'x\'),y:index(refs,\'y\')},x:null,y:null,version};',
    `refs=()=>Array.from(m2EditingIndex.records.values(),entry=>entry.rack).filter(r=>!r.staged).flatMap(r=>physicalFootPoints556(r));
    m2PerfBuildSpatialTable();
    if(endpointIndexRevision!==m2EditingIndex.revision||endpointIndexCatalog!==m2SavedRackTypes){
      const points=refs();endpointIndex={x:index(points,'x'),y:index(points,'y')};endpointIndexRevision=m2EditingIndex.revision;endpointIndexCatalog=m2SavedRackTypes;
    }
    return drag.endpointsV556={origins,anchors,index:endpointIndex,ids,x:null,y:null,version};`);
  replace(' function context(drag,rack){if(drag.endpointsV556)',
    ' let endpointIndexRevision=-1,endpointIndexCatalog=null,endpointIndex=null;\n function context(drag,rack){if(drag.endpointsV556)');
  replace("nearestEnds556(ctx.index.x,ctx.anchors,raw,'x',scale,ctx.x,nearest),y=nearestEnds556(ctx.index.y,ctx.anchors,raw,'y',scale,ctx.y,nearest)",
    "nearestEnds556(ctx.index.x,ctx.anchors,raw,'x',scale,ctx.x,(g,p,a,s)=>nearest(g,p,a,s,null,ctx.ids)),y=nearestEnds556(ctx.index.y,ctx.anchors,raw,'y',scale,ctx.y,(g,p,a,s)=>nearest(g,p,a,s,null,ctx.ids))");
  replace('function nearest(groups,p,axis,scale,old){const cross=',
    'function nearest(groups,p,axis,scale,old,excluded){const cross=');
  replace('for(const ref of g.items){const apart=Math.abs(ref[cross]-p[cross])*scale;',
    'for(const ref of g.items){if(excluded?.has(Number(ref.rackId)))continue;const apart=Math.abs(ref[cross]-p[cross])*scale;');
  replace('i=Math.max(0,lo-8);i<Math.min(groups.length,lo+8);i++',
    'i=lo>0?lowerEndpoint(groups,p[axis]-ENTER/scale):0;i<groups.length&&groups[i].value<=p[axis]+ENTER/scale;i++');
  replace(' function index(refs,axis){',
    ' function lowerEndpoint(groups,value){let lo=0,hi=groups.length;while(lo<hi){const mid=(lo+hi)>>>1;if(groups[mid].value<value)lo=mid+1;else hi=mid;}return lo;}\n function index(refs,axis){');
  replace('  function duplicateSelectedGroup(){\n    var ids=selectionIds();',
    '  let copySearchRunning=false;\n  function duplicateSelectedGroup(){\n    if(copySearchRunning)return true;\n    var ids=selectionIds();');
  const searchStart=html.indexOf('    if(!offset){const points=m2LayoutState.points');
  const searchEnd=html.indexOf('    copies.forEach(function(copy,index){copy.x=',searchStart);
  if(searchStart<0||searchEnd<0)throw Error('Missing copy placement search');
  html=html.slice(0,searchStart)+`    if(!offset){
      const state=m2LayoutState,points=state.points,xs=points.map(p=>p.x),ys=points.map(p=>p.y);
      const left=xs.length?Math.min(...xs):0,right=(xs.length?Math.max(...xs):1000)-bounds.width;
      const bottom=(ys.length?Math.max(...ys):650)-bounds.height;
      let x=left,y=ys.length?Math.min(...ys):0;
      const selection=ids.join(','),undo=m2UndoHistory.at(-1),revision=m2EditingIndex.revision;
      const status=$("m2FloorStatus"),scope=m2CopyCollisionScope;
      copySearchRunning=true;
      status.textContent="Kopya için boş yer aranıyor…";
      function search(){
        if(m2LayoutState!==state||state.drag||m2UndoHistory.at(-1)!==undo||selectionIds().join(',')!==selection||m2EditingIndex.revision!==revision){
          copySearchRunning=false;
          if(status.textContent==="Kopya için boş yer aranıyor…")status.textContent="Yerleşim değiştiği için kopyalama durduruldu.";
          return;
        }
        const deadline=performance.now()+6;
        m2CopyCollisionScope=scope;
        try{
          while(y<=bottom&&left<=right&&!offset&&performance.now()<deadline){
            const dx=x-bounds.left,dy=y-bounds.top;
            if(valid(dx,dy))offset={dx,dy};
            x+=10;if(x>right){x=left;y+=10;}
          }
        }finally{m2CopyCollisionScope=null;}
        if(!offset&&y<=bottom&&left<=right){setTimeout(search,0);return;}
        copySearchRunning=false;
        if(offset)commit();
        else status.textContent="Seçili blokların toplu kopyası için çakışmasız boş alan bulunamadı.";
      }
      setTimeout(search,0);return true;
    }
    commit();return true;
    function commit(){
`+html.slice(searchEnd);
  replace('m2PushUndo("Toplu blok çoğaltma");m2LayoutState.racks.push.apply(m2LayoutState.racks,copies);',
    'm2UndoHistory.push({label:"Toplu blok çoğaltma",copyIds:new Set(copies.map(r=>r.id)),copySymbolIds:symbolIds});if(m2UndoHistory.length>30)m2UndoHistory.shift();m2UpdateUndoButton();m2LayoutState.racks.push.apply(m2LayoutState.racks,copies);');
  replace('blok, konumları korunarak topluca çoğaltıldı.";m2RenderLayout();return true;\n  }',
    'blok, konumları korunarak topluca çoğaltıldı.";m2RenderLayout();\n    }\n  }');
  replace('        if(snapshot.fastDrag){',`        if(snapshot.copyIds){
          m2LayoutState.racks=m2LayoutState.racks.filter(r=>!snapshot.copyIds.has(r.id));
          m2LayoutSymbols=m2LayoutSymbols.filter(s=>!snapshot.copySymbolIds.has(s.id));
          m2ClearMultiSelection();m2ClearAllSelections(snapshot.label+" geri alındı.");m2UpdateUndoButton();return;
        }
        if(snapshot.fastDrag){`);
  return html;
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const source=process.argv[2]||'dist/index.html';
  const target=process.argv[3]||source;
  fs.writeFileSync(target,optimizeLargeLayout(fs.readFileSync(source,'utf8')));
  if(!process.argv[2]){
    fs.mkdirSync('dist/runtime-assets',{recursive:true});
    fs.writeFileSync('dist/runtime-assets/group-placement-worker-v1.js',groupPlacementWorkerSource());
  }
}
