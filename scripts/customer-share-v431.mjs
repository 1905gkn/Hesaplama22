import fs from 'node:fs';
let areaMaskSequence436=0;
const areaMaskStates436=new WeakMap();
export function areaBoundaryMask436(root){
 if(!root?.getScreenCTM)return;
 const matrix=root.getScreenCTM();if(!matrix)return;
 const inverse=matrix.inverse();
 const boundaries=[...root.querySelectorAll('.m2-floor-area,.m2-floor-walls,.m2-floor-draft,.rafex-cad-wall')].filter(n=>!n.closest('[data-area-mask-v436]'));
 if(!boundaries.length)return;
 const texts=[...root.querySelectorAll('text[data-dimension-key],text.m2-layout-label,text.m2-area-dimension,text.m2-wall-distance-label,text.m2-rack-distance-label,text.m2-free-measure-label,text.m2-user-note')];
 const polygons=[];
 for(const text of texts){try{const style=getComputedStyle(text);if(style.display==='none'||style.visibility==='hidden'||!text.textContent?.trim())continue;const b=text.getBBox();if(!b.width||!b.height)continue;const p=Math.max(.5,Math.min(3,b.height*.16)),m=inverse.multiply(text.getScreenCTM());polygons.push([[b.x-p,b.y-p],[b.x+b.width+p,b.y-p],[b.x+b.width+p,b.y+b.height+p],[b.x-p,b.y+b.height+p]].map(([x,y])=>[(m.a*x+m.c*y+m.e).toFixed(3),(m.b*x+m.d*y+m.f).toFixed(3)].join(',')).join(' '));}catch{}}
 const signature=JSON.stringify([polygons,boundaries.map(n=>[n.tagName,n.getAttribute('points'),n.getAttribute('d'),n.getAttribute('x1'),n.getAttribute('y1'),n.getAttribute('x2'),n.getAttribute('y2'),n.getAttribute('transform')])]);
 let state=areaMaskStates436.get(root);if(state?.signature===signature&&state.defs.isConnected)return;
 const ns='http://www.w3.org/2000/svg',make=(tag,attrs={})=>{const n=document.createElementNS(ns,tag);for(const [key,value] of Object.entries(attrs))n.setAttribute(key,String(value));return n;};
 if(!state){root.querySelectorAll('[data-area-mask-v436]').forEach(n=>n.remove());state={id:'rafex-area-mask-'+(++areaMaskSequence436),defs:make('defs',{'data-area-mask-v436':'defs'}),backgrounds:[]};areaMaskStates436.set(root,state);root.prepend(state.defs);}
 if(!state.defs.isConnected)root.prepend(state.defs);state.signature=signature;state.backgrounds.forEach(n=>n.remove());state.backgrounds=[];state.defs.replaceChildren();
 const cutout=make('g',{id:state.id+'-cutout',fill:'black'});for(const points of polygons)cutout.append(make('polygon',{points,fill:'black'}));state.defs.append(cutout);
 boundaries.forEach((target,index)=>{try{const box=target.getBBox(),m=target.getScreenCTM().inverse().multiply(matrix),pad=Math.max(8,Number.parseFloat(getComputedStyle(target).strokeWidth)||0),id=state.id+'-'+index;
  const mask=make('mask',{id,maskUnits:'userSpaceOnUse',maskContentUnits:'userSpaceOnUse',x:box.x-pad,y:box.y-pad,width:Math.max(1,box.width)+pad*2,height:Math.max(1,box.height)+pad*2,style:'mask-type:luminance'});
  mask.append(make('rect',{x:box.x-pad,y:box.y-pad,width:Math.max(1,box.width)+pad*2,height:Math.max(1,box.height)+pad*2,fill:'white'}),make('use',{href:'#'+state.id+'-cutout',transform:'matrix('+[m.a,m.b,m.c,m.d,m.e,m.f].join(' ')+')'}));state.defs.append(mask);
  // Preserve the floor fill; the mask only needs to interrupt its outline.
  if(target.matches('.m2-floor-area')&&getComputedStyle(target).fill!=='none'){const background=target.cloneNode(false);background.removeAttribute('class');background.removeAttribute('id');background.removeAttribute('mask');for(const attr of [...background.attributes])if(attr.name.startsWith('on'))background.removeAttribute(attr.name);background.setAttribute('data-area-mask-v436','floor-fill');background.style.cssText='fill:'+getComputedStyle(target).fill+';stroke:none;pointer-events:none;';target.before(background);state.backgrounds.push(background);}
  target.setAttribute('mask','url(#'+id+')');
 }catch{}});
}
export function areaBoundaryRuntime436(){
 if(window.rafexAreaMasks436)return;
 const roots='#m2LayoutSvg,#m2ReportFloor svg,#m2CorporatePreview svg,#m2CorporatePrint svg,#m2CorporatePrintArea svg';
 const geometry='.m2-floor-area,.m2-floor-walls,.m2-floor-draft,.rafex-cad-wall,text[data-dimension-key],text.m2-layout-label,text.m2-area-dimension,text.m2-wall-distance-label,text.m2-rack-distance-label,text.m2-free-measure-label,text.m2-user-note';
 const attached=new WeakSet(),dirty=new Set();
 let queued=false,discover=false;
 const own=node=>node?.nodeType===1&&!!node.closest?.('[data-area-mask-v436]');
 const affectsGeometry=node=>node?.nodeType===1&&!own(node)&&
   !!(node.closest?.(geometry)||node.querySelector?.(geometry));
 const size=value=>(value||'').trim().split(/[\s,]+/).slice(2).map(Number).join(',');
 function relevant(record,root){
  const {target,type,attributeName,oldValue}=record;
  if(own(target))return false;
  if(type==='attributes'&&target===root){
   if(attributeName==='style'&&root.id==='m2LayoutSvg'&&window.rafexViewportV248?.panning)return false;
   return attributeName!=='viewBox'||size(oldValue)!==size(root.getAttribute('viewBox'));
  }
  if(type==='characterData')return affectsGeometry(target.parentElement);
  if(type==='childList'){
   if(target.closest?.(geometry))return true;
   return [...record.addedNodes,...record.removedNodes].some(affectsGeometry);
  }
  return affectsGeometry(target);
 }
 const resize=typeof ResizeObserver==='function'?new ResizeObserver(entries=>{
  for(const {target} of entries)request(target);
 }):null;
 function attach(root){
  if(attached.has(root))return;
  attached.add(root);resize?.observe(root);
  new MutationObserver(records=>{
   if(records.some(record=>relevant(record,root)))request(root);
  }).observe(root,{subtree:true,childList:true,characterData:true,attributes:true,
   attributeOldValue:true,attributeFilter:['transform','x','y','points','d','viewBox','font-size','style']});
 }
 function run(){
  queued=false;
  if(discover){
   discover=false;
   for(const root of document.querySelectorAll(roots)){attach(root);dirty.add(root);}
  }
  for(const root of dirty)if(root.isConnected&&!(root.id==='m2LayoutSvg'&&window.rafexViewportV248?.scene))areaBoundaryMask436(root);
  dirty.clear();
 }
 function request(root){
  if(root)dirty.add(root);
  else discover=true;
  if(!queued){queued=true;requestAnimationFrame(run);}
 }
 const refresh=()=>request();
 new MutationObserver(records=>{
  if(records.some(record=>[...record.addedNodes].some(node=>node.nodeType===1&&
    (node.matches?.(roots)||node.querySelector?.(roots)))))refresh();
 }).observe(document.body,{subtree:true,childList:true});
 window.addEventListener('resize',refresh);
 document.fonts?.ready.then(refresh);
 window.rafexAreaMasks436={apply:areaBoundaryMask436,refresh};
 refresh();
}

