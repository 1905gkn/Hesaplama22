// Apply only to the assembled editor, after the legacy layout transforms.
export function optimizeWorkspace(html) {
  const change = (from,to) => {
    const i = html.indexOf(from);
    if (i < 0 || html.indexOf(from,i+1) >= 0) throw Error('Workspace anchor: '+from.slice(0,75));
    html = html.slice(0,i)+to+html.slice(i+from.length);
  };

  // If the session resolves during parsing, the final notes module will
  // initialize the existing card. Subsequent visits use its normal loader.
  change('          loadTodos();\n        }\n        return pending;',
    '          if(window.rafexNotesV405)loadTodos();\n        }\n        return pending;');

  // One list for painting and shared feet. Placeholder paths have no profiles.
  change('function renderSharedFeet(state,svg){','function renderSharedFeet(state,svg,groups){');
  change("svg.querySelectorAll('[data-rack]').forEach(group=>{\n      const signature=group.__uprightSignatureV133;",
    'groups.forEach(group=>{\n      const signature=group.__uprightSignatureV133;');
  change('svg.querySelectorAll("[data-rack]").forEach(function(group){\n      var id=Number(group.getAttribute("data-rack")),rack=rackMapV133',
    'const groups=svg.querySelectorAll("[data-rack]:not([data-rack-viewport-body])");\n    groups.forEach(function(group){\n      var id=Number(group.getAttribute("data-rack")),rack=rackMapV133');
  change('renderSharedFeet(state,svg);','renderSharedFeet(state,svg,groups);');

  // A full export and its restoration mutate the same SVG in one task.
  // Do not walk removed descendants or search inside individual rack shapes for SVG roots.
  change('const {target,type,attributeName,oldValue}=record;\n  if(own(target))return false;',
    `const {target,type,attributeName,oldValue}=record;
  if(!target.isConnected)return false;
  if(type==='attributes'&&target!==root&&target.localName!=='text'&&
    !target.matches?.('.m2-floor-area,.m2-floor-walls,.m2-floor-draft,.rafex-cad-wall')&&
    target.closest?.('[data-rack]'))return false;
  if(own(target))return false;`);
  change('record.addedNodes].some(node=>node.nodeType===1&&\n    (node.matches?.(roots)||node.querySelector?.(roots)))',
    `record.addedNodes].some(node=>node.nodeType===1&&node.isConnected&&
    (node.namespaceURI!=='http://www.w3.org/2000/svg'||node.localName==='svg'||node.childElementCount>0)&&
    (node.matches?.(roots)||node.querySelector?.(roots)))`);
  change('records.forEach(record=>{if(record.target.closest?.(scopes))mark(record.target);for(const node of record.addedNodes)if(node.nodeType===1)mark(node);});',
    `for(const record of records){
      if(!record.target.isConnected)continue;
      const owner=record.target.closest?.(scopes);
      if(owner?.classList.contains('rafex-drag-scene-v248')&&window.rafexViewportV248?.scene)continue;
      if(owner){dirty.set(owner,true);continue;}
      for(const node of record.addedNodes)if(node.nodeType===1&&node.isConnected)mark(node);
    }`);
  change('if(node.nodeType!==1)continue;\n    if(node.matches(scenes))',
    'if(node.nodeType!==1||!node.isConnected)continue;\n    if(node.matches(scenes))');

  // Reuse pure formatting work only. No quantity or project data survives a calculation.
  change("function textNumber(value){return n(value).toLocaleString('tr-TR');}",
    `const integerFormat=new Intl.NumberFormat('tr-TR'),decimalFormat=new Intl.NumberFormat('tr-TR',{maximumFractionDigits:2});
  function textNumber(value){return integerFormat.format(n(value));}`);
  change("return parsed.toLocaleString('tr-TR',{maximumFractionDigits:2});","return decimalFormat.format(parsed);");
  change('var productRackV322=null,inventoryParents;', 'var productRackV322=null,inventoryParents;const unitsByName=new Map();');
  change("name=String(name);spec=String(spec||'');unit=(function(name){const key=",
    "name=String(name);spec=String(spec||'');unit=unitsByName.get(name)|| (function(name){const key=");
  change("?'takım':'adet';})(name);\n      var productSystemV322=", "?'takım':'adet';})(name);unitsByName.set(name,unit);\n      var productSystemV322=");
  return enableViewportUpdates(html);
}

