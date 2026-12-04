import fs from 'node:fs';

function openProjectReports(){
 const old=document.getElementById('rafexProjectReports');
 if(old?.open)return;
 const dialog=document.createElement('dialog');
 dialog.id='rafexProjectReports';
 dialog.setAttribute('aria-labelledby','rafexProjectReportsTitle');
 dialog.innerHTML='<form method="dialog" class="rafex-reports-head"><h2 id="rafexProjectReportsTitle">Raporlar</h2><button aria-label="Kapat">×</button></form><button type="button" data-crm-report>CRM Süre Raporu</button><section data-report-view hidden><h3>CRM Süre Raporu</h3><p>Haftalar pazartesi başlar. İşler kayıt veya atama haftasında sayılır. Kapanış süresi, kayıt veya atama ile Bitti tarihi arasında yalnızca hafta içi 08.30–18.30 (İstanbul saati) dikkate alınarak hesaplanır.</p><div class="rafex-report-filters"><label data-person-filter hidden>Kişi<select data-person></select></label><label>Dönem<select data-weeks><option value="4">Son 4 hafta</option><option value="12" selected>Son 12 hafta</option><option value="26">Son 26 hafta</option><option value="52">Son 52 hafta</option></select></label></div><p role="status" data-report-status></p><div data-report-results></div></section>';
 dialog.insertAdjacentHTML('beforeend','<button type="button" data-offer-report>CRM Teklif Ağırlığı Raporu</button><section data-offer-view hidden><h3>CRM Teklif Ağırlığı Raporu</h3><form data-offer-form class="rafex-report-filters"><label>CRM BIM No<input name="bim" inputmode="numeric" pattern="[0-9]{1,32}" required></label><button type="submit">Teklifleri getir</button></form><p role="status" data-offer-status></p><div class="rafex-report-table" data-offer-results></div></section>');
 const trigger=dialog.querySelector('[data-crm-report]'),view=dialog.querySelector('[data-report-view]');
 const person=dialog.querySelector('[data-person]'),weeks=dialog.querySelector('[data-weeks]'),status=dialog.querySelector('[data-report-status]'),results=dialog.querySelector('[data-report-results]');
 const node=(tag,content)=>{const el=document.createElement(tag);el.textContent=content;return el;};
 const date=new Intl.DateTimeFormat('tr-TR',{dateStyle:'short',timeZone:'UTC'});
 let request;
 function duration(ms){
  if(ms==null)return '—';
  if(ms===0)return '0 dk';
  const minutes=Math.floor(ms/60000);
  if(!minutes)return '1 dk’dan az';
  return [[Math.floor(minutes/60),'sa'],[minutes%60,'dk']].filter(([n])=>n).map(([n,unit])=>n+' '+unit).join(' ');
 }
 function render(groups,signal){
  const weights=new Map(),pending=[];
  let active=0;
  function drainWeights(){
   while(!signal.aborted&&active<4&&pending.length){
    const {bim,resolve,reject}=pending.shift();
    active++;
    fetchOfferReport(bim,signal).then(resolve,reject).finally(()=>{active--;drainWeights();});
   }
  }
  signal.addEventListener('abort',()=>{
   for(const {reject} of pending.splice(0))reject(signal.reason);
  },{once:true});
  async function showProjectWeight(bim,target){
   if(signal.aborted)return;
   if(!weights.has(bim)){
    weights.set(bim,new Promise((resolve,reject)=>pending.push({bim,resolve,reject})));
    drainWeights();
   }
   try{
    const data=await weights.get(bim);
    if(signal.aborted)return;
    if(!data.count){target.textContent='ERP’de teklif yok';return data;}
    target.textContent=data.count+' teklif · Toplam '+weight(data.totalKg)+' · Ortalama '+weight(data.averageKg);
    if(data.missing)target.append(' · '+data.missing+' teklifin ağırlığı eksik');
    const rows=node('ul','');
    for(const offer of data.offers)rows.append(node('li','Teklif BIM '+(offer.bim||'—')+' · '+weight(offer.kg)));
    target.after(rows);
    return data;
   }catch(error){
    if(!signal.aborted)target.textContent=error.message;
   }
  }
  const sections=groups.map(group=>{
   const section=document.createElement('section'),scroll=document.createElement('div'),table=document.createElement('table');
   scroll.className='rafex-report-table';
   table.innerHTML='<thead><tr><th>Hafta</th><th>Alınan</th><th>Kapanan</th><th>Açık</th><th>Ort. çalışma süresi</th><th>Çalışılan / kapanan projeler</th><th>Haftalık teklif ağırlığı</th></tr></thead><tbody></tbody>';
   const body=table.tBodies[0];
   for(const week of group.weeks){
    const row=body.insertRow(),start=new Date(week.week+'T00:00:00Z'),end=new Date(start.getTime()+6*86400000);
    for(const value of [date.format(start)+' – '+date.format(end),week.received,week.closed,week.open,duration(week.averageMs)])row.insertCell().textContent=value;
    const cell=row.insertCell(),weightCell=row.insertCell();
    weightCell.textContent='—';
    if(!week.jobs.length){cell.textContent='—';continue;}
    const projects=week.jobs.filter(job=>['working','done'].includes(job.status)&&!job.manual&&/^\d{1,32}$/.test(job.bim));
    const projectBims=new Set(projects.map(job=>job.bim));
    const summary=node('p',projects.length+' proje · '+projects.filter(job=>job.status==='working').length+' çalışılıyor · '+projects.filter(job=>job.status==='done').length+' kapandı');
    const toggle=node('button','İşleri ve teklifleri göster ('+week.jobs.length+')'),detailRow=body.insertRow(),detail=detailRow.insertCell();
    const id='crm-report-'+group.id+'-'+week.week;
    toggle.type='button';toggle.setAttribute('aria-expanded','false');toggle.setAttribute('aria-controls',id);
    detailRow.id=id;detailRow.hidden=true;detail.colSpan=7;
    cell.append(summary,toggle);
    toggle.onclick=async()=>{
     detailRow.hidden=!detailRow.hidden;
     toggle.setAttribute('aria-expanded',String(!detailRow.hidden));
     toggle.textContent=(detailRow.hidden?'İşleri ve teklifleri göster':'İşleri ve teklifleri gizle')+' ('+week.jobs.length+')';
     if(detailRow.hidden||detail.firstChild)return;
     const projectTable=document.createElement('table'),weighted=[],labels={waiting:'Bekliyor',working:'Çalışılıyor',done:'Bitti'};
     projectTable.className='rafex-report-projects';
     projectTable.innerHTML='<thead><tr><th scope="col">Proje</th><th scope="col">Teklifler ve ağırlık</th></tr></thead><tbody></tbody>';
     for(const job of week.jobs){
      const title=job.title?' · '+job.title:'';
      const elapsed=job.durationMs==null?'':' · '+duration(job.durationMs);
      const projectRow=projectTable.tBodies[0].insertRow();
      projectRow.insertCell().textContent=(job.bim?'BIM '+job.bim:'Görev')+title+' · '+labels[job.status]+elapsed;
      const projectWeights=projectRow.insertCell();
      if(!job.manual&&projectBims.has(job.bim)){
       const target=node('span','Teklif ağırlığı getiriliyor…');
       projectWeights.append(target);weighted.push({bim:job.bim,target});
      }
      else projectWeights.textContent='—';
     }
     detail.append(projectTable);
     if(!weighted.length)return;
     const totals=node('p','Haftanın teklif ağırlıkları getiriliyor…');
     weightCell.replaceChildren(totals);
     const reports=await Promise.all(weighted.map(({bim,target})=>showProjectWeight(bim,target)));
     if(signal.aborted)return;
     const byOffer=new Map(),unnumbered=[];
     for(const report of reports.filter(Boolean)){
      for(const offer of report.offers){
       if(!offer.bim){unnumbered.push(offer);continue;}
       if(!byOffer.has(offer.bim)||byOffer.get(offer.bim).kg==null)byOffer.set(offer.bim,offer);
      }
     }
     const offers=[...byOffer.values(),...unnumbered];
     const count=offers.length,measured=offers.filter(offer=>offer.kg!=null);
     const centiKg=measured.reduce((sum,offer)=>sum+Math.round(offer.kg*100),0);
     const incomplete=reports.filter(report=>!report).length;
     totals.textContent=count+' teklif · Toplam '+weight(measured.length?centiKg/100:null)+' · Ortalama '+weight(measured.length?Math.round(centiKg/measured.length)/100:null);
     if(incomplete)totals.append(' · '+incomplete+' projenin teklifleri alınamadı');
     if(count>measured.length)totals.append(' · '+(count-measured.length)+' teklifin ağırlığı eksik');
    };
   }
   scroll.append(table);section.append(node('h4',group.name),scroll);return section;
  });
  results.replaceChildren(...sections);
 }
 async function load(){
  request?.abort();const current=new AbortController();request=current;
  status.textContent='Rapor hazırlanıyor…';results.replaceChildren();
  const query=new URLSearchParams({report:'duration',weeks:weeks.value});
  if(person.value)query.set('user',person.value);
  try{
   const response=await fetch('/api/crm-work?'+query,{credentials:'same-origin',cache:'no-store',signal:current.signal});
   const data=await response.json();
   if(!response.ok)throw Error(data.error||'Rapor alınamadı.');
   if(request!==current||!dialog.open)return;
   dialog.querySelector('[data-person-filter]').hidden=!data.superUser;
   if(data.superUser){
    const selected=person.value;
    person.replaceChildren(new Option('Tüm kullanıcılar',''),...data.users.map(user=>new Option(user.name,user.id)));
    person.value=data.users.some(user=>user.id===selected)?selected:'';
   }
   render(data.report,current.signal);
   status.textContent=data.erpUnavailable?'ERP atamaları alınamadı. Rapor yalnızca elle atanan işleri içeriyor.':data.mappingRequired?'Bu hesap için CRM eşleştirmesi yapılmamış.':data.report.length?'':'Raporlanacak kullanıcı yok.';
  }catch(error){if(error.name!=='AbortError'&&request===current)status.textContent=error.message;}
 }
 const offerView=dialog.querySelector('[data-offer-view]');
 const offerStatus=dialog.querySelector('[data-offer-status]');
 const offerResults=dialog.querySelector('[data-offer-results]');
 const kg=new Intl.NumberFormat('tr-TR',{maximumFractionDigits:2});
 const ton=new Intl.NumberFormat('tr-TR',{maximumFractionDigits:5});
 const weight=value=>value==null?'—':kg.format(value)+' kg / '+ton.format(value/1000)+' ton';
 dialog.querySelector('[data-offer-report]').onclick=()=>{
  request?.abort();view.hidden=true;offerView.hidden=false;
 };
 async function fetchOfferReport(bim,signal){
  const query=new URLSearchParams({report:'offer-weight',bim});
  const response=await fetch('/api/crm-work?'+query,{credentials:'same-origin',cache:'no-store',signal});
  const data=await response.json();
  if(!response.ok)throw Error(data.error||'Teklifler alınamadı.');
  return data;
 }
 dialog.querySelector('[data-offer-form]').onsubmit=async event=>{
  event.preventDefault();
  request?.abort();const current=new AbortController();request=current;
  offerStatus.textContent='Teklifler getiriliyor…';offerResults.replaceChildren();
  const bim=new FormData(event.currentTarget).get('bim').trim();
  try{
   const data=await fetchOfferReport(bim,current.signal);
   if(request!==current||!dialog.open)return;
   offerStatus.textContent=data.count?data.count+' teklif · Toplam '+weight(data.totalKg)+' · Ortalama '+weight(data.averageKg):'Bu CRM kaydında teklif bulunamadı.';
   if(!data.count)return;
   if(data.missing)offerStatus.textContent+=' · '+data.missing+' teklifin ağırlığı ERP’de yok veya geçersiz.';
   const table=document.createElement('table');
   table.innerHTML='<thead><tr><th>CRM BIM No</th><th>Teklif BIM No</th><th>Ağırlık</th></tr></thead><tbody></tbody>';
   for(const offer of data.offers){
    const row=table.tBodies[0].insertRow();
    for(const value of [data.bim,offer.bim||'—',weight(offer.kg)])row.insertCell().textContent=value;
   }
   offerResults.append(table);
  }catch(error){if(error.name!=='AbortError'&&request===current)offerStatus.textContent=error.message;}
 };
 trigger.onclick=()=>{
  if(offerStatus.textContent==='Teklifler getiriliyor…')offerStatus.textContent='';
  offerView.hidden=true;view.hidden=false;void load();
 };
 person.onchange=weeks.onchange=()=>void load();
 dialog.addEventListener('close',()=>{request?.abort();dialog.remove();},{once:true});
 document.body.append(dialog);dialog.showModal();
}

