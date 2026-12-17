import {aggregateCrmOffers} from './crm-offers.mjs';
const ERP_WORK_URL='https://erp20.rafex.com.tr/api/crmbilgileridetay';
const clean=value=>typeof value==='string'?value.trim().replace(/\s+/g,' ').slice(0,240):'';
const personKey=value=>clean(value).normalize('NFC').toLocaleLowerCase('tr-TR');
const pageSize=25;
let cached=null,inFlight=null;
const rowKeys=new WeakMap();
function assignmentKey(row){let key=rowKeys.get(row);if(key===undefined){key=personKey(row.assignee);rowKeys.set(row,key);}return key;}

function readDate(value){
 const raw=clean(value);
 const tr=/^(\d{1,2})\.(\d{1,2})\.(\d{4}) (\d{2}:\d{2}:\d{2})$/.exec(raw);
 const iso=/^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2}(?::\d{2}(?:\.\d{1,7})?)?)(Z|[+-]\d{2}:\d{2})?$/.exec(raw);
 if(!tr&&!iso)return null;
 const day=tr?tr[3]+'-'+tr[2].padStart(2,'0')+'-'+tr[1].padStart(2,'0'):iso[1];
 const date=new Date(day+'T00:00:00Z');
 if(!Number.isFinite(+date)||date.toISOString().slice(0,10)!==day)return null;
 const time=Date.parse(day+'T'+(tr?tr[4]:iso[2])+(iso?.[3]||'+03:00'));
 return Number.isFinite(time)?new Date(time).toISOString():null;
}

export function readCrmAssignments(rows){
 if(!Array.isArray(rows))throw Error('Invalid ERP response');
 return rows.flatMap(row=>{
  const number=row?.CRMNo??row?.bimno;
  const bim=Number.isSafeInteger(number)?String(number):clean(number);
  if(!bim)return [];
  const assignees=new Map();
  const fields=[
   [row.Atama,row.atama,row.Atama1,row.atama1,row.Atanan1,row.atanan1],
   [row.Atama2,row.atama2,row.Atanan2,row.atanan2],
  ];
  for(const values of fields){
   const name=values.map(clean).find(Boolean);
   if(name)assignees.set(personKey(name),name);
  }
  const title=clean(row.Projeno??row.projeno),assignedAt=readDate(row['KayıtTarihi']??row.kayittarihi_d);
  return [...assignees.values()].map(assignee=>({bim,title,assignee,assignedAt}));
 }).sort((a,b)=>(b.assignedAt||'').localeCompare(a.assignedAt||'')||b.bim.localeCompare(a.bim,'tr',{numeric:true}));
}

async function assignments(force=false){
 if(!force&&cached&&cached.until>Date.now())return cached.rows;
 if(!inFlight)inFlight=(async()=>{
  const upstream=await fetch(ERP_WORK_URL,{headers:{accept:'application/json'},signal:AbortSignal.timeout(10000)});
  if(!upstream.ok)throw Error('ERP request failed');
  const rows=readCrmAssignments(await upstream.json());
  cached={rows,until:Date.now()+180000};
  return rows;
 })().finally(()=>{inFlight=null;});
 return inFlight;
}

const minuteMs=60000,dayMs=1440*minuteMs,weekMs=7*dayMs,turkeyOffset=180*minuteMs;
const workOpen=510*minuteMs,workClose=1110*minuteMs;

export function crmWorkingDurationMs(start,end){
 if(!Number.isFinite(start)||!Number.isFinite(end)||end<=start)return 0;
 const from=start+turkeyOffset,to=end+turkeyOffset;
 let total=0;
 for(let day=Math.floor(from/dayMs)*dayMs;day<to;day+=dayMs){
  const weekday=new Date(day).getUTCDay();
  if(weekday===0||weekday===6)continue;
  total+=Math.max(0,Math.min(to,day+workClose)-Math.max(from,day+workOpen));
 }
 return total;
}
function weekStart(value){
 const day=new Date(value+turkeyOffset);
 day.setUTCHours(0,0,0,0);
 day.setUTCDate(day.getUTCDate()-(day.getUTCDay()+6)%7);
 return day.valueOf();
}

