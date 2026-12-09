(function(){
 const api=window.RafexDeep598,states={mekik2:[],drive:[]},configs={drive:{groundPallet:true}};let dialog=null,rows=[],system='mekik2';const el=id=>document.getElementById(id),clone=v=>JSON.parse(JSON.stringify(v)),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const active=()=>typeof m2ActiveModule!=='undefined'&&['mekik2','drive'].includes(m2ActiveModule)?m2ActiveModule:null;
 window.rafexDeepSpecs598=()=>states[active()]||[];
 window.rafexDeepRestore598=d=>{const key=d?.rafexSystem==='drive'||d?.systemType==='drive'?'drive':'mekik2';configs[key]=clone((key==='drive'?d?.driveCustomizationV521:d?.mekikCustomizationV514)||{});if(key==='drive'){configs.drive.groundPallet??=true;configs.drive.heightMode??=d?.driveUprightMode;configs.drive.uprightHeight??=d?.driveManualUprightHeight;}states[key]=clone(configs[key].levelSpecs||[]);};
 let driveAutomaticHeight=0;
 window.rafexDriveEditorHeight=automatic=>{
  driveAutomaticHeight=automatic;
  const requested=Number(configs.drive.uprightHeight);
  return configs.drive.heightMode==='manual'&&requested>=automatic?Math.ceil(requested/50)*50:automatic;
 };
 window.rafexDriveEditorHeightValid=()=>{
  if(active()!=='drive'||configs.drive.heightMode!=='manual'||Number(configs.drive.uprightHeight)>=driveAutomaticHeight)return true;
  el('driveEditorUprightHeight')?.reportValidity();return false;
 };
 function syncDriveHeight(anchor){
  let row=el('driveEditorHeightRow');
  if(row){row.hidden=active()!=='drive';row.style.display=row.hidden?'none':'grid';}
  if(!anchor||active()!=='drive')return;
  const pallet=el('m2LevelH')?.closest('label');
  if(pallet&&pallet.previousElementSibling!==anchor)anchor.after(pallet);
  if(pallet)pallet.style.setProperty('display','grid','important');
  if(!row){
   row=document.createElement('div');row.id='driveEditorHeightRow';row.style.cssText='grid-column:1/-1;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px';
   row.innerHTML='<div class="input-field">Ayak boyu modu<div role="group" aria-label="Ayak boyu modu" style="display:flex;gap:4px;flex-wrap:wrap"><button type="button" id="driveEditorAutoMode">Otomatik</button><button type="button" id="driveEditorManualMode">Manuel</button></div></div><label class="input-field">Ayak boyu (mm)<input id="driveEditorUprightHeight" type="number" step="any" aria-describedby="driveEditorAutomaticHeight"></label><small id="driveEditorAutomaticHeight" style="grid-column:1/-1" aria-live="polite"></small>';
   (pallet||anchor).after(row);
   const input=el('driveEditorUprightHeight');
   const switchMode=mode=>{
    configs.drive.heightMode=mode;
    if(mode==='manual'&&!Number.isFinite(configs.drive.uprightHeight))configs.drive.uprightHeight=driveAutomaticHeight;
    drawMekik2();
    if(mode==='manual')input.focus();
   };
   el('driveEditorAutoMode').onclick=()=>switchMode('auto');
   el('driveEditorManualMode').onclick=()=>switchMode('manual');
   input.oninput=()=>{configs.drive.uprightHeight=input.valueAsNumber;drawMekik2();};
  }
  const input=el('driveEditorUprightHeight'),hint=el('driveEditorAutomaticHeight');
  const manual=configs.drive.heightMode==='manual';
  el('driveEditorAutoMode').setAttribute('aria-pressed',String(!manual));
  el('driveEditorManualMode').setAttribute('aria-pressed',String(manual));
  input.disabled=!manual;input.min=String(driveAutomaticHeight||1);
  if(!manual||document.activeElement!==input)input.value=String(manual?(configs.drive.uprightHeight??''):(driveAutomaticHeight||''));
  const invalid=manual&&!(Number(configs.drive.uprightHeight)>=driveAutomaticHeight);
  input.setCustomValidity(invalid?'Ayak boyu en az '+driveAutomaticHeight+' mm olmalı.':'');
  const format=value=>value.toLocaleString('tr-TR')+' mm';
  const rounded=Math.ceil(Number(configs.drive.uprightHeight)/50)*50;
  const heightText=driveAutomaticHeight?'Otomatik ayak boyu: '+format(driveAutomaticHeight)+(invalid?' · Manuel değer bu ölçüden kısa olamaz.':manual&&rounded!==Number(configs.drive.uprightHeight)?' · Uygulanan boy: '+format(rounded):''):'Otomatik ayak boyu hesaplanıyor';
  if(hint.textContent!==heightText)hint.textContent=heightText;
 }
 window.rafexDriveFirstRailHeight=(value,palletHeight,railHeight)=>active()==="drive"?Math.max(value,api.driveGroundClearance({...configs.drive,levelSpecs:states.drive},palletHeight,railHeight)):value;
 window.rafexDeepMetrics598=r=>active()?api.deepLevelModel598({...r,rafexSystem:active(),driveCustomizationV521:active()==="drive"?{...configs.drive,levelSpecs:states.drive}:undefined},states[active()]):null;
 window.rafexDeepDrawing598=()=>active()&&(states[active()].length||Object.keys(configs[active()]||{}).length)?{[active()==='drive'?'driveCustomizationV521':'mekikCustomizationV514']:{heightMode:'auto',...configs[active()],levelSpecs:clone(states[active()]),...(active()==='mekik2'?{heightMode:window.rafexMekikHeightV421?.snapshot?.().mekikUprightMode||'auto',uprightHeight:window.rafexMekikHeightV421?.snapshot?.().mekikManualUprightHeight}:{} )}}:{};
 function read(){return [...dialog.querySelectorAll('[data-level598]')].map(node=>({palletWeight:Number(node.querySelector('[data-weight]').value),palletHeight:Number(node.querySelector('[data-pallet]').value),height:node.querySelector('[data-height]').value===''?null:Number(node.querySelector('[data-height]').value),...(system==='drive'?{}:{selectionMode:node.querySelector('[data-mode]').value,traverseType:node.querySelector('[data-traverse]').value})}));}
 function refresh(){rows=read();const d=m2LastDrawing,model=api.deepLevelModel598({...d,rafexSystem:system},rows);dialog.querySelectorAll('[data-level598]').forEach((node,i)=>{const f=model.floors[i];node.querySelector('[data-height]').placeholder=String(Math.round(f.y));if(system==='drive')return;const select=node.querySelector('[data-traverse]'),manual=rows[i].selectionMode==='manual',choices=manual?api.deepTraverseCatalog598:api.deepTraverseCatalog598.filter(t=>f.choices.includes(t.grade+'|'+t.profile));select.innerHTML=choices.map(t=>'<option value="'+esc(t.grade+'|'+t.profile)+'">'+esc(t.profile+' '+t.grade)+' · '+t.capacity+' kg</option>').join('');select.value=f.traverseType;select.disabled=!manual;node.querySelector('small').textContent='K'+(i+1)+' · Travers başına '+Math.ceil(f.load)+' kg · '+(f.traverseType?f.traverseType.replace('|',' '):'Katalogda uygun profil yok');});dialog.querySelector('[role=alert]').textContent=model.errors.join(' ');}
 function syncDriveGround(){
  const first=el("driveFirstLevelHeight"),row=el("driveGroundPalletRow");
  if(row)row.hidden=active()!=="drive";
  if(!first||active()!=="drive")return;
  if(!row){
   const label=document.createElement("label");label.id="driveGroundPalletRow";label.className="drive-ground-pallet";
   const checkbox=document.createElement("input");checkbox.type="checkbox";checkbox.id="driveGroundPallet";
   label.append(checkbox,document.createTextNode(" İlk katın altına bir zemin paleti ekle"));
   const note=document.createElement("small");note.id="driveGroundPalletNote";label.append(note);
   first.closest("label")?.after(label);
   checkbox.onchange=()=>{configs.drive={...configs.drive,groundPallet:checkbox.checked};drawMekik2();window.dispatchEvent(new CustomEvent("rafex-deep-levels-applied",{detail:{system:"drive"}}));};
  }
  const checkbox=el("driveGroundPallet"),note=el("driveGroundPalletNote");if(!checkbox||!note)return;
  checkbox.checked=configs.drive?.groundPallet===true;
  const height=groundHeight(m2LastDrawing);
  note.textContent=checkbox.checked&&Number(first.value)<api.driveGroundClearance({...configs.drive,groundPalletHeight:height},height,m2LastDrawing?.railHeight)?"Zemin paleti için ilk ray kotu otomatik yükseltilir.":"";
 }
 function groundHeight(d){return Number(configs.drive?.groundPalletHeight??states.drive[0]?.palletHeight??d?.palletHeight??1200);}
 function groundField(d){
  return system==="drive"?'<section class="drive-ground-height"><b>Zemin</b><label>Palet yüksekliği (mm)<input data-ground-height type="number" required min="300" max="3000" step="1" value="'+groundHeight(d)+'"></label></section>':"";
 }
 function open(){if(!m2LastDrawing||!active())return;system=active();const d=m2LastDrawing;rows=Array.from({length:d.levels},(_,i)=>({...states[system][i],palletWeight:states[system][i]?.palletWeight??d.palletWeight,palletHeight:states[system][i]?.palletHeight??d.palletHeight}));dialog?.remove();dialog=document.createElement('dialog');dialog.id='deepLevels598';dialog.dataset.system=system;dialog.innerHTML='<header><h3>'+ (system==='drive'?'Drive-In':'Mekik')+' · Manuel yükseklik</h3><button data-close aria-label="Kapat">×</button></header><p>Katlar aşağıdan yukarıya sıralanır. Ağırlık tek palete aittir. Taşıma kotunu boş bırakırsanız alt katın yüksekliğine göre hesaplanır.</p><div class="deep-rows">'+groundField(d)+rows.map((r,i)=>'<section data-level598><b>K'+(i+1)+'</b><label>Palet ağırlığı (kg)<input data-weight type="number" min="0" max="10000" value="'+r.palletWeight+'"></label><label>Palet yüksekliği (mm)<input data-pallet type="number" min="300" max="3000" value="'+r.palletHeight+'"></label><label>Kat taşıma kotu (mm)<input data-height type="number" min="0" step="50" value="'+(r.height??'')+'"></label>'+(system==='drive'?'':'<label>Travers seçimi<select data-mode><option value="auto">Otomatik öneri</option><option value="manual"'+(r.selectionMode==='manual'?' selected':'')+'>Manuel seçim</option></select></label><label>Travers tipi<select data-traverse>'+api.deepTraverseCatalog598.map(t=>'<option value="'+esc(t.grade+'|'+t.profile)+'"'+(r.traverseType===t.grade+'|'+t.profile?' selected':'')+'>'+esc(t.profile+' '+t.grade)+'</option>').join('')+'</select></label><small></small>')+'</section>').join('')+'</div><p role="alert"></p><footer><button data-auto>Otomatik düzene dön</button><button data-cancel>Vazgeç</button><button data-save>Uygula</button></footer>';document.body.append(dialog);dialog.querySelector('[data-close]').onclick=dialog.querySelector('[data-cancel]').onclick=()=>dialog.close();dialog.addEventListener('input',refresh);dialog.addEventListener('change',refresh);dialog.querySelector('[data-auto]').onclick=()=>{states[system]=[];dialog.close();drawMekik2();window.dispatchEvent(new CustomEvent('rafex-deep-levels-applied',{detail:{system}}));};dialog.querySelector('[data-save]').onclick=()=>{refresh();const values=read(),model=api.deepLevelModel598({...d,rafexSystem:system},values);if(model.errors.length)return;const ground=dialog.querySelector('[data-ground-height]');if(ground&&!ground.reportValidity())return;if(ground)configs.drive={...configs.drive,groundPalletHeight:ground.valueAsNumber};states[system]=clone(values);dialog.close();drawMekik2();window.dispatchEvent(new CustomEvent('rafex-deep-levels-applied',{detail:{system}}));};refresh();dialog.showModal();}
 function sync(){const input=el('m2Levels');if(!input)return;let button=el('deepLevelsButton598');if(!button){button=document.createElement('button');button.id='deepLevelsButton598';button.type='button';button.textContent='Manuel yükseklik';button.onclick=open;}let anchor=el('m2DepthRowV423');const depthLabel=el('m2Depth')?.closest('label');if(!anchor&&depthLabel){anchor=document.createElement('div');anchor.id='m2DepthRowV423';anchor.style.cssText='display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px;grid-column:1/-1';depthLabel.before(anchor);anchor.append(depthLabel);depthLabel.style.gridColumn='auto';}if(anchor&&button.parentElement!==anchor)anchor.append(button);syncDriveHeight(anchor);syncDriveGround();button.hidden=typeof m2ActiveModule!=='undefined'&&!['mekik2','mekik','drive'].includes(m2ActiveModule);}
 const original=drawMekik2;drawMekik2=window.drawMekik2=function(){const result=original.apply(this,arguments);sync();return result;};sync();
 new MutationObserver(records=>{if(records.some(r=>[...r.addedNodes].some(n=>n.nodeType===1&&(n.id==='m2DepthRowV423'||n.querySelector?.('#m2Depth')))))sync();}).observe(el('page')||document.body,{childList:true,subtree:true});
})();