function installProjectMenu(){
 const actions=document.querySelector('header.top .top-actions');
 if(!actions||document.getElementById('rafexOtherProjectMenu'))return;
 const menu=document.createElement('details');
 menu.id='rafexOtherProjectMenu';
 menu.innerHTML='<summary>Diğer</summary><div class="rafex-other-project-list"><button type="button" data-action="new">Yeni Proje</button><button type="button" data-action="drafts">Yerel Taslaklar</button><button type="button" data-action="history">Proje Geçmişi</button><button type="button" data-action="shares">Müşteri Bağlantıları</button><button type="button" data-action="reports">Raporlar</button></div>';
 const summary=menu.querySelector('summary');
 const newProject=menu.querySelector('[data-action="new"]');
 menu.addEventListener('toggle',()=>{if(menu.open)newProject.hidden=typeof canViewModule==='function'&&!canViewModule('free');});
 document.addEventListener('pointerdown',event=>{if(menu.open&&!menu.contains(event.target))menu.open=false;});
 menu.addEventListener('keydown',event=>{if(event.key==='Escape'&&menu.open){event.preventDefault();menu.open=false;summary.focus();}});
 menu.addEventListener('click',async event=>{
  const action=event.target.closest('button[data-action]')?.dataset.action;
  if(!action)return;
  menu.open=false;
  if(action==='drafts'){await window.rafexDraftsV241?.open();return;}
  if(action==='history'){openHistory();return;}
  if(action==='reports'){openProjectReports();return;}
  if(action==='shares'){window.rafexCustomerShare431?.openList();return;}
  if(typeof canViewModule==='function'&&!canViewModule('free'))return;
  if(window.rafexProjectSavingV133||window.__rafexManualOutputBuild){alert('Devam eden kayıt veya çıktı işlemi bitince yeni proje açabilirsin.');return;}
  if(!confirm('Ortak Çizim boş bir projeyle yeniden başlasın mı? Mevcut çalışmada kaydedilmemiş değişiklikler kapanacak.'))return;
  try{
   if(!document.querySelector('#nav button.active[data-page="free"]'))showPage('free');
   if(!document.getElementById('m2FloorStatus')){
    const b2b=document.querySelector('input[name="rafexUnifiedSystem"][value="b2b"]');
    if(b2b){b2b.checked=true;window.rafexFreeDrawingContinue?.();}
   }
   if(!document.getElementById('m2FloorStatus'))throw Error('Ortak Çizim açılamadı. Önce Ortak Çizim sekmesini açıp tekrar dene.');
   await window.rafexStartNewProjectV133('reset-only');
  }catch(error){alert(error.message);}
 });
 const anchor=actions.querySelector('#installAppButton');
 if(anchor)anchor.after(menu);else actions.prepend(menu);
}