export function customerShareRuntime431(){
 if(window.rafexCustomerShare431)return;
 const $=id=>document.getElementById(id);let busy=false,dialog;
 async function api(path,options={}){const r=await fetch('/api/customer-shares'+path,{...options,headers:{'content-type':'application/json',...options.headers},cache:'no-store'});let data;try{data=await r.json();}catch{throw Error('Paylaşım sunucusu yanıt vermedi.');}if(!r.ok)throw Error(data.error||'Paylaşım işlemi tamamlanamadı.');return data;}
 const setStatus=text=>{if($('shareStatus431'))$('shareStatus431').textContent=text;};
 let listRequest;
 async function list(){
  listRequest?.abort();
  const controller=listRequest=new AbortController(),target=$('shareList431');
  target.setAttribute('aria-busy','true');
  target.textContent='Bağlantılar yükleniyor…';
  try{
   const data=await api('',{signal:controller.signal});
   if(listRequest!==controller)return;
   const host=document.createDocumentFragment();
   const shares=(data.shares||[]).filter(row=>row.ready);if(!shares.length)host.textContent='Henüz müşteri bağlantısı yok.';for(const row of shares){const line=document.createElement('div');line.className='share-item431';const name=document.createElement('span');name.textContent=row.title+' · '+new Date(row.expires_at).toLocaleDateString('tr-TR');line.append(name);const active=!row.revoked&&Date.parse(row.expires_at)>Date.now();if(active){const copy=document.createElement('button');copy.type='button';copy.textContent='Linki kopyala';copy.onclick=()=>{if(row.url)copyText(row.url);else setStatus('Bağlantı adresi yenilenemedi. Listeyi tekrar açın.');};const revoke=document.createElement('button');revoke.type='button';revoke.textContent='İptal et';revoke.onclick=async()=>{if(!confirm('Bu müşteri bağlantısı iptal edilsin mi?'))return;try{await api('/'+row.token,{method:'DELETE'});await list();}catch(e){setStatus(e.message);}};line.append(copy,revoke);}else{const label=document.createElement('small');label.textContent=row.revoked?'İptal edildi':'Süresi doldu';line.append(label);}const approval=document.createElement('strong');approval.textContent=row.approved?'Onaylandı':'Onay bekleniyor';approval.style.cssText='margin-left:auto;white-space:nowrap;color:'+(row.approved?'#176442':'#7c807d');if(row.approved)approval.title=row.approved.name+' · '+new Date(row.approved.approved_at).toLocaleString('tr-TR');line.append(approval);host.append(line);}
   target.replaceChildren(host);
  }catch(e){if(listRequest===controller)target.textContent=e.message;}
  finally{if(listRequest===controller){listRequest=null;target.removeAttribute('aria-busy');}}
 }
 async function copyText(text){try{await navigator.clipboard.writeText(text);setStatus('Bağlantı kopyalandı. Şifre belirlediyseniz müşteriye ayrıca iletin.');}catch{const box=$('shareLink431');box.value=text;box.hidden=false;box.focus();box.select();setStatus('Bağlantıyı seçip kopyalayabilirsiniz.');}}
 navigator.serviceWorker?.addEventListener('message',e=>{if(e.data?.type==='RAFEX_PROJECT_APPROVED'&&dialog?.open)void list();});
 function open(listOnly=false){if(!dialog){dialog=document.createElement('dialog');dialog.id='customerShareDialog431';dialog.innerHTML='<form method="dialog" class="share-head431"><h2>Müşteriyle paylaş</h2><button aria-label="Kapat">✕</button></form><div id="shareCreation431"><p>İsteğe bağlı şifreli, süreli ve yalnızca görüntülenebilen 3D yerleşim ve bağımsız blok detayları oluşturun.</p><label>Paylaşım şifresi<input id="sharePassword431" type="password" minlength="8" maxlength="128" autocomplete="new-password" placeholder="Boş bırakırsanız şifresiz açılır"></label><label>Bağlantı süresi<select id="shareDays431"><option value="1">1 gün</option><option value="3">3 gün</option><option value="7" selected>7 gün</option><option value="14">14 gün</option><option value="30">30 gün</option></select></label><button type="button" id="shareCreate431">Bağlantı oluştur</button></div><p id="shareStatus431" role="status"></p><input id="shareLink431" readonly hidden aria-label="Müşteri bağlantısı"><h3>Paylaşım bağlantılarım</h3><div id="shareList431"></div>';document.body.append(dialog);$('shareCreate431').onclick=create;dialog.addEventListener('cancel',e=>{if(busy)e.preventDefault();});}$('shareCreation431').hidden=listOnly===true;dialog.querySelector(".share-head431 h2").textContent=listOnly===true?"Müşteri Bağlantıları":"Müşteriyle paylaş";$('shareLink431').hidden=true;dialog.showModal();setStatus('');list();}
 let rasterCache432=new WeakMap(),captureFrame432=null;
 function boundedPng432(canvas){let png=canvas.toDataURL('image/png');while(png.length>3900000&&canvas.width>900){const smaller=document.createElement('canvas');smaller.width=Math.round(canvas.width*.8);smaller.height=Math.round(canvas.height*.8);smaller.getContext('2d').drawImage(canvas,0,0,smaller.width,smaller.height);canvas.width=smaller.width;canvas.height=smaller.height;canvas.getContext('2d').drawImage(smaller,0,0);png=canvas.toDataURL('image/png');smaller.width=smaller.height=1;}canvas.width=canvas.height=1;if(png.length>3900000)throw Error('Görünüm görüntüsü hazırlanamadı.');return png;}
 async function rasterSvg432(source,maxEdge=1800){window.rafexAreaMasks436?.apply?.(source);if(rasterCache432.has(source))return rasterCache432.get(source);const svg=source.cloneNode(true),a=[source,...source.querySelectorAll('*')],b=[svg,...svg.querySelectorAll('*')],props=['fill','fill-opacity','stroke','stroke-width','stroke-dasharray','stroke-opacity','opacity','font-family','font-size','font-weight','text-anchor','dominant-baseline','visibility','display','paint-order'];const hidden=maxEdge===6000?[...source.querySelectorAll('.rafex-offscreen-v152')]:[];let fullBounds,paint;
 // Culling uses display:none as well as visibility:hidden. Read all paint and
 // bounds synchronously while revealed, then restore before yielding a frame.
 hidden.forEach(n=>n.classList.remove('rafex-offscreen-v152'));
 try{if(maxEdge===6000)fullBounds=source.getBBox();paint=a.map(n=>{const style=getComputedStyle(n);return props.map(prop=>style.getPropertyValue(prop));});}
 finally{hidden.forEach(n=>n.classList.add('rafex-offscreen-v152'));}
 for(let i=0;i<a.length;i++){for(let p=0;p<props.length;p++)b[i].style.setProperty(props[p],paint[i][p]);if(i&&i%800===0)await new Promise(requestAnimationFrame);}svg.querySelectorAll('script,foreignObject,[data-selected-frame-v429],.m2-layout-selection').forEach(n=>n.remove());if(maxEdge===6000)svg.querySelectorAll('.m2-metre-ruler,[data-pinned-ruler]').forEach(n=>n.remove());svg.querySelectorAll('*').forEach(n=>{for(const attr of [...n.attributes])if(attr.name.startsWith('on'))n.removeAttribute(attr.name);});svg.style.setProperty('background','transparent','important');svg.setAttribute('xmlns','http://www.w3.org/2000/svg');if(maxEdge===6000){svg.querySelectorAll('.rafex-offscreen-v152').forEach(n=>n.classList.remove('rafex-offscreen-v152'));const bounds=fullBounds;if(bounds.width>0&&bounds.height>0){const pad=Math.max(bounds.width,bounds.height)*.025;svg.setAttribute('viewBox',[bounds.x-pad,bounds.y-pad,bounds.width+pad*2,bounds.height+pad*2].join(' '));}}if(maxEdge===6000)window.rafexDimensionPresentationV551?.output(svg);const vb=svg.viewBox.baseVal,rect=source.getBoundingClientRect(),ratio=vb.width>0&&vb.height>0?vb.width/vb.height:rect.width/rect.height;if(!(ratio>0))throw Error('Çizim sınırları okunamadı.');const width=Math.max(1,Math.round(maxEdge*Math.min(1,ratio))),height=Math.max(1,Math.round(width/ratio));svg.setAttribute('width',width);svg.setAttribute('height',height);svg.style.setProperty('width',width+'px','important');svg.style.setProperty('height',height+'px','important');svg.style.setProperty('min-height','0','important');svg.style.setProperty('max-width','none','important');const url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)],{type:'image/svg+xml'}));try{const image=new Image();await new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=()=>reject(Error('Çizim görünümü hazırlanamadı.'));image.src=url;});const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;canvas.getContext('2d').drawImage(image,0,0,width,height);const png=boundedPng432(canvas);rasterCache432.set(source,png);return png;}finally{URL.revokeObjectURL(url);}}
 async function capture(node,scale=1.5){
  if(!window.html2canvas)await new Promise((resolve,reject)=>{const script=document.createElement('script');script.src='/pdf-export/html2canvas.min.js';script.onload=resolve;script.onerror=()=>reject(Error('Görünüm modülü yüklenemedi.'));document.head.append(script);});
  await document.fonts.ready;const width=node.getBoundingClientRect().width,height=node.getBoundingClientRect().height,originalSvgs=[...node.querySelectorAll('svg')],images=[];
  for(const svg of originalSvgs)images.push(await rasterSvg432(svg));
  if(!captureFrame432){captureFrame432=document.createElement('iframe');captureFrame432.setAttribute('aria-hidden','true');captureFrame432.style.cssText='position:fixed;left:-100000px;top:0;border:0;pointer-events:none;';document.body.append(captureFrame432);const doc=captureFrame432.contentDocument;doc.open();doc.write('<!doctype html><html><head></head><body></body></html>');doc.close();const base=doc.createElement('base');base.href=location.href;doc.head.append(base);for(const style of document.querySelectorAll('style,link[rel="stylesheet"]'))doc.head.append(style.cloneNode(true));doc.body.className=document.body.className;doc.body.style.cssText='margin:0;padding:0;display:block;background:white;';}
  captureFrame432.style.width=Math.ceil(width)+'px';captureFrame432.style.height=Math.ceil(height)+'px';const doc=captureFrame432.contentDocument;doc.body.replaceChildren();let parent=doc.body;const chain=[];for(let p=node.parentElement;p&&p!==document.body;p=p.parentElement)chain.unshift(p);for(const original of chain){const copy=original.cloneNode(false);copy.style.cssText+=';display:block!important;position:static!important;width:'+width+'px!important;max-width:none!important;margin:0!important;padding:0!important;overflow:visible!important;transform:none!important;';parent.append(copy);parent=copy;}
  const copy=node.cloneNode(true);copy.style.cssText+=';display:block!important;position:relative!important;left:0!important;top:0!important;width:'+width+'px!important;height:'+height+'px!important;margin:0!important;transform:none!important;';parent.append(copy);const sourceCanvases=[...node.querySelectorAll('canvas')];[...copy.querySelectorAll('canvas')].forEach((canvas,i)=>{canvas.width=sourceCanvases[i].width;canvas.height=sourceCanvases[i].height;canvas.getContext('2d')?.drawImage(sourceCanvases[i],0,0);});
  [...copy.querySelectorAll('svg')].forEach((svg,i)=>{const image=doc.createElement('img'),rect=originalSvgs[i].getBoundingClientRect();image.src=images[i];image.setAttribute('class',svg.getAttribute('class')||'');image.style.cssText=svg.style.cssText+';width:'+rect.width+'px!important;height:'+rect.height+'px!important;object-fit:contain;';svg.replaceWith(image);});
  await Promise.all([...copy.querySelectorAll('img')].map(image=>image.complete?Promise.resolve():new Promise(resolve=>{image.onload=image.onerror=resolve;})));await doc.fonts.ready;
  const canvas=await window.html2canvas(copy,{scale,backgroundColor:'#fff',useCORS:true,logging:false,ignoreElements:el=>el.matches?.('button,input,select,textarea,[data-selected-frame-v429]')});doc.body.replaceChildren();return boundedPng432(canvas);
 }
 async function planImage(){const captureFull=()=>{const source=$('m2LayoutSvg');if(!source)throw Error('Serbest yerleşim çizimi hazır değil.');window.rafexCleanPdfPlan?.clean?.(source,false);return rasterSvg432(source,6000);};return window.rafexViewportV248?.withFull?window.rafexViewportV248.withFull(captureFull):captureFull();}

 async function loadCapture473(){if(!window.rafexCustomerCapture){await new Promise((resolve,reject)=>{const script=document.createElement('script');script.src='/customer-share-capture.js?v=474';script.onload=resolve;script.onerror=()=>reject(Error('3D paylaşım hazırlayıcısı yüklenemedi.'));document.head.append(script);});}if(!window.rafexLayout3D?.capture)throw Error('3D yerleşim çizicisi henüz hazır değil. Sayfayı yenileyip tekrar deneyin.');if(m2LayoutState.racks.some(r=>r.b2b&&!r.b2b.mr)&&typeof window.rafexLoadViewerOnDemandV3==='function')await window.rafexLoadViewerOnDemandV3('b2b');return window.rafexCustomerCapture;}
 async function verifyCapture473(token,password){const root='/api/customer-view/'+token,response=await fetch(root+'/unlock',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({password})}),session=await response.json();if(!response.ok||!session.session)throw Error('Paylaşımın görüntüleme oturumu doğrulanamadı.');const image=await fetch(root+'/images/0',{headers:{Authorization:'Bearer '+session.session},cache:'no-store'});if(!image.ok)throw Error('Paylaşım görüntüsü doğrulanamadı.');const data=await window.rafexCustomerCapture.read(new Uint8Array(await image.arrayBuffer()));if(!data?.layout?.racks?.length)throw Error('3D verisi sunucuda korunmadı; bağlantı yayımlanmadı.');}
 async function create(){if(busy)return;const password=$('sharePassword431').value;if(password.length>0&&password.length<8){setStatus('Şifre en az 8 karakter olmalı.');return;}if(!m2LayoutState.racks.length){setStatus('Önce serbest yerleşime raf ekleyin.');return;}busy=true;$('shareCreate431').disabled=true;dialog.querySelector('.share-head431 button').disabled=true;let token;
 try{rasterCache432=new WeakMap();setStatus('3D yerleşim ve bağımsız blok detayları hazırlanıyor…');const capture473=await loadCapture473(),snapshot473=capture473.create(window.rafexLayout3D.capture(),[],m2LayoutState.racks);await capture473.details(snapshot473,m2SavedRackTypes,m2LayoutState.racks);const title=$('rafexAuthorityProjectName')?.value?.trim()||(typeof rafexReportProjectNameV282==='function'?rafexReportProjectNameV282('tr'):'RAFEX Projesi'),views=[{kind:'plan',label:'Serbest Yerleşim'}];const init=await api('',{method:'POST',body:JSON.stringify({title,projectNumber:String(window.rafexProjectIdentityV133?.displayNumber||''),password,days:Number($('shareDays431').value),imageCount:1,views})});token=init.token;$('sharePassword431').value='';setStatus('Yerleşim ve blok verileri aktarılıyor…');const png=await capture473.pack(await planImage(),snapshot473);await api('/'+token+'/images/0',{method:'PUT',body:JSON.stringify({png})});const result=await api('/'+token+'/publish',{method:'POST',body:'{}'});await verifyCapture473(token,password);$('shareLink431').value=result.url;$('shareLink431').hidden=false;void list();setStatus('Bağlantı hazır. Son erişim: '+new Date(result.expiresAt).toLocaleString('tr-TR'));await copyText(result.url);}catch(e){if(token)try{await api('/'+token,{method:'DELETE'});}catch{}setStatus(e.message);}finally{captureFrame432?.remove();captureFrame432=null;rasterCache432=new WeakMap();busy=false;$('shareCreate431').disabled=false;dialog.querySelector('.share-head431 button').disabled=false;}}
 function install(){const save=$('m2ProjectSaveButton');if(save&&!$('customerShareButton431')){const button=document.createElement('button');button.id='customerShareButton431';button.type='button';button.textContent='Müşteriyle Paylaş';button.onclick=open;save.insertAdjacentElement('afterend',button);}}
 let openedFromPush=false;const originalInstall=install;install=function(){originalInstall();if(!openedFromPush&&new URL(location.href).searchParams.get('customerShares')==='1'&&$('customerShareButton431')){openedFromPush=true;open();}};
 let queued=false;new MutationObserver(()=>{if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;install();});}).observe(document.body,{childList:true,subtree:true});install();window.rafexCustomerShare431={open,openList:()=>open(true)};
}
export function transform(html){if(html.includes('data-customer-share-v431'))return html;const at=html.lastIndexOf('</body>');if(at<0)throw Error('Missing body');return html.slice(0,at)+`<style data-customer-share-v431>#customerShareButton431{background:#173f31;color:white}#customerShareDialog431{width:min(720px,94vw);max-height:85vh;overflow:auto;border:1px solid #bed2c5;border-radius:16px;padding:24px;color:#173f31}#customerShareDialog431::backdrop{background:#102d2477}.share-head431{display:flex;justify-content:space-between;align-items:center}.share-head431 h2{margin:0}#customerShareDialog431 label{display:inline-grid;gap:7px;margin:12px 12px 12px 0}#customerShareDialog431 input,#customerShareDialog431 select{padding:10px;border:1px solid #b5cbbf;border-radius:6px}#shareCreate431{background:#173f31;color:white}#shareLink431{width:100%}.share-item431{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:12px 0;border-bottom:1px solid #dce6df}.share-item431 span{flex:1;min-width:180px}#shareStatus431{white-space:pre-wrap}</style><script>${'let areaMaskSequence436=0;const areaMaskStates436=new WeakMap();'}\n${areaBoundaryMask436.toString()}\n${areaBoundaryRuntime436.toString()}\nareaBoundaryRuntime436();\n${customerShareRuntime431.toString()}\ncustomerShareRuntime431();</script>`+html.slice(at);}
if(process.argv[1]?.replaceAll('\\','/').endsWith('/customer-share-v431.mjs')){const file='dist/server/index.js',s=fs.readFileSync(file,'utf8'),m=s.match(/HTML_BASE64\s*=\s*["']([A-Za-z0-9+/=]+)/);if(!m)throw Error('Missing HTML');fs.writeFileSync(file,s.replace(m[1],Buffer.from(transform(Buffer.from(m[1],'base64').toString())).toString('base64')));}
