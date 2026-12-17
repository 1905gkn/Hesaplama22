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
  return html;
}
