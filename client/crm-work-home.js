function element(tag,text,className){
 const node=document.createElement(tag);
 if(text)node.textContent=text;
 if(className)node.className=className;
 return node;
}

function mountCrmWork(notes){
 const layout=element('div',null,'crm-work-home'),panel=element('aside',null,'crm-work-panel');
 const header=element('header'),title=element('h3','CRM İş Takibi'),tools=element('div',null,'crm-work-tools');
 const refresh=element('button','Yenile'),assignee=element('select'),search=element('input'),notice=element('p'),list=element('div',null,'crm-work-list');
 const newTask=element('button','Yeni Görev');newTask.type='button';
 const pagination=element('div',null,'crm-work-tools'),previous=element('button','Önceki'),next=element('button','Sonraki'),position=element('span');
 title.id='crmWorkTitle';panel.setAttribute('aria-labelledby',title.id);
 search.type='search';search.inputMode='numeric';search.maxLength=32;search.placeholder='BIM No ara';search.setAttribute('aria-label','BIM numarası ara');
 assignee.setAttribute('aria-label','Atanan kullanıcı');assignee.hidden=true;
 for(const button of [refresh,previous,next])button.type='button';
 notice.setAttribute('role','status');pagination.hidden=true;
 pagination.append(previous,position,next);tools.append(refresh,search,newTask,assignee);
 header.append(title,tools);panel.append(header,notice,list,pagination);
 notes.before(layout);layout.append(notes,panel);
 let assignable=[],viewerId=null,taskDialog=null,lastView=null,lastViewKey=null;
 let page=1,request=null,jobs=[],workingOrder=[],dragged=null,saving=false,searchTimer;
 const timers=new Map();
 const viewKey=()=>JSON.stringify([assignee.value,search.value.trim(),page]);
 const states={working:'Çalışılıyor',waiting:'Bekliyor',done:'Bitti'};
 function elapsed(ms){
  if(!Number.isFinite(ms))return '—';
  const minutes=Math.max(0,Math.floor(ms/60000));
  return [[Math.floor(minutes/1440),'g'],[Math.floor(minutes/60)%24,'sa'],[minutes%60,'dk']].filter(([n])=>n).map(([n,u])=>n+' '+u).join(' ')||'1 dk’dan az';
 }
 function timing(job){
  const now=Date.now(),assigned=job.assignedAt?Date.parse(job.assignedAt):NaN;
  const initialEnd=job.firstStartedAt||job.finishedAt||now;
  const wait=(initialEnd-assigned)+(job.waitMs||0)+(job.waitSince?now-job.waitSince:0);
  if(job.status==='waiting')return 'Bekleme '+elapsed(wait);
  const work=(job.workMs||0)+(job.activeSince?now-job.activeSince:0);
  return job.status==='working'?'Çalışma '+elapsed(work):'Tamamlanma '+elapsed(job.finishedAt-assigned)+' · Çalışma '+elapsed(work);
 }
 async function save(change){
  if(saving)return;
  saving=true;
  const key=viewKey();
  for(const control of list.querySelectorAll('button,select'))control.disabled=true;
  notice.textContent='Kaydediliyor…';
  try{
   const response=await fetch('/api/crm-work',{method:'PATCH',credentials:'same-origin',headers:{'content-type':'application/json'},body:JSON.stringify(change)});
   const data=await response.json();
   if(!response.ok)throw Error(data.error||'Değişiklik kaydedilemedi.');
   if(panel.isConnected&&lastView&&viewKey()===key&&lastViewKey===key&&Array.isArray(data.workingOrder)){
    const counts={...lastView.counts};
    const updated=lastView.jobs.map(job=>{
     if(!job.editable||!data.job||(job.taskId||job.bim)!==change.id)return job;
     if(job.status!==data.job.status){counts[job.status]=Math.max(0,(counts[job.status]||0)-1);counts[data.job.status]=(counts[data.job.status]||0)+1;}
     return {...job,...data.job};
    });
    const rank=new Map(data.workingOrder.map((id,i)=>[id,i]));
    const ownSlots=updated.map((job,i)=>job.editable&&job.status==='working'?i:-1).filter(i=>i>=0);
    const ordered=ownSlots.map(i=>updated[i]).sort((a,b)=>rank.get(a.taskId||a.bim)-rank.get(b.taskId||b.bim));
    ownSlots.forEach((i,j)=>{updated[i]=ordered[j];});
    lastView={...lastView,jobs:updated,counts,workingOrder:data.workingOrder,workingCount:data.workingOrder.length};
    render({...lastView,bimQuery:search.value.trim()});
    notice.textContent=data.workingOrder.length>=5?'Çalışılıyor sınırı dolu (5 iş).':'Kaydedildi.';
    void load({preserve:true});
   }else if(panel.isConnected)void load({preserve:true});
  }catch(error){
   if(panel.isConnected&&lastView&&viewKey()===lastViewKey)render({...lastView,bimQuery:search.value.trim()});
   if(panel.isConnected)notice.textContent=error.message;
  }finally{saving=false;}
 }
 function move(from,to){
  if(from===to)return;
  const order=workingOrder.slice();
  const a=order.indexOf(from),b=order.indexOf(to);
  if(a<0||b<0)return;
  order.splice(b,0,order.splice(a,1)[0]);void save({order});
 }
 function openNewTask(){
  if(taskDialog?.open)return;
  const box=element('dialog');box.className='crm-new-task';taskDialog=box;
  box.setAttribute('aria-labelledby','crmNewTaskTitle');
  box.innerHTML='<form><h3 id="crmNewTaskTitle">Yeni Görev</h3><label>Görev adı<input name="title" maxlength="240" required></label><label>BIM No (isteğe bağlı)<input name="bim" inputmode="numeric" pattern="[0-9]{1,32}" maxlength="32"></label><label data-recipient hidden>Atanacak kişi<select name="userId"></select></label><p role="status"></p><div><button type="button" data-cancel>Vazgeç</button> <button type="submit">Ata</button></div></form>';
  const form=box.querySelector('form'),user=form.elements.userId,status=form.querySelector('[role=status]'),save=form.querySelector('[type=submit]');
  if(assignable.length){
   form.querySelector('[data-recipient]').hidden=false;
   user.append(...assignable.map(account=>new Option(account.name,account.id)));
   user.value=assignable.some(account=>account.id===viewerId)?viewerId:assignable[0].id;
  }
  form.querySelector('[data-cancel]').onclick=()=>box.close();
  box.addEventListener('close',()=>{box.remove();taskDialog=null;},{once:true});
  form.onsubmit=async event=>{
   event.preventDefault();if(save.disabled)return;
   save.disabled=true;status.textContent='Görev atanıyor…';
   try{
    const body={title:form.elements.title.value.trim(),bim:form.elements.bim.value.trim(),userId:user.value||undefined};
    const response=await fetch('/api/crm-work',{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json'},body:JSON.stringify(body)});
    const result=await response.json();
    if(!response.ok)throw Error(result.error||'Görev atanamadı.');
    const task=result.task;
    clearTimeout(searchTimer);box.close();page=1;search.value='';
    if(body.userId&&[...assignee.options].some(option=>option.value===body.userId))assignee.value=body.userId;
    else if(body.userId&&!assignee.hidden)assignee.value='';
    if(task&&panel.isConnected){
     const job={...task,manual:true,status:'waiting',editable:task.ownerId===viewerId};
     const previous=lastViewKey===viewKey()?lastView:null;
     const matchingJobs=(previous?.jobs||[]).filter(item=>item.taskId!==task.taskId);
     lastView={...previous,jobs:[job,...matchingJobs],counts:{...previous?.counts,waiting:(previous?.counts?.waiting||0)+1},workingCount:lastView?.workingCount,workingOrder:lastView?.workingOrder};
     lastViewKey=viewKey();render(lastView);
     if(!previous)pagination.hidden=true;
    }
    if(panel.isConnected){notice.textContent='Görev atandı.';void load({preserve:!!task});}
   }catch(error){status.textContent=error.message;}
   finally{save.disabled=false;}
  };
  document.body.append(box);box.showModal();
 }
 function render(data){
  const doneOpen=list.querySelector('details')?.open;
  list.replaceChildren();jobs=data.jobs;workingOrder=data.workingOrder||[];timers.clear();
  for(const [status,name] of Object.entries(states)){
   const section=element(status==='done'?'details':'section',null,'crm-work-group crm-work-'+status);
   if(status==='done')section.open=!!doneOpen||Boolean(data.bimQuery&&jobs.some(job=>job.status==='done'));
   section.append(element(status==='done'?'summary':'h4',name+' ('+(data.counts?.[status]||0)+')'));
   for(const job of jobs.filter(item=>item.status===status)){
    const row=element('article',null,job.manual&&status!=='working'?'crm-work-row crm-work-manual':'crm-work-row'),id=job.taskId||job.bim,label=job.bim?'BIM '+job.bim:'Görev '+job.title;
    row.append(element('strong',job.title||'Proje adı ERP’de boş'));
    if(job.editable){
     const select=element('select');select.setAttribute('aria-label',label+' durumunu değiştir');
     for(const [value,label] of Object.entries(states)){
      const option=element('option',label);option.value=value;
      option.disabled=value==='working'&&status!=='working'&&data.workingCount>=5;
      select.append(option);
     }
     select.value=status;
     select.onchange=()=>void save({id,status:select.value});
     row.append(select);
     if(status==='working'){
      const handle=element('button','⠿');handle.type='button';handle.draggable=true;
      handle.setAttribute('aria-label',label+' sırasını değiştir');handle.title='Sürükle veya ok tuşlarını kullan';
      handle.ondragstart=event=>{dragged=id;event.dataTransfer.setData('text/plain',id);event.dataTransfer.effectAllowed='move';};
      handle.ondragend=()=>{dragged=null;};
      handle.onkeydown=event=>{
       const offset=event.key==='ArrowUp'?-1:event.key==='ArrowDown'?1:0;
       if(!offset)return;event.preventDefault();
       const own=jobs.filter(item=>item.editable&&item.status==='working'),index=own.indexOf(job);
       if(own[index+offset])move(id,own[index+offset].taskId||own[index+offset].bim);
      };
      row.ondragover=event=>{if(dragged)event.preventDefault();};
      row.ondrop=event=>{event.preventDefault();if(dragged)move(dragged,id);dragged=null;};
      row.prepend(handle);
     }
    }
    const duration=element('small',timing(job));timers.set(duration,job);
    row.append(element('small',(job.bim?'BIM '+job.bim+' · ':'')+job.owner),duration);
    if(job.assignedAt)row.append(element('small','Kayıt '+date.format(new Date(job.assignedAt))));
    if(job.manual)row.append(element('small','Elle atandı',status==='working'?null:'crm-manual-stamp'));
    section.append(row);
   }
   list.append(section);
  }
 }
 const date=new Intl.DateTimeFormat('tr-TR',{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Istanbul'});

 async function load({preserve=false,fresh=false}={}){
  request?.abort();const controller=new AbortController();request=controller;
  refresh.disabled=true;previous.disabled=true;next.disabled=true;if(!preserve)notice.textContent='ERP atamaları yükleniyor…';
  const query=new URLSearchParams({page:String(page)});
  if(fresh)query.set('refresh','1');
  if(!assignee.hidden&&assignee.value)query.set('user',assignee.value);
  const bim=search.value.trim();if(bim)query.set('bim',bim);
  try{
   const response=await fetch('/api/crm-work?'+query,{credentials:'same-origin',cache:'no-store',signal:controller.signal});
   const data=await response.json();
   if(!response.ok)throw Error(data.error||'CRM işleri yüklenemedi.');
   if(request!==controller||controller.signal.aborted||!panel.isConnected)return;
   assignee.hidden=!data.superUser;assignable=data.assignable||[];viewerId=data.viewerId;
   if(data.superUser){
    const selected=assignee.value;
    const all=element('option','Tüm kullanıcılar');all.value='';
    const options=data.users.map(user=>{const option=element('option',user.name);option.value=user.id;return option;});
    assignee.replaceChildren(all,...options);assignee.value=options.some(o=>o.value===selected)?selected:'';
   }
   page=data.page;lastView=data;lastViewKey=viewKey();render({...data,bimQuery:bim});
   const pages=data.pages||1;
   notice.textContent=data.erpUnavailable?'ERP atamaları alınamadı. Elle atanan işler gösteriliyor.':data.mappingRequired?'Bu hesap için CRM eşleştirmesi yapılmamış.':data.workingCount>=5?'Çalışılıyor sınırı dolu (5 iş).':data.jobs.length?'':bim?'Bu BIM numarasıyla eşleşen iş bulunamadı.':'Atanmış iş bulunamadı.';
   pagination.hidden=pages===1;position.textContent=page+' / '+pages;
   previous.disabled=page<=1;next.disabled=page>=pages;
  }catch(error){
   if(error.name!=='AbortError'&&request===controller){if(!preserve){lastView=null;lastViewKey=null;list.replaceChildren();timers.clear();pagination.hidden=true;}notice.textContent=preserve?'Liste yenilenemedi. Son görüntülenen işler gösteriliyor.':error.message;}
  }finally{if(request===controller)refresh.disabled=false;}
 }
 newTask.onclick=openNewTask;
 refresh.addEventListener('click',()=>{clearTimeout(searchTimer);void load({fresh:true,preserve:!!lastView&&lastViewKey===viewKey()});});
 search.addEventListener('input',()=>{request?.abort();clearTimeout(searchTimer);page=1;searchTimer=setTimeout(load,250);});
 search.addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();clearTimeout(searchTimer);page=1;void load();}});
 assignee.addEventListener('change',()=>{page=1;void load();});
 previous.addEventListener('click',()=>{page--;void load();});
 next.addEventListener('click',()=>{page++;void load();});
 const ticker=setInterval(()=>{
  if(!panel.isConnected){clearInterval(ticker);clearTimeout(searchTimer);request?.abort();return;}
  for(const [node,job] of timers)node.textContent=timing(job);
 },30000);
 void load();
}

const page=document.getElementById('page');
if(page){
 const scan=()=>{const notes=page.querySelector('.todo-card');if(notes&&!notes.closest('.crm-work-home'))mountCrmWork(notes);};
 new MutationObserver(scan).observe(page,{childList:true});scan();
}