export function transform(html){
 if(html.includes('data-other-project-menu'))return html;
 const replace=(a,b)=>{if(!html.includes(a))a=a.replaceAll('\n','\r\n');if(html.split(a).length!==2)throw Error('Other project menu anchor missing: '+a);html=html.replace(a,b);};
 replace("async function(crmStartV370){const crmV370=", "async function(crmStartV370){const resetOnly=crmStartV370==='reset-only';const crmV370=");
 replace('if(window.rafexProjectCrmV368?.isLocked()&&!crmV370?.confirmed)return;', 'if(!resetOnly&&window.rafexProjectCrmV368?.isLocked()&&!crmV370?.confirmed)return;');
 replace("const projectName=String(nameInput?.value||'').trim();","const projectName=resetOnly?'':String(nameInput?.value||'').trim();");
 replace('    if(!projectName){','    if(!resetOnly&&!projectName){');
 replace('    nameInput.setCustomValidity(\'\');\n    /* new-project-lock-v253 */','    nameInput?.setCustomValidity(\'\');\n    /* new-project-lock-v253 */');
 replace('if(crmV370?existingCreation?.crmNumberV370===crmV370.number:existingCreation?.creationNameV253===projectName){','if(!resetOnly&&(crmV370?existingCreation?.crmNumberV370===crmV370.number:existingCreation?.creationNameV253===projectName)){');
 replace("document.getElementById('m2FloorStatus').textContent=projectName+' açıldı. Alanı oluşturup çizime başlayabilirsin.';","document.getElementById('m2FloorStatus').textContent=resetOnly?'Yeni çalışma açıldı. Alanı oluşturup çizime başlayabilirsin.':projectName+' açıldı. Alanı oluşturup çizime başlayabilirsin.';");
 replace('window.rafexProjectCrmV368?.prepareNew();','if(resetOnly)window.rafexProjectCrmV368?.restore(null);else window.rafexProjectCrmV368?.prepareNew();');
 replace('    return await window.rafexSaveNewProjectV157();\n  };','    if(resetOnly){document.getElementById(\'rafexDraftStatusV241\')?.remove();return true;}\n    return await window.rafexSaveNewProjectV157();\n  };');
 const style=`<style data-other-project-menu>
 .top-actions :is(.history-top,#rafexDraftsButtonV241){display:none!important}
 #rafexOtherProjectMenu{position:relative;flex-shrink:0;color:#173f31}
 #rafexOtherProjectMenu summary{cursor:pointer;list-style:none;border:1px solid #bfd2c6;border-radius:8px;background:#edf4ef;font-weight:700;padding:.62rem .85rem}
 #rafexOtherProjectMenu summary::-webkit-details-marker{display:none}
 #rafexOtherProjectMenu[open] summary{background:#dcebe2}
 .rafex-other-project-list{position:absolute;top:calc(100% + 5px);left:0;z-index:1400;width:max-content;min-width:176px;max-width:calc(100vw - 1rem);display:grid;gap:3px;padding:5px;background:#fff;border:1px solid #bfd2c6;border-radius:9px;box-shadow:0 5px 18px #18392c24}
 .rafex-other-project-list button{text-align:left;background:#fff;color:#173f31;border:0;border-radius:5px;padding:.65rem .7rem}
 .rafex-other-project-list button:hover,.rafex-other-project-list button:focus-visible{background:#e9f2ec}
 #rafexProjectReports{box-sizing:border-box;width:min(1440px,96vw);height:90vh;max-height:94vh;overflow:auto;background:#fff;color:#173f31;border:1px solid #bfd2c6;border-radius:12px;padding:18px}
 #rafexProjectReports::backdrop{background:#142e2480}
 #rafexProjectReports [hidden]{display:none}
 .rafex-reports-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:12px}
 .rafex-reports-head h2{margin:0}
 .rafex-report-filters{display:flex;gap:12px;flex-wrap:wrap}
 .rafex-report-filters label{display:grid;gap:4px}
 .rafex-report-table{overflow-x:auto}
 .rafex-report-table table{width:100%;border-collapse:collapse}
 .rafex-report-table th,.rafex-report-table td{padding:.48rem;text-align:left;vertical-align:top;border-bottom:1px solid #e3ede7}
 .rafex-report-table th{background:#edf5ef}
 .rafex-report-projects td:first-child{width:44%}
 .rafex-report-projects{min-width:480px}
 .rafex-report-table ul{margin:.4rem 0;padding-left:1.2rem}
 </style>`;
 const at=html.lastIndexOf('</body>');if(at<0)throw Error('Missing body');
 return html.slice(0,at)+style+'<script>'+openProjectReports.toString()+';('+installProjectMenu.toString()+')();</script>'+html.slice(at);
}

if(/[\\/]other-project-menu\.mjs$/.test(process.argv[1]||'')){
 const p='dist/index.html',source=fs.readFileSync(p,'utf8');
 fs.writeFileSync(p,transform(source));
}