function manualRows(account){return Object.entries(account.workflow?.manual||{}).map(([taskId,row])=>({...row,taskId,manual:true}));}

export function crmWeeklyReport(rows,accounts,weeks,now=Date.now()){
 const current=weekStart(now),earliest=current-(weeks-1)*weekMs;
 const report=[];
 for(const account of accounts){
  const names=new Set(account.assignees),seen=new Set(),buckets=new Map();let undated=0;
  for(let start=current;start>=earliest;start-=weekMs){
   buckets.set(start,{week:new Date(start).toISOString().slice(0,10),received:0,closed:0,open:0,totalMs:0,jobs:[]});
  }
  for(const row of [...rows,...manualRows(account)]){
   const id=row.taskId||row.bim;
   if((!row.manual&&!names.has(assignmentKey(row)))||seen.has(id))continue;
   seen.add(id);
   const assigned=Date.parse(row.assignedAt),bucket=buckets.get(weekStart(assigned));
   if(!Number.isFinite(assigned)){undated++;continue;}
   if(!bucket)continue;
   bucket.received++;
   const job=Object.hasOwn(account.workflow?.jobs||{},id)?account.workflow.jobs[id]:null;
   const closed=job?.status==='done';
   const durationMs=closed&&Number.isFinite(job.finishedAt)&&job.finishedAt>=assigned?crmWorkingDurationMs(assigned,job.finishedAt):null;
   if(closed){bucket.closed++;if(durationMs!==null){bucket.totalMs+=durationMs;bucket.timed=(bucket.timed||0)+1;}}else bucket.open++;
   const status=closed?'done':job?.status==='working'?'working':'waiting';
   bucket.jobs.push({bim:row.bim,title:row.title,status,durationMs,manual:row.manual===true});
  }
  report.push({id:String(account.id),name:account.name,...(undated?{undated}:{}),weeks:[...buckets.values()].map(({totalMs,timed,...bucket})=>({...bucket,averageMs:timed?Math.round(totalMs/timed):null}))});
 }
 return report;
}

export function summarizeCrmOffers(rows){
 if(!Array.isArray(rows))throw Error('Invalid ERP offer response');
 const offers=rows.map(row=>{
  const raw=String(row?.ToplamKG??'').trim();
  const normalized=raw.includes(',')?raw.replace(/\./g,'').replace(',','.'):raw;
  const value=/^\d+(?:\.\d+)?$/.test(normalized)?Math.round(Number(normalized)*100):NaN;
  return {bim:Number.isSafeInteger(row?.TeklifBimno)?String(row.TeklifBimno):clean(row?.TeklifBimno),kg:Number.isSafeInteger(value)?value/100:null};
 });
 return aggregateCrmOffers(offers);
}

async function readErpOffers(bim){
 const response=await fetch(ERP_WORK_URL+'/'+encodeURIComponent(bim)+'/teklifler',{headers:{accept:'application/json'},signal:AbortSignal.timeout(10000)});
 if(!response.ok)throw Error('ERP offer request failed');
 return response.json();
}

