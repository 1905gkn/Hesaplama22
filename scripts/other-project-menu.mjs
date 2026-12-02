import fs from 'node:fs';

function installProjectMenu(){
 const actions=document.querySelector('header.top .top-actions');
 if(!actions||document.getElementById('rafexOtherProjectMenu'))return;
 const menu=document.createElement('details');
 menu.id='rafexOtherProjectMenu';
 menu.innerHTML='<summary>Diğer</summary><div class="rafex-other-project-list"><button type="button" data-action="new">Yeni Proje</button><button type="button" data-action="drafts">Yerel Taslaklar</button><button type="button" data-action="history">Proje Geçmişi</button><button type="button" data-action="shares">Müşteri Bağlantıları</button></div>';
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
 </style>`;
 const at=html.lastIndexOf('</body>');if(at<0)throw Error('Missing body');
 return html.slice(0,at)+style+'<script>('+installProjectMenu.toString()+')();</script>'+html.slice(at);
}

if(/[\\/]other-project-menu\.mjs$/.test(process.argv[1]||'')){
 const p='dist/index.html',source=fs.readFileSync(p,'utf8');
 fs.writeFileSync(p,transform(source));
}