// Reuse the assembled renderer, including the active drawing's templates, finishes,
// label variants and shared-frame rules. Never duplicate product geometry here.
export function enableViewportUpdates(html) {
  const change=(from,to)=>{
    const i=html.indexOf(from);
    if(i<0||html.indexOf(from,i+1)>=0)throw Error('Viewport anchor: '+from.slice(0,75));
    html=html.slice(0,i)+to+html.slice(i+from.length);
  };
  change(`        m2LayoutState.racks.forEach((rack,index)=>{
          liveIdsV212.add(rack.id);
          if(visibleV248&&!visibleV248.has(Number(rack.id))){`,
    `        function renderRackMarkup(rack,index,detail){
          let html="";
          if(!detail){`);
  change(`            return;
          }
          if(m2B2BOutline&&!exporting`,`            return html;
          }
          if(m2B2BOutline&&!exporting`);
  change('html+=m2B2BOutlineRack(rack,index);\n            return;', 'return m2B2BOutlineRack(rack,index);');
  change('window.rafexCommonPerfV212.hits++;return;}', 'window.rafexCommonPerfV212.hits++;return html;}');
  change(`html+=rackHtmlV212;window.rafexCommonPerfV212.misses++;
        });`,`window.rafexCommonPerfV212.misses++;
          return rackHtmlV212;
        }
        m2LayoutState.racks.forEach((rack,index)=>{
          liveIdsV212.add(rack.id);
          html+=renderRackMarkup(rack,index,!visibleV248||visibleV248.has(Number(rack.id)));
        });
        if(visibleV248&&templateRegistry)window.rafexViewportV248.setRenderer(layer,renderRackMarkup);`);
  change('  function decorateRacks(){var node=svg();',`  window.rafexDecorateViewportRacks=(groups,byId,removed,viewportMatrix)=>{
    const matrix=viewportMatrix||(groups.length&&svg()?.getScreenCTM()),scale=matrix?Math.hypot(matrix.a,matrix.b):1;
    for(const group of groups){
      const rack=byId.get(Number(group.dataset.rack));
      decorateRack(group,scale,rack);
      group.classList.toggle('rafex-mr-extension-ready',window.rafexViewportIsMr(rack));
    }
    window.rafexCommonUpright5010V57.decorate({groups,byId,removed});
    window.rafexCommonSingleLineLetterV58.decorateSubset(groups,byId,scale);
  };
  function decorateRacks(){var node=svg();`);
  change('function renderSharedFeet(state,svg,groups){','function renderSharedFeet(state,svg,groups,delta){');
  change('      keep.add(holder);\n      if(holder===cursor)',`      if(delta){
        layer.appendChild(holder);
        return;
      }
      keep.add(holder);
      if(holder===cursor)`);
  change('    for(const child of [...layer.children])if(!keep.has(child))child.remove();\n    if(!keep.size)layer.remove();',
    `    if(!delta)for(const child of [...layer.children])if(!keep.has(child))child.remove();
    if(!layer.childElementCount)layer.remove();`);
  change('  function decorate(){\n    var state=rackState(),svg=document.getElementById("m2LayoutSvg");',
    '  function decorate(delta){\n    var state=rackState(),svg=document.getElementById("m2LayoutSvg");');
  change('    var rackMapV133=new Map(state.racks.map(function(r){return [Number(r.id),r]}));\n    const groups=svg.querySelectorAll(',
    `    if(!delta?.byId)delta=null;
    if(delta)for(const old of delta.removed)m2SharedFootHolders.get(old)?.holder?.remove();
    var rackMapV133=delta?.byId||new Map(state.racks.map(function(r){return [Number(r.id),r]}));
    const groups=delta?.groups||svg.querySelectorAll(`);
  change('renderSharedFeet(state,svg,groups);','renderSharedFeet(state,svg,groups,delta);');
  // The two legacy observers otherwise scan every rack after each small swap.
  change('  window.rafexRefreshKonsolFreePlanV38=schedule;',
    '  window.rafexViewportIsKonsol=isKonsol;\n  window.rafexRefreshKonsolFreePlanV38=schedule;');
  change("n.nodeType===1&&(n.id==='m2LayoutContent'||n.matches?.('[data-rack]')",
    "n.nodeType===1&&!window.rafexViewportV248?.painted(n)&&(n.id==='m2LayoutContent'||n.matches?.('[data-rack]')");
  change('  var decorateFrameV135=0;', '  window.rafexViewportIsMr=isMr;\n  var decorateFrameV135=0;');
  change("node.nodeType===1&&(node.matches('[data-rack],#m2LayoutSvg')",
    "node.nodeType===1&&!window.rafexViewportV248?.painted(node)&&(node.matches('[data-rack],#m2LayoutSvg')");
  // Only tunnel subtitles are fitted to the camera. New groups and changed
  // label signatures still go through the regular variant-label observer.
  change('for(const group of scene.querySelectorAll(rackSelector))dirtyGroups.add(group);',
    "for(const label of scene.querySelectorAll('[data-variant-detail-v306]'))dirtyGroups.add(label.closest(rackSelector));");
  return html;
}
