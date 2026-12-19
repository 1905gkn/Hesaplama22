import fs from 'node:fs';
export const motion=`      /* selection-motion-v267 */
      function m2MovementMembersV267(rack){
        if(!rack)return [];
        const selected=new Set(Array.from(m2MultiSelect.rackIds,Number));
        const roots=selected.has(Number(rack.id))?m2LayoutState.racks.filter(r=>selected.has(Number(r.id))):[rack];
        const members=new Map();
        const previous=m2MemberFrameV266;
        if(!previous)m2MemberFrameV266=++m2MemberFrameSerialV266;
        try{
          for(const root of roots){
            if(members.has(Number(root.id)))continue;
            for(const member of m2JoinedRackMembers(root))members.set(Number(member.id),member);
          }
        }finally{m2MemberFrameV266=previous;}
        return [...members.values()];
      }
      function m2MoveRackOrJoinedGroup(rack,nextX,nextY){
        const members=m2MovementMembersV267(rack),origins=members.map(r=>({id:r.id,x:r.x,y:r.y})),dx=nextX-rack.x,dy=nextY-rack.y;
        if(!Number.isFinite(dx+dy)||!m2GroupTranslationValid(origins,dx,dy))return false;
        m2ApplyGroupTranslation(origins,dx,dy);return true;
      }
`;
export function installPickingGesture(html){
 const start=html.indexOf("  window.addEventListener('pointerdown',event=>{\n    if(!common()||!picking");
 const end=html.indexOf("  document.addEventListener('click',event=>{\n    if(!common())return;\n    if(event.target.closest?.('#m2CustomizeRackButton')){",start);
 if(start<0||end<0)throw Error('Individual selection gesture anchors missing');
 html=html.slice(0,start)+`  const pickSlop=5,moveSlop=3;
  function pickDistance(press,event){return Math.hypot(event.clientX-press.x,event.clientY-press.y);}
  function clearPickPress(){
    const press=pickPressV267;pickPressV267=null;
    if(!press?.owned)return;
    if(press.scanning){
      m2MultiSelect.active=false;m2MultiSelect.start=null;m2MultiSelect.hover=null;
      m2QueueSelectionPreview();
    }
    if(press.svg.hasPointerCapture?.(press.pointerId))press.svg.releasePointerCapture(press.pointerId);
  }
  function finishBoxPick(start,end){
    const box={left:Math.min(start.x,end.x),right:Math.max(start.x,end.x),top:Math.min(start.y,end.y),bottom:Math.max(start.y,end.y)};
    const candidates=m2EditingIndexReady(racks())?m2IndexedViewportEntries(box).map(entry=>entry.rack):racks();
    for(const rack of candidates){
      const x=rack.x+rack.w/2,y=rack.y+rack.h/2;
      if(x>=box.left&&x<=box.right&&y>=box.top&&y<=box.bottom)ids.add(rack.id);
    }
  }
  window.addEventListener('pointerdown',event=>{
    const svg=event.target.closest?.('#m2LayoutSvg');
    if(!common()||!picking||m2LayoutState.mode==='draw'||!svg||event.button!==0||event.isPrimary===false)return;
    clearPickPress();
    const node=event.target.closest('[data-rack]')||document.elementsFromPoint(event.clientX,event.clientY).map(item=>item.closest?.('#m2LayoutSvg [data-rack]')).find(Boolean);
    const rack=node?m2IndexedRackById(Number(node.dataset.rack)):null;
    const id=rack?.id??null,owned=!ids.has(id);
    pickPressV267={id,owned,svg,pointerId:event.pointerId,x:event.clientX,y:event.clientY,
      area:racks(),start:owned?m2SvgPoint(event):null,scanning:false,moved:false};
    if(!owned)return;
    event.preventDefault();event.stopImmediatePropagation();
    svg.setPointerCapture?.(event.pointerId);
  },true);
  window.addEventListener('pointermove',event=>{
    const press=pickPressV267;
    if(!press||event.pointerId!==press.pointerId)return;
    if(!picking||!common()||m2LayoutState.mode==='draw'||press.area!==racks()){clearPickPress();return;}
    if(pickDistance(press,event)>=(press.owned?pickSlop:moveSlop))press.moved=true;
    if(!press.owned)return;
    event.preventDefault();event.stopImmediatePropagation();
    if(!press.moved)return;
    press.scanning=true;
    m2MultiSelect.active=true;m2MultiSelect.start=press.start;m2MultiSelect.hover=m2SvgPoint(event);
    m2QueueSelectionPreview();
  },true);
  window.addEventListener('pointerup',event=>{
    const press=pickPressV267;
    if(!press||event.pointerId!==press.pointerId||!press.owned)return;
    event.preventDefault();event.stopImmediatePropagation();
    const valid=picking&&common()&&m2LayoutState.mode!=='draw'&&press.area===racks(),scan=press.moved||pickDistance(press,event)>=pickSlop;
    const end=valid&&scan?m2SvgPoint(event):null;
    clearPickPress();
    if(!valid)return;
    if(scan)finishBoxPick(press.start,end);
    else if(press.id!=null)ids.add(press.id);
    else return;
    render();status(ids.size+' blok seçili. Tıkla veya sürükleyerek seçime ekle. Esc ile bitir.');
  },true);
  window.addEventListener('pointerup',event=>{
    const press=pickPressV267;
    if(!press||event.pointerId!==press.pointerId||press.owned)return;
    clearPickPress();
    if(picking&&common()&&m2LayoutState.mode!=='draw'&&press.area===racks()&&!press.moved&&pickDistance(press,event)<moveSlop){
      ids.delete(press.id);render();status(ids.size+' blok seçili. Seçili bloktan tutarak birlikte taşıyabilirsin.');
    }
  });
  function cancelPickPointer(event){if(event.pointerId===pickPressV267?.pointerId)clearPickPress();}
  window.addEventListener('pointercancel',cancelPickPointer,true);
  window.addEventListener('lostpointercapture',event=>{if(pickPressV267?.owned)cancelPickPointer(event);},true);
  window.addEventListener('blur',clearPickPress);
`+html.slice(end);
 return html
  .replace('    if(!picking)return;\n    m2MultiSelect.active=false;', '    if(!picking||m2LayoutState.mode===\'draw\'||pickPressV267?.scanning)return;\n    m2MultiSelect.active=false;')
  .replace('  function stop(){\n    // Escape also cancels', '  function stop(){\n    clearPickPress();\n    // Escape also cancels')
  .replace('Tek tek seçim açık. Bloklara tıklayarak seç veya seçimden çıkar; Esc ile bitir.',
    'Tek tek seçim açık. Bloklara tıkla veya sol tuşla alan tara. Esc ile bitir.');
}
export function transform(html){
 if(html.includes('/* selection-motion-v267 */'))return html;
 const replace=(a,b)=>{if(html.split(a).length!==2)throw Error('Unique anchor missing: '+a.slice(0,90));html=html.replace(a,b);};
 const start=html.indexOf('      function m2MoveRackOrJoinedGroup('),end=html.indexOf('      function m2ZoomLayout(',start);if(start<0||end<0)throw Error('Movement anchor');html=html.slice(0,start)+motion+html.slice(end);
 replace('selectionGroup ? m2LayoutState.racks.filter((item)=>m2MultiSelect.rackIds.has(item.id)).map((item)=>({id:item.id,x:item.x,y:item.y}))','selectionGroup ? m2MovementMembersV267(rack).map((item)=>({id:item.id,x:item.x,y:item.y}))');
 replace("    var pair=pairCandidate(a,b);if(!pair)return;",`    var pair=pairCandidate(a,b);if(!pair)return;
    const motionIdsV267=new Set(m2MovementMembersV267(Number(moveId)===Number(a.id)?a:b).map(r=>Number(r.id)));
    if(motionIdsV267.has(Number(a.id))&&motionIdsV267.has(Number(b.id))){status('İki raf da aynı hareket grubunda. Grup içi aralık korunur; mesafe için grubun dışındaki bir rafı veya duvarı seç.');return;}`);
 replace('  let picking=false,ids=new Set(),batch=null,scheduled=false;','  let picking=false,ids=new Set(),batch=null,scheduled=false,pickPressV267=null;');
 replace('      function m2ToggleMultiSelect(){','      function m2ToggleMultiSelect(){\n        window.rafexIndividualSelectionV184?.stop?.();');
 return installPickingGesture(html);
}
if(process.argv[1]?.replaceAll('\\','/').endsWith('/patch-selection-motion-v267.mjs')){const f='dist/server/index.js',s=fs.readFileSync(f,'utf8'),m=s.match(/HTML_BASE64\s*=\s*["']([A-Za-z0-9+/=]+)/);if(!m)throw Error('Missing HTML');fs.writeFileSync(f,s.replace(m[1],Buffer.from(transform(Buffer.from(m[1],'base64').toString())).toString('base64')));}