export async function crmWork(request,{proxyApi,readAssignments=assignments,readOffers=readErpOffers,relaySecret=process.env.RAFEX_APPROVAL_RELAY_SECRET}){
 const reply=(value,status=200)=>Response.json(value,{status,headers:{'cache-control':'private, no-store'}});
 const create=request.method==='POST',write=request.method==='PATCH';
 if(!create&&!write&&request.method!=='GET')return reply({error:'Yöntem desteklenmiyor.'},405);
 const query=new URL(request.url).searchParams;
 const upstream=(path,options={})=>proxyApi(new Request(new URL(path,request.url),{headers:request.headers,...options}));
 try{
  const relay=(method,change)=>{
   if(!relaySecret)return reply({error:'CRM iş kaydı yapılandırılmamış.'},503);
   const headers=new Headers(request.headers);headers.set('x-rafex-work-relay',relaySecret);
   return upstream('/api/crm-work-state',{method,headers,body:JSON.stringify(change)});
  };
  if(create){
   const data=await request.json().catch(()=>null);
   if(!data)return reply({error:'Geçersiz görev.'},400);
   return relay('POST',data);
  }
  const stateResponse=await upstream('/api/crm-work-state?all=1&profile=1');
  if(!stateResponse.ok){
   if([401,403].includes(stateResponse.status))return stateResponse;
   throw Error('Workflow unavailable');
  }
  const state=await stateResponse.json();
  let user=state.user;
  // Keep the frontend compatible while the separate backend deploy is rolling out.
  if(!user){
   const session=await upstream('/api/me');
   if(!session.ok)return reply({error:'Oturum doğrulanamadı.'},session.status===401?401:503);
   ({user}=await session.json());
  }
  if(!user?.id)return reply({error:'Oturum gerekli.'},401);
  if(user.role==='observer')return reply({error:'Bu hesap CRM İş Takibi’ne erişemez.'},403);
  const superUser=user.role==='super';
  if(!superUser&&(query.has('user')||query.has('accounts')))return reply({error:'Bu listeyi yalnızca süper kullanıcı görebilir.'},403);
  if(superUser&&!write&&query.get('accounts')==='1'){
   const rows=await readAssignments();
   const users=[...new Map(rows.map(row=>[assignmentKey(row),row.assignee]))]
    .map(([id,name])=>({id,name})).sort((a,b)=>a.name.localeCompare(b.name,'tr'));
   return reply({users});
  }
  let accounts;
  if(superUser)accounts=state.accounts.filter(account=>account.assignees.length||manualRows(account).length);
  else{
   let assignees=state.assignees;
   if(!Array.isArray(assignees)){
    const mapping=await upstream('/api/crm-account-mappings');
    if(!mapping.ok)throw Error('Mapping unavailable');
    ({assignees}=await mapping.json());
   }
   const account={id:user.id,name:user.name||user.full_name||user.username,assignees,workflow:state.workflow};
   accounts=assignees.length||manualRows(account).length?[account]:[];
  }
  const users=superUser?accounts.map(({id,name})=>({id:String(id),name})).sort((a,b)=>a.name.localeCompare(b.name,'tr')):[];
  const chosen=query.get('user');
  const own=accounts.find(account=>Number(account.id)===Number(user.id));
  const scope=write?(own?[own]:[]):chosen?accounts.filter(account=>String(account.id)===chosen):accounts;
  if(write&&!own)return reply({error:'Önce hesabınıza bir CRM eşleştirmesi yapılmalı.'},403);
  if(write){
   const change=await request.json().catch(()=>null);
   if(!change)return reply({error:'Geçersiz işlem.'},400);
   const leavingWorking=['waiting','done'].includes(change.status)&&own.workflow?.working?.includes(change.id);
   const manual=Object.hasOwn(own.workflow?.manual||{},change.id);
   if(!manual&&!leavingWorking&&!Array.isArray(change.order)){
    const rows=await readAssignments();
    if(!rows.some(row=>row.bim===change.id&&own.assignees.includes(assignmentKey(row))))return reply({error:'Bu iş hesabınıza eşleştirilmemiş.'},403);
   }
   return relay('PATCH',change);
  }
  if(query.get('report')==='offer-weight'){
   const bim=(query.get('bim')||'').trim();
   if(!/^\d{1,32}$/.test(bim))return reply({error:'Geçerli bir CRM BIM numarası girin.'},400);
   try{
    if(!superUser){
     const rows=await readAssignments();
     if(!rows.some(row=>row.bim===bim&&own?.assignees.includes(assignmentKey(row))))return reply({error:'Bu CRM kaydı hesabınıza eşleştirilmemiş.'},403);
    }
    return reply({bim,...summarizeCrmOffers(await readOffers(bim))});
   }catch{return reply({error:'ERP teklif bilgileri alınamadı.'},502);}
  }
  let rows=[],erpUnavailable=false;
  if(scope.some(account=>account.assignees.length)){
   try{rows=await readAssignments(query.get('refresh')==='1');}catch{erpUnavailable=true;}
  }
  if(query.get('report')==='duration'){
   const requested=Number(query.get('weeks')),weeks=[4,12,26,52].includes(requested)?requested:12;
   return reply({superUser,users,report:crmWeeklyReport(rows,scope,weeks),erpUnavailable,mappingRequired:!superUser&&!accounts.length});
  }
  const byAssignee=new Map();
  for(const account of scope){
   for(const alias of account.assignees){
    if(!byAssignee.has(alias))byAssignee.set(alias,[]);
    byAssignee.get(alias).push(account);
   }
  }
  const bimQuery=(query.get('bim')||'').trim().slice(0,32);
  const groups={working:[],waiting:[],done:[]},seen=new Set();
  const combined=superUser&&!chosen?new Map():null;
  const statusPriority={waiting:0,done:1,working:2};
  for(const row of rows)for(const account of byAssignee.get(assignmentKey(row))||[]){
   if(bimQuery&&!row.bim.includes(bimQuery))continue;
   const key=String(account.id)+'|'+row.bim;
   if(seen.has(key))continue;
   seen.add(key);
   const workflow=account.workflow||{},progress=Object.hasOwn(workflow.jobs||{},row.bim)?workflow.jobs[row.bim]:{};
   const status=progress.status||'waiting';
   const job={...row,...progress,status,owner:account.name,ownerId:String(account.id),editable:Number(account.id)===Number(user.id),rank:(workflow.working||[]).indexOf(row.bim)};
   if(!combined){groups[status].push(job);continue;}
   const previous=combined.get(row.bim);
   if(!previous||statusPriority[status]>statusPriority[previous.status]||(status===previous.status&&!previous.editable&&job.editable))combined.set(row.bim,job);
  }
  for(const account of scope)for(const row of manualRows(account)){
   if(bimQuery&&!row.bim.includes(bimQuery))continue;
   const workflow=account.workflow,progress=workflow.jobs?.[row.taskId]||{},status=progress.status||'waiting';
   groups[status].push({...row,...progress,status,owner:account.name,ownerId:String(account.id),editable:Number(account.id)===Number(user.id),rank:(workflow.working||[]).indexOf(row.taskId)});
  }
  const visibleWorking=new Set(groups.working.map(job=>job.ownerId+'|'+(job.taskId||job.bim)));
  for(const account of scope)for(const [rank,bim] of (account.workflow?.working||[]).entries()){
   if(Object.hasOwn(account.workflow?.manual||{},bim)||(bimQuery&&!bim.includes(bimQuery))||combined?.has(bim)||visibleWorking.has(String(account.id)+'|'+bim))continue;
   const job={...account.workflow.jobs[bim],bim,title:'ERP ataması artık görünmüyor',status:'working',owner:account.name,ownerId:String(account.id),editable:Number(account.id)===Number(user.id),rank};
   if(combined)combined.set(bim,job);else groups.working.push(job);
  }
  if(combined)for(const job of combined.values())groups[job.status].push(job);
  groups.working.sort((a,b)=>a.owner.localeCompare(b.owner,'tr')||a.rank-b.rank);
  groups.waiting.sort((a,b)=>(b.assignedAt||'').localeCompare(a.assignedAt||''));
  groups.done.sort((a,b)=>(b.finishedAt||0)-(a.finishedAt||0));
  const total=groups.waiting.length+groups.done.length, pages=Math.max(1,Math.ceil(Math.max(groups.waiting.length,groups.done.length)/pageSize));
  const page=Math.min(Math.max(1,Math.floor(Number(query.get('page'))||1)),pages);
  const slice=group=>group.slice((page-1)*pageSize,page*pageSize);
  return reply({superUser,users,assignable:superUser?state.accounts.map(({id,name})=>({id:String(id),name})).sort((a,b)=>a.name.localeCompare(b.name,'tr')):[],viewerId:String(user.id),workingOrder:own?.workflow?.working||[],workingCount:own?.workflow?.working?.length||0,jobs:[...groups.working,...slice(groups.waiting),...slice(groups.done)],counts:{working:groups.working.length,waiting:groups.waiting.length,done:groups.done.length},total,page,pages,pageSize,erpUnavailable,mappingRequired:!superUser&&!accounts.length});
 }catch{return reply({error:'CRM iş listesi alınamadı. Yenile ile tekrar deneyin.'},502);}
}
