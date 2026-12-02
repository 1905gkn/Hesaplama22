function element(tag,text,className){
 const node=document.createElement(tag);
 if(text)node.textContent=text;
 if(className)node.className=className;
 return node;
}

function mountCrmWork(notes){
 const layout=element('div',null,'crm-work-home'),panel=element('aside',null,'crm-work-panel');
 const header=element('header'),title=element('h3','CRM İş Takibi'),tools=element('div',null,'crm-work-tools');
 const refresh=element('button','Yenile'),assignee=element('select'),notice=element('p'),list=element('div',null,'crm-work-list');
 const pagination=element('div',null,'crm-work-tools'),previous=element('button','Önceki'),next=element('button','Sonraki'),position=element('span');
 title.id='crmWorkTitle';panel.setAttribute('aria-labelledby',title.id);
 assignee.setAttribute('aria-label','Atanan kullanıcı');assignee.hidden=true;
 for(const button of [refresh,previous,next])button.type='button';
 notice.setAttribute('role','status');pagination.hidden=true;
 pagination.append(previous,position,next);tools.append(refresh,assignee);
 header.append(title,tools);panel.append(header,element('small','ERP atamaları · İş durumu ERP’den gelmiyor.'),notice,list,pagination);
 notes.before(layout);layout.append(notes,panel);
 let page=1,request=null;
 const date=new Intl.DateTimeFormat('tr-TR',{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Istanbul'});

 async function load(){
  request?.abort();const controller=new AbortController();request=controller;
  refresh.disabled=true;previous.disabled=true;next.disabled=true;notice.textContent='ERP atamaları yükleniyor…';
  const query=new URLSearchParams({page:String(page)});
  if(!assignee.hidden&&assignee.value)query.set('assignee',assignee.value);
  try{
   const response=await fetch('/api/crm-work?'+query,{credentials:'same-origin',cache:'no-store',signal:controller.signal});
   const data=await response.json();
   if(!response.ok)throw Error(data.error||'CRM işleri yüklenemedi.');
   if(request!==controller||!panel.isConnected)return;
   assignee.hidden=!data.superUser;
   if(data.superUser){
    const selected=assignee.value;
    const all=element('option','Tüm kullanıcılar');all.value='';
    const options=data.users.map(user=>{const option=element('option',user.name);option.value=user.id;return option;});
    assignee.replaceChildren(all,...options);assignee.value=options.some(o=>o.value===selected)?selected:'';
   }
   page=data.page;list.replaceChildren();
   for(const job of data.jobs){
    const row=element('article',null,'crm-work-row');
    row.append(element('strong',job.title||'Proje adı ERP’de boş'),element('small','BIM '+job.bim),element('small',job.assignee));
    if(job.assignedAt)row.append(element('small','Kayıt '+date.format(new Date(job.assignedAt))));
    list.append(row);
   }
   const pages=Math.max(1,Math.ceil(data.total/data.pageSize));
   notice.textContent=data.mappingRequired?'Bu hesap için CRM eşleştirmesi yapılmamış.':data.total?data.total.toLocaleString('tr-TR')+' ERP ataması':'Atanmış iş bulunamadı.';
   pagination.hidden=pages===1;position.textContent=page+' / '+pages;
   previous.disabled=page<=1;next.disabled=page>=pages;
  }catch(error){
   if(error.name!=='AbortError'&&request===controller){list.replaceChildren();pagination.hidden=true;notice.textContent=error.message;}
  }finally{if(request===controller)refresh.disabled=false;}
 }
 refresh.addEventListener('click',()=>void load());
 assignee.addEventListener('change',()=>{page=1;void load();});
 previous.addEventListener('click',()=>{page--;void load();});
 next.addEventListener('click',()=>{page++;void load();});
 void load();
}

const page=document.getElementById('page');
if(page){
 const scan=()=>{const notes=page.querySelector('.todo-card');if(notes&&!notes.closest('.crm-work-home'))mountCrmWork(notes);};
 new MutationObserver(scan).observe(page,{childList:true});scan();
}
