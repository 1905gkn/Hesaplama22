(() => {
  const VERSION = 'b2b-accessories-v2';
  const TYPES = {
    palletStop: { label: 'Palet Dayama' },
    hTraverse: { label: 'H Travers' },
    tray: { label: 'Tava' },
  };
  let accessories = [];
  const ZS_HEIGHTS = { 'ZS35|1.5':55, 'ZS35|2':55, 'ZS55|1.5':75, 'ZS55|2':75, 'ZS55|2.5':75, 'ZS65|1.5':85, 'ZS65|2':85, 'ZS65|2.5':85 };
  const freshCollectionFloor = () => ({ trayWidth:200, trayThickness:.8, traySelectionMode:'auto', traverse:'ZS55|1.5', load:200, selectionMode:'auto', height:500 });
  let collection = { enabled:false, groundGap:500, floors:[freshCollectionFloor()] };
  let appliedCollection={enabled:false,groundGap:500,floors:[]};
  const normalizeCollection = (raw = {}) => ({ enabled:raw.enabled===true, groundGap:Math.max(0,Math.min(5000,Number(raw.groundGap)||500)), floors:(Array.isArray(raw.floors)&&raw.floors.length?raw.floors:[freshCollectionFloor()]).slice(0,12).map((f)=>({trayWidth:[200,250,300].includes(Number(f?.trayWidth))?Number(f.trayWidth):300,trayThickness:[.6,.8,1,1.2,1.5,2].includes(Number(f?.trayThickness))?Number(f.trayThickness):.8,traySelectionMode:f?.traySelectionMode||'manual',load:Number(f?.load)||0,selectionMode:f?.selectionMode||'manual',traverse:(ZS_HEIGHTS[f?.traverse]||/^Kutu/.test(f?.traverse||''))?f.traverse:'',height:Math.max(100,Math.min(5000,Number(f?.height)||500))})) });
  const collectionPlan = (raw=appliedCollection) => { const s=normalizeCollection(raw);let cursor=s.groundGap;const floors=s.enabled?s.floors.map((f,index)=>{const bottom=cursor,zsHeight=window.RafexRackTravers?.height(f.traverse)||ZS_HEIGHTS[f.traverse]||75;cursor+=zsHeight+f.height;return{...f,index,bottom,zsHeight,top:cursor};}):[];return{floors,totalHeight:s.enabled?cursor:0}; };

  const cloneState = () => accessories.map((item) => ({
    type: item.type,
    levels: [...new Set((item.levels || []).map(Number).filter(Number.isFinite))].sort((a,b) => a-b),
    ...(item.type === 'tray' ? { width: [200,250,300].includes(Number(item.width)) ? Number(item.width) : 300,load:Number(item.load)||0,thickness:Number(item.thickness)||0,traySelectionMode:item.traySelectionMode||'auto' } : {}),
  }));
  const levelCount = () => Math.max(1, Math.min(15, Math.round(Number(document.getElementById('b2bLevels')?.value) || 1)));
  const sectionWidth = () => {
    try {
      const geometry = typeof window.b2bPalletGeometry === 'function' ? window.b2bPalletGeometry() : null;
      const value = Number(geometry?.sectionWidth || geometry?.calculatedWidth);
      if (value > 0) return value;
    } catch {}
    const count = Math.max(1, Number(document.getElementById('b2bPalletCount')?.value) || 3);
    const palletType = document.getElementById('b2bPalletType')?.value || 'euro';
    const palletWidth = palletType === 'american' ? 1000 : 800;
    return count * palletWidth + (count + 1) * 75;
  };
  const trayPlan = (clearWidth, trayWidth) => {
    const width = Math.max(0, Math.round(Number(clearWidth) || 0));
    const tray = [200,250,300].includes(Number(trayWidth)) ? Number(trayWidth) : 300;
    const full = Math.floor(width / tray);
    const remainder = width - full * tray;
    const pieces = full > 0 ? [{ width: tray, count: full }] : [];
    if (remainder >= 50) pieces.push({ width: remainder, count: 1 });
    return { clearWidth: width, trayWidth: tray, full, remainder, pieces, ignoredRemainder: remainder > 0 && remainder < 50 ? remainder : 0 };
  };

  function style() {
    if (document.querySelector(`style[data-${VERSION}]`)) return;
    const node = document.createElement('style');
    node.setAttribute(`data-${VERSION}`, '1');
    node.textContent = `
      .b2b-accessory-area{margin-top:14px;padding-top:14px;border-top:1px solid #e0e6e1}.b2b-accessory-launch{width:100%;padding:11px 12px;border:1px solid #173c2d;border-radius:9px;background:#173c2d;color:#fff;font-weight:800}.b2b-accessory-picker{display:none;grid-template-columns:repeat(3,1fr);gap:7px;margin-top:8px}.b2b-accessory-area.open .b2b-accessory-picker{display:grid}.b2b-accessory-picker button{padding:9px 6px;border:1px solid #d7dfd9;border-radius:8px;background:#f6f8f6;color:#173c2d;font-size:10px;font-weight:800}.b2b-accessory-list{display:grid;gap:9px;margin-top:10px}.b2b-accessory-card{padding:10px;border:1px solid #dce3de;border-radius:10px;background:#fbfcfb}.b2b-accessory-card-head{display:flex;align-items:center;justify-content:space-between;gap:8px}.b2b-accessory-card-head b{font-size:11px;color:#173c2d}.b2b-accessory-remove{padding:5px 8px;border:0;border-radius:7px;background:#f1e8e8;color:#8b2f2f;font-size:9px}.b2b-accessory-tray-width{display:flex;align-items:center;gap:5px;margin-top:9px}.b2b-accessory-tray-width span{font-size:9px;color:#69756d;font-weight:800}.b2b-accessory-tray-width button{padding:6px 9px;border:1px solid #d5ddd7;border-radius:7px;background:#fff;color:#173c2d;font-size:9px}.b2b-accessory-tray-width button.active{background:#f2c500;border-color:#d8b100;color:#17201b}.b2b-accessory-level-title{display:flex;align-items:center;justify-content:space-between;margin-top:9px}.b2b-accessory-level-title span{font-size:9px;color:#69756d;font-weight:800}.b2b-accessory-all{padding:5px 8px;border:1px solid #cdd7d1;border-radius:7px;background:#fff;color:#173c2d;font-size:9px}.b2b-accessory-levels{display:flex;flex-wrap:wrap;gap:5px;margin-top:6px}.b2b-accessory-levels button{min-width:34px;padding:6px 7px;border:1px solid #d3ddd6;border-radius:7px;background:#fff;color:#173c2d;font-size:9px}.b2b-accessory-levels button.active{background:#214f3b;border-color:#214f3b;color:#fff}.b2b-accessory-note{margin-top:7px;padding:7px 8px;border-radius:7px;background:#eef4ef;color:#526158;font-size:9px;line-height:1.4}.b2b-accessory-empty{padding:10px;border:1px dashed #ccd7cf;border-radius:9px;color:#7a867f;text-align:center;font-size:9px}@media(max-width:720px){.b2b-accessory-picker{grid-template-columns:1fr}}
      .b2b-accessory-picker{grid-template-columns:repeat(4,minmax(0,1fr))}.b2b-accessory-picker .b2b-collection-add{display:flex;align-items:center;justify-content:center;min-height:36px;padding:9px 6px;border:1px solid #d7dfd9;border-radius:8px;background:#f6f8f6;color:#173c2d;font-size:10px;font-weight:800;text-align:center;cursor:pointer}.b2b-accessory-picker .b2b-collection-add:hover,.b2b-accessory-picker .b2b-collection-add:focus-visible{border-color:#173c2d;background:#eef4ef;outline:none}.b2b-collection-card{margin-top:10px!important;padding:14px!important;border-color:#d9c7cb!important;border-radius:11px!important;background:#fbf7f8!important}.b2b-collection-card .b2b-accessory-card-head{padding-bottom:10px;border-bottom:1px solid #eadcdf}.b2b-collection-card .b2b-accessory-card-head b{color:#5b111d;font-size:12px}.b2b-collection-head-actions{display:flex;gap:6px}.b2b-collection-add-floor{padding:6px 9px;border:1px solid #173c2d;border-radius:7px;background:#173c2d;color:#fff;font-size:9px;font-weight:850}.b2b-collection-floor{margin-top:10px;padding:10px;border:1px solid #eadcdf;border-radius:9px;background:#fff}.b2b-collection-floor-head{display:flex;align-items:center;justify-content:space-between}.b2b-collection-floor-head b{color:#5b111d;font-size:10px}.b2b-collection-form{display:grid;gap:9px;margin-top:9px}.b2b-collection-row{display:grid;grid-template-columns:minmax(105px,1fr) minmax(150px,170px);align-items:center;gap:12px}.b2b-collection-row>span{color:#5f4b50;font-size:10px;font-weight:850;line-height:1.25}.b2b-collection-row input,.b2b-collection-row select{width:100%;min-width:0;min-height:40px;box-sizing:border-box;padding:9px 30px 9px 10px;border:1px solid #d9c7cb;border-radius:9px;background:#fff;color:#351218;font:800 11px Arial,sans-serif;outline:none}.b2b-collection-row input{padding-right:10px;text-align:right}.b2b-collection-row input:focus,.b2b-collection-row select:focus{border-color:#8d2638;box-shadow:0 0 0 3px #8d263820}.b2b-collection-card .b2b-accessory-note{margin-top:11px;padding:9px 10px;border:1px solid #eadcdf;background:#fff;color:#6b2835}.b2b-collection-card .b2b-accessory-note b{display:block;margin-bottom:3px;color:#5b111d}@media(max-width:720px){.b2b-accessory-picker{grid-template-columns:repeat(2,minmax(0,1fr))}.b2b-collection-row{grid-template-columns:1fr}.b2b-collection-row input{text-align:left}}
    `;
    document.head.appendChild(node);
  }

  function markup() {
    return `<div class="b2b-accessory-area" id="b2bAccessoryArea">
      <button class="b2b-accessory-launch" type="button" onclick="rafexAccessoryToggle()">+ Aksesuar Ekle</button>
      <div class="b2b-accessory-picker">
        <button type="button" onclick="rafexAccessoryAdd('palletStop')">Palet Dayama</button>
        <button type="button" onclick="rafexAccessoryAdd('hTraverse')">H Travers</button>
        <button type="button" onclick="rafexAccessoryAdd('tray')">Tava</button>
        <div role="button" tabindex="0" class="b2b-collection-add" onclick="event.stopPropagation();rafexCollectionAdd()" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();event.stopPropagation();rafexCollectionAdd()}">Toplama Katı</div>
      </div>
      <div class="b2b-accessory-card b2b-collection-card" id="b2bCollection" hidden></div>
      <div class="b2b-accessory-list" id="b2bAccessoryList"></div>
    </div>`;
  }

  function ensureArea() {
    if (document.getElementById('b2bAccessoryArea')) return true;
    const body = document.querySelector('.b2b-input-card .b2b-input-body');
    if (!body) return false;
    body.insertAdjacentHTML('beforeend', markup());
    return true;
  }

  function collectionOptions(options,state) {
    if(!state?.collectionLevels?.enabled)return options;
    const plan=b2bCollectionPlanV109(state);
    let out={...options,firstPalletPosition:'traverse',firstFloorGap:plan.totalHeight,collectionLevels:state.collectionLevels,collectionFloors:plan.floors};
    if(state.manualLevelSpecs?.length)out=window.rafexManualOptionsV121(out,state.manualLevelSpecs);
    out.footHeight=state.footHeightMode==='manual'&&Number(state.footHeight)>0?Number(state.footHeight):b2bHeightV109(out).automatic;
    return out;
  }
  function notify() {
    try {
      if(typeof window.b2bApplyInputs==='function')window.b2bApplyInputs({accessoryChange:true});else if(typeof window.b2bRefreshSummary==='function')window.b2bRefreshSummary();
      if(window.RafexB2BViewer?.getActiveViewer?.())window.RafexB2BViewer.update(window.b2b3DOptions());
    } catch (error) { console.warn('Aksesuar güncelleme', error); }
  }

  function render() {
    style();
    if (!ensureArea()) return;
    const list = document.getElementById('b2bAccessoryList');
    if (!list) return;
    const levels = levelCount();
    renderCollection();
    accessories = accessories.map((item) => ({ ...item, levels: (item.levels || []).filter((level) => level >= 1 && level <= levels) }));
    if (!accessories.length) {
      list.innerHTML = '<div class="b2b-accessory-empty">Henüz aksesuar eklenmedi.</div>';
      return;
    }
    const clear = sectionWidth();
    list.innerHTML = accessories.map((item, index) => {
      const selected = new Set(item.levels || []);
      const levelButtons = Array.from({ length: levels }, (_, i) => i + 1).map((level) => `<button type="button" class="${selected.has(level) ? 'active' : ''}" onclick="rafexAccessoryToggleLevel(${index},${level})">K${level}</button>`).join('');
      let trayControls = '';
      let note = '';
      if (item.type === 'tray') {
        const width = [200,250,300].includes(Number(item.width)) ? Number(item.width) : 300;
        const plan = trayPlan(clear, width);
        const f={trayWidth:width,trayThickness:Number(item.thickness)||0,load:Number(item.load)||0,traySelectionMode:item.traySelectionMode||'auto'};
        const fields=window.RafexRackTray?.fields(f,index,clear,window.RafexRackTray.depth(),false,'HR')||'';
        item.thickness=f.trayThickness;
        trayControls = `<label class="b2b-collection-row" style="margin-top:10px"><span>Seçilen her katın yükü (kg)</span><input type="number" min="1" required value="${item.load||''}" placeholder="Kat yükünü girin" oninput="event.stopPropagation();rafexAccessorySetTraySelection(${index},'load',this.value,true)" onchange="rafexAccessorySetTraySelection(${index},'load',this.value)"></label>`+fields.replace(/data-collection-index="(\d+)" data-collection-field="(\w+)"/g,(_,i,key)=>`oninput="event.stopPropagation()" onchange="rafexAccessorySetTraySelection(${i},'${key}',this.value)"`);

        const pieceText = plan.pieces.map((p) => `${p.count} × ${p.width} mm`).join(' + ') || 'Tava yok';
        note = `<div class="b2b-accessory-note">${clear.toLocaleString('tr-TR')} mm travers için: <b>${pieceText}</b>${plan.ignoredRemainder ? ` · kalan ${plan.ignoredRemainder} mm (&lt;50 mm) için tava eklenmez` : ''}.</div>`;
      }
      return `<div class="b2b-accessory-card">
        <div class="b2b-accessory-card-head"><b>${TYPES[item.type]?.label || item.type}</b><button class="b2b-accessory-remove" type="button" onclick="rafexAccessoryRemove(${index})">Kaldır</button></div>
        ${trayControls}
        <div class="b2b-accessory-level-title"><span>Eklenecek katlar</span><button class="b2b-accessory-all" type="button" onclick="rafexAccessoryAllLevels(${index})">${selected.size === levels ? 'Tümünü Kaldır' : 'Tüm Katlar'}</button></div>
        <div class="b2b-accessory-levels">${levelButtons}</div>
        ${note}
      </div>`;
    }).join('');
  }

  function savedCollectionCard(f,index){
    if(!(Number(f.load)>0))return `<section class="b2b-collection-floor" aria-label="Toplama Katı ${index+1} yük eksik"><b>Toplama Katı ${index+1} · Yük bilgisi eksik</b><p>Eski kayıtta kat yükü bulunmuyor. Ayak hesabını tamamlamak için girin.</p><label>Kat yükü (kg)<input id="collectionMissingLoad${index}" type="number" min="1" max="1500" required></label><button type="button" onclick="rafexCollectionCompleteLoad(${index})">Yükü Tamamla</button><small role="alert">${collection.floors[index]?.error||''}</small></section>`;
    const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const product=String(f.traverse).replace(/^Kutu(\d+)\|/,'Kutu $1×50 / ').replace('|',' / ')+' mm';
    return `<section class="b2b-collection-floor b2b-collection-saved" aria-label="Toplama Katı ${index+1} kaydedildi" style="padding:10px"><div class="b2b-collection-floor-head"><b>Toplama Katı ${index+1}</b><div style="display:flex;flex-direction:column;align-items:flex-end;gap:4px"><button class="b2b-accessory-remove" type="button" aria-label="Toplama Katı ${index+1} kaldır" onclick="rafexCollectionRemoveFloor(${index})">Kaldır</button><span style="font-size:9px;color:#365b46">✓ Kaydedildi</span></div></div><div style="margin-top:6px;font-size:10px;line-height:1.5;color:#5f4b50;overflow-wrap:anywhere">${esc(product)} · ST37<br>${Number(f.load)} kg · Kat yüksekliği ${Number(f.height)} mm<br>Tava ${Number(f.trayWidth)} × ${Number(f.trayThickness)} mm</div></section>`;
  }

  function renderCollection() {
    const host=document.getElementById('b2bCollection');if(!host)return;host.hidden=!collection.enabled;if(!collection.enabled){host.innerHTML='';return;}
    collection.floors.forEach((f,i)=>{if(!appliedCollection.floors[i])window.RafexRackTravers?.updateFloor(f,sectionWidth());});
    const p=collectionPlan(),opts=(values,current,label=(v)=>v)=>values.map((v)=>`<option value="${v}" ${String(v)===String(current)?'selected':''}>${label(v)}</option>`).join('');
    const floors=collection.floors.map((f,index)=>appliedCollection.floors[index]?savedCollectionCard(appliedCollection.floors[index],index):`<section class="b2b-collection-floor"><div class="b2b-collection-floor-head"><b>Toplama Katı ${index+1}</b>${collection.floors.length>1?`<button class="b2b-accessory-remove" type="button" onclick="rafexCollectionRemoveFloor(${index})">Katı Kaldır</button>`:''}</div><div class="b2b-collection-form">${index===0?`<label class="b2b-collection-row"><span>Z – 1. kat arası mesafe</span><input aria-label="Z – 1. kat arası mesafe" type="number" min="0" max="5000" step="10" value="${collection.groundGap}" onchange="rafexCollectionSet(${index},'groundGap',this.value)"></label>`:''}${(window.RafexRackTravers?.floorFields(f,index,sectionWidth(),false)||'').replace(/data-collection-index="(\d+)" data-collection-field="(\w+)"/g,(_,i,key)=>`oninput="event.stopPropagation();rafexCollectionSet(${i},'${key}',this.value,true)" onchange="rafexCollectionSet(${i},'${key}',this.value)"`)}${(window.RafexRackTray?.fields(f,index,sectionWidth(),window.RafexRackTray.depth(),false)||'').replace(/data-collection-index="(\d+)" data-collection-field="(\w+)"/g,(_,i,key)=>`oninput="event.stopPropagation();rafexCollectionSet(${i},'${key}',this.value,true)" onchange="rafexCollectionSet(${i},'${key}',this.value)"`)}<label class="b2b-collection-row"><span>Kat yüksekliği</span><input aria-label="${index+1}. kat yüksekliği" type="number" min="100" max="5000" step="10" value="${f.height}" onchange="rafexCollectionSet(${index},'height',this.value)"></label><button type="button" class="b2b-collection-add-floor" style="width:100%;min-height:38px" onmousedown="event.preventDefault()" onclick="rafexCollectionSave(${index})">Toplama Katını Kaydet</button><small role="status" style="color:${f.error?'#a71930':'#365b46'};line-height:1.4">${f.error||f.savedMessage||'Görsele eklemek için kaydedin.'}</small></div></section>`).join('');
    host.innerHTML=`<div class="b2b-accessory-card-head"><b>Toplama Katları</b><div class="b2b-collection-head-actions"><button class="b2b-collection-add-floor" type="button" onclick="rafexCollectionAddFloor()">+ Kat Ekle</button><button class="b2b-accessory-remove" type="button" onclick="rafexCollectionRemove()">Tümünü Kaldır</button></div></div>${floors}<div class="b2b-accessory-note"><b>Kaydedilen toplama yüksekliği · ${p.totalHeight.toLocaleString('tr-TR')} mm</b>${p.floors.map((floor,index)=>`${index?'+ ':''}${index===0?collection.groundGap+' mm zemin + ':''}${floor.zsHeight} mm travers + ${floor.height} mm kat`).join(' ')}. Sonrasında CC traversli normal katlar başlar.</div>`;
  }

  window.rafexAccessoryToggle = () => {
    ensureArea();
    document.getElementById('b2bAccessoryArea')?.classList.toggle('open');
  };
  window.rafexAccessoryAdd = (type) => {
    if (!TYPES[type]) return;
    const existing = accessories.findIndex((item) => item.type === type);
    if (existing < 0) accessories.push({ type, levels: [], ...(type === 'tray' ? { width:200,load:0,thickness:0,traySelectionMode:'auto' } : {}) });
    document.getElementById('b2bAccessoryArea')?.classList.add('open');
    render();
    notify();
  };
  window.rafexAccessoryRemove = (index) => { accessories.splice(index, 1); render(); notify(); };
  window.rafexAccessoryToggleLevel = (index, level) => {
    const item = accessories[index]; if (!item) return;
    if(item.type==='tray'&&!item.levels.includes(level)&&(!(item.load>0)||!(item.thickness>0))){render();return;}
    const set = new Set(item.levels || []); set.has(level) ? set.delete(level) : set.add(level); item.levels = [...set].sort((a,b) => a-b); render(); notify();
  };
  window.rafexAccessoryAllLevels = (index) => {
    const item = accessories[index]; if (!item) return;
    if(item.type==='tray'&&item.levels.length!==levelCount()&&(!(item.load>0)||!(item.thickness>0))){render();return;}
    const count = levelCount(); item.levels = (item.levels || []).length === count ? [] : Array.from({length:count},(_,i)=>i+1); render(); notify();
  };
  window.rafexAccessorySetTrayWidth = (index, width) => {
    const item = accessories[index]; if (!item || item.type !== 'tray') return;
    item.width = [200,250,300].includes(Number(width)) ? Number(width) : 300; render(); notify();
  };
  window.rafexAccessorySetTraySelection=(index,key,value,deferRender=false)=>{
    const item=accessories[index];if(item?.type!=='tray')return;
    if(key==='trayWidth')item.width=Number(value);
    else if(key==='trayThickness'){item.thickness=Number(value);item.traySelectionMode='manual';}
    else if(key==='traySelectionMode')item.traySelectionMode=value==='manual'?'manual':'auto';
    else if(key==='load')item.load=Number(value)||0;
    if(!deferRender){render();notify();}
  };
  window.rafexAccessoryState = () => cloneState();
  window.rafexCollectionAdd=()=>{collection=normalizeCollection({...collection,enabled:true});document.getElementById('b2bAccessoryArea')?.classList.add('open');render();};
  window.rafexCollectionRemove=()=>{collection.enabled=false;appliedCollection={enabled:false,groundGap:500,floors:[]};render();notify();};
  window.rafexCollectionAddFloor=()=>{if(collection.floors.length<12)collection.floors.push(freshCollectionFloor());render();};
  window.rafexCollectionRemoveFloor=(index)=>{if(!Number.isInteger(index)||index<0||index>=collection.floors.length)return;collection.floors.splice(index,1);appliedCollection.floors.splice(index,1);appliedCollection.enabled=appliedCollection.floors.length>0;if(!collection.floors.length)collection.floors.push(freshCollectionFloor());render();notify();};
  window.rafexCollectionSet=(index,key,value,deferRender=false)=>{if(appliedCollection.floors[index])return;const f=collection.floors[index]||freshCollectionFloor();if(key==='groundGap')collection.groundGap=value===''?'':Number(value);else if(key==='trayWidth')f.trayWidth=[200,250,300].includes(Number(value))?Number(value):300;else if(key==='trayThickness'){f.trayThickness=Number(value)||0;f.traySelectionMode='manual';}else if(key==='traySelectionMode')f.traySelectionMode=value==='manual'?'manual':'auto';else if(key==='load'){f.load=Math.max(0,Number(value)||0);f.selectionMode='auto';}else if(key==='selectionMode')f.selectionMode=value==='manual'?'manual':'auto';else if(key==='traverse'){f.traverse=value;f.selectionMode='manual';}else if(key==='height')f.height=value===''?'':Number(value);f.error='';f.savedMessage='';collection.floors[index]=f;if(!deferRender)render();};
  window.rafexCollectionSave=(index)=>{
    const f=collection.floors[index];if(!f||appliedCollection.floors[index])return;
    const host=document.querySelectorAll('#b2bCollection .b2b-collection-floor')[index];
    if(host){for(const el of host.querySelectorAll('input,select')){const key=el.getAttribute('onchange')?.match(/rafexCollectionSet\(\d+,'(\w+)'/)?.[1];if(!key)continue;const value=el.value;if(key==='groundGap')collection.groundGap=value===''?'':Number(value);else f[key]=['traverse','selectionMode','traySelectionMode'].includes(key)?value:value===''?'':Number(value);}}
    window.RafexRackTravers?.updateFloor(f,sectionWidth());
    window.RafexRackTray?.update(f,sectionWidth(),window.RafexRackTray.depth());
    const errors=[];
    if(!window.RafexRackTray?.canSave(f,sectionWidth(),window.RafexRackTray.depth()))errors.push("Tabloda uygun tava önerisi yok. Kat kaydedilemez.");
    if(collection.groundGap===''||!Number.isFinite(Number(collection.groundGap))||Number(collection.groundGap)<0||Number(collection.groundGap)>5000)errors.push('Zemin mesafesini 0–5000 mm arasında girin.');
    if(!(Number(f.load)>0&&Number(f.load)<=1500))errors.push('Kat yükünü 1–1500 kg arasında girin.');
    if(!(Number(f.height)>=100&&Number(f.height)<=5000))errors.push('Kat yüksekliğini 100–5000 mm arasında girin.');
    if(![200,250,300].includes(Number(f.trayWidth)))errors.push('Tava enini seçin.');
    if(![.6,.8,1,1.2,1.5,2].includes(Number(f.trayThickness)))errors.push('Tava kalınlığını seçin.');
    if(!f.traverse)errors.push('Travers seçin; boy ve yük için öneriyi kontrol edin.');
    if(index>appliedCollection.floors.length)errors.push('Önce önceki toplama katını kaydedin.');
    if(errors.length){f.error=errors.join(' ');f.savedMessage='';render();return;}
    const saved={...f};delete saved.error;delete saved.savedMessage;
    appliedCollection.groundGap=Number(collection.groundGap);appliedCollection.floors[index]=saved;appliedCollection.enabled=true;
    f.error='';f.savedMessage='Kat görsele eklendi.';notify();render();
  };
  window.rafexTrayPlan = trayPlan;
  window.rafexB2BCollectionStateV549=()=>normalizeCollection(appliedCollection);
  window.rafexCollectionFootLoads=()=>{
    const plan=collectionPlan();
    return {enabled:appliedCollection.enabled&&plan.floors.length>0,load:plan.floors.reduce((sum,f)=>sum+Math.max(0,Number(f.load)||0),0),firstSupportHeight:plan.floors.length?plan.totalHeight+(Number(window.b2bTraverseHeight?.())||140):0,missing:plan.floors.some(f=>!(Number(f.load)>0))};
  };
  window.rafexCollectionCompleteLoad=index=>{
    const saved=appliedCollection.floors[index];if(!saved||Number(saved.load)>0)return;
    const load=Number(document.getElementById('collectionMissingLoad'+index)?.value);
    collection.floors[index]={...saved,load,selectionMode:'auto',traySelectionMode:'auto'};
    appliedCollection.floors[index]=null;
    window.rafexCollectionSave(index);
    if(!appliedCollection.floors[index])appliedCollection.floors[index]=saved;
    render();notify();
  };

  function hook(name, factory) {
    const current = window[name];
    if (typeof current !== 'function' || current.__rafexAccessories) return;
    const wrapped = factory(current); wrapped.__rafexAccessories = true; window[name] = wrapped;
  }

  function installHooks() {
    hook('b2bVerticalLayout',(previous)=>function(...args){
      const out=previous.apply(this,args);if(!appliedCollection.enabled)return out;
      const plan=collectionPlan(),firstLoadBottom=plan.totalHeight+out.traverseHeight;
      const rows=window.rafexMainManualRowsV549?.()||[];
      const physical=rows.length?window.rafexManualOptionsV121({...out,traverseHeight:out.traverseHeight,lastPalletOverlap:Number(typeof b2bLastPalletOverlap==='number'?b2bLastPalletOverlap:out.palletHeight/2),firstPalletPosition:'traverse',firstFloorGap:plan.totalHeight,collectionLevels:normalizeCollection(appliedCollection),collectionFloors:plan.floors},rows):null;
      const automaticFootHeight=physical?b2bHeightV109(physical).automatic:Math.ceil((firstLoadBottom+(out.levels-1)*out.levelStep+Number(typeof b2bLastPalletOverlap==='number'?b2bLastPalletOverlap:out.palletHeight/2))/50)*50;
      const input=document.getElementById('b2bFootHeight'),manual=document.getElementById('b2bFootHeightMode')?.value==='manual';
      if(input)input.disabled=!manual;
      return {...out,firstLoadBottom,groundPallet:false,traverseLevels:out.levels,automaticFootHeight,footHeight:manual&&Number(input?.value)>0?Number(input.value):automaticFootHeight};
    });
    hook('b2bPanelMarkup', (previous) => function (...args) {
      const html = previous.apply(this, args);
      setTimeout(render, 0);
      if (html.includes('id="b2bAccessoryArea"')) return html;
      const needle = '<input id="b2bModuleCount" type="hidden" value="1">';
      return html.includes(needle) ? html.replace(needle, `${needle}${markup()}`) : html;
    });
    hook('b2bReadInputState', (previous) => function (...args) {
      const state = previous.apply(this, args);
      return state ? { ...state, accessories: cloneState(), collectionLevels:normalizeCollection(appliedCollection), ...(appliedCollection.enabled?{firstPalletPosition:'traverse',firstFloorGap:collectionPlan().totalHeight}:{}) } : state;
    });
    hook('b2bApplySavedInputState', (previous) => function (state, ...args) {
      accessories = Array.isArray(state?.accessories) ? state.accessories.filter((item) => TYPES[item?.type]).map((item) => ({ type:item.type, levels:Array.isArray(item.levels)?item.levels.map(Number).filter(Number.isFinite):[], ...(item.type === 'tray' ? { width:[200,250,300].includes(Number(item.width))?Number(item.width):300,load:Number(item.load)||0,thickness:Number(item.thickness)||0,traySelectionMode:item.traySelectionMode||(item.thickness?'manual':'auto') } : {}) })) : [];
      collection = normalizeCollection(state?.collectionLevels);appliedCollection=collection.enabled?JSON.parse(JSON.stringify(collection)):{enabled:false,groundGap:500,floors:[]};
      const result = previous.call(this, state, ...args);
      setTimeout(() => { render(); notify(); }, 0);
      return result;
    });
    hook('b2b3DOptions', (previous) => function (...args) {
      const options = previous.apply(this, args);
      const plan=collectionPlan();
      return collectionOptions({...options,accessories:cloneState(),collectionLevels:normalizeCollection(appliedCollection),collectionFloors:plan.floors},window.b2bReadInputState());
    });
    hook('m2Rack3DOptions', (previous) => function (rack, ...args) {
      const options = previous.call(this, rack, ...args);
      const saved = Array.isArray(rack?.b2b?.accessories) ? rack.b2b.accessories : cloneState();
      const savedCollection=normalizeCollection(rack?.b2b?.collectionLevels), oldCollection=appliedCollection;appliedCollection=savedCollection;const plan=collectionPlan();appliedCollection=oldCollection;
      const result=collectionOptions({...options,accessories:saved.map(item=>({...item,levels:[...(item.levels||[])]})),collectionLevels:savedCollection,collectionFloors:plan.floors},rack?.b2b||{});
      if(!rack?.b2b?.mr)result.dimensions={levels:true,markers:true,eye:true,width:true,depth:true};
      return result;
    });
    hook('b2bApplyInputs', (previous) => function (event, ...args) {
      const result = previous.call(this, event, ...args);
      if (event?.target?.id === 'b2bLevels' || event?.target?.id === 'b2bPalletCount' || event?.target?.id === 'b2bPalletType' || event?.accessoryChange) setTimeout(render, 0);
      return result;
    });
  }

  const TRAVERSE_FRONT_OFFSET = 81.59595;
  const TRAVERSE_BACK_OFFSET = 1077.32687;

  function patchViewerAccessoryPlacement(viewer) {
    if (!viewer || viewer.__rafexAccessoryPlacementV2 || typeof viewer.addAccessories !== 'function') return viewer;
    viewer.__rafexAccessoryPlacementV2 = true;

    const addNativeAccessories = viewer.addAccessories;
    viewer.addAccessories = function (section, sectionScale, depthScale) {
      const items = Array.isArray(this.options.accessories) ? this.options.accessories : [];
      if (!items.length) return;
      const useNativeStops = typeof this.doubleRowPalletStopModel === 'function';
      const stops = useNativeStops ? items.filter(item => item.type === 'palletStop') : [];
      if (stops.length) {
        const options = this.options;
        try {
          this.options = {...options, accessories:stops, collectionFloors:[]};
          addNativeAccessories.call(this, section, sectionScale, depthScale);
        } finally { this.options = options; }
      }
      const clearLeft = 126.70318603515625 * sectionScale;
      const clearWidth = this.options.sectionWidth;
      const frontBeamY = TRAVERSE_FRONT_OFFSET * depthScale;
      const rearBeamY = TRAVERSE_BACK_OFFSET * depthScale;
      const beamSeatSpan = Math.max(100, rearBeamY - frontBeamY);

      items.forEach((accessory) => {
        if (useNativeStops && accessory.type === 'palletStop') return;
        const levels = Array.isArray(accessory.levels) ? accessory.levels : [];
        levels.forEach((humanLevel) => {
          const level = Math.max(0, Math.min(14, Math.round(Number(humanLevel) || 1) - 1));
          const maxTraverse = this.options.firstPalletPosition === 'traverse' ? this.options.levels : Math.max(0, this.options.levels - 1);
          if (level >= maxTraverse) return;
          if (this.options.tunnelHeight > 0 && this.traverseTop(level) <= this.options.tunnelHeight) return;
          const supportTop = this.traverseBottom(level) + this.options.traverseHeight;

          if (accessory.type === 'palletStop' && this.models.palletStop) {
            const stop = this.accessoryModel(this.models.palletStop, { x:clearWidth, y:163 * depthScale, z:90 }, false);
            stop.name = `Palet Dayama K${humanLevel}`;
            stop.position.set(clearLeft - 4 * sectionScale, 42 * depthScale, -(supportTop + 40));
            section.add(stop);
            return;
          }

          if (accessory.type === 'hTraverse' && this.models.hTraverse) {
            const targetX = Math.max(200, clearWidth - 106 * sectionScale);
            const reversedSource = this.models.hTraverse.clone(true);
            reversedSource.scale.z *= -1;
            const h = this.accessoryModel(reversedSource, { x:targetX, y:beamSeatSpan, z:89 }, true);
            h.name = `H Travers K${humanLevel}`;
            h.position.set(clearLeft + 50 * sectionScale, frontBeamY, -supportTop);
            section.add(h);
            return;
          }

          if (accessory.type === 'tray' && this.models.tray) {
            let cursor = 0;
            const pieces = this.trayPiecePlan(clearWidth, accessory.width);
            pieces.forEach((pieceWidth, pieceIndex) => {
              const tray = this.accessoryModel(this.models.tray, { x:pieceWidth, y:beamSeatSpan, z:45 }, true);
              tray.name = `Tava K${humanLevel}-${pieceIndex + 1} · ${pieceWidth} mm`;
              tray.position.set(clearLeft + cursor, frontBeamY, -supportTop);
              section.add(tray);
              cursor += pieceWidth;
            });
          }
        });
      });
    };
    return viewer;
  }

  function installViewerAccessoryPlacementFix() {
    const service = window.RafexB2BViewer;
    if (!service || typeof service.mount !== 'function') return false;
    if (service.mount.__rafexAccessoryPlacementV2) return true;
    const originalMount = service.mount;
    const wrappedMount = function (...args) {
      return patchViewerAccessoryPlacement(originalMount.apply(this, args));
    };
    wrappedMount.__rafexAccessoryPlacementV2 = true;
    wrappedMount.__rafexOriginal = originalMount;
    service.mount = wrappedMount;
    return true;
  }

  style();
  document.addEventListener('click',event=>{
    const button=event.target?.closest?.('button');
    if(!button||!['m2SaveRackButton','m2ProjectSaveButton'].includes(button.id))return;
    if(document.getElementById('b2bAccessoryArea')&&window.rafexCollectionFootLoads().missing){event.preventDefault();event.stopImmediatePropagation();alert('Toplama katlarında yük bilgisi eksik. Önce eksik kat yüklerini tamamlayın.');}
  },true);
  installHooks();
  installViewerAccessoryPlacementFix();
  setTimeout(render, 0);
  window.addEventListener('rafex-b2b-viewer-ready', () => {
    installHooks();
    installViewerAccessoryPlacementFix();
  });
})();

