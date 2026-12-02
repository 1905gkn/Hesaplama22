const ERP_WORK_URL='https://erp20.rafex.com.tr/api/crmbilgileridetay';
const clean=value=>typeof value==='string'?value.trim().replace(/\s+/g,' ').slice(0,240):'';
const personKey=value=>clean(value).normalize('NFC').toLocaleLowerCase('tr-TR');
const pageSize=25;
let cached=null,inFlight=null;

function readDate(value){
 const m=/^(\d{1,2})\.(\d{2})\.(\d{4}) (\d{2}):(\d{2}):(\d{2})$/.exec(clean(value));
 if(!m)return null;
 const [,day,month,year,hour,minute,second]=m;
 const time=Date.parse(year+'-'+month+'-'+day.padStart(2,'0')+'T'+hour+':'+minute+':'+second+'+03:00');
 return Number.isFinite(time)?new Date(time).toISOString():null;
}

export function readCrmAssignments(rows){
 if(!Array.isArray(rows))throw Error('Invalid ERP response');
 return rows.flatMap(row=>{
  const bim=Number.isSafeInteger(row?.bimno)?String(row.bimno):clean(row?.bimno),assignee=clean(row?.atama2);
  if(!bim||!assignee)return [];
  return [{bim,title:clean(row.projeno),assignee,assignedAt:readDate(row.kayittarihi_d)}];
 }).sort((a,b)=>(b.assignedAt||'').localeCompare(a.assignedAt||'')||b.bim.localeCompare(a.bim,'tr',{numeric:true}));
}

async function assignments(){
 if(cached&&cached.until>Date.now())return cached.rows;
 if(!inFlight)inFlight=(async()=>{
  const upstream=await fetch(ERP_WORK_URL,{headers:{accept:'application/json'},signal:AbortSignal.timeout(10000)});
  if(!upstream.ok)throw Error('ERP request failed');
  const rows=readCrmAssignments(await upstream.json());
  cached={rows,until:Date.now()+60000};
  return rows;
 })().finally(()=>{inFlight=null;});
 return inFlight;
}

export async function crmWork(request,{proxyApi,readAssignments=assignments}){
 const reply=(value,status=200)=>Response.json(value,{status,headers:{'cache-control':'private, no-store'}});
 if(request.method!=='GET')return reply({error:'Yalnız GET desteklenir.'},405);
 let user;
 try{
  const session=await proxyApi(new Request(new URL('/api/me',request.url),{headers:request.headers}));
  if(!session.ok)return reply({error:'Oturum doğrulanamadı.'},session.status===401?401:503);
  ({user}=await session.json());
 }catch{return reply({error:'Oturum doğrulanamadı.'},503);}
 if(!user?.id)return reply({error:'Oturum gerekli.'},401);
 const superUser=user.role==='super';
 const query=new URL(request.url).searchParams;
 if(!superUser&&(query.has('assignee')||query.has('accounts')))return reply({error:'Bu listeyi yalnızca süper kullanıcı görebilir.'},403);
 if(user.role==='observer')return reply({error:'Bu hesap CRM İş Takibi’ne erişemez.'},403);
 let mine=new Set();
 if(!superUser){
  try{
   const result=await proxyApi(new Request(new URL('/api/crm-account-mappings',request.url),{headers:request.headers}));
   if(!result.ok)throw Error('Mapping unavailable');
   const {assignees}=await result.json();
   if(!Array.isArray(assignees))throw Error('Invalid mapping');
   mine=new Set(assignees);
  }catch{return reply({error:'CRM eşleştirmesi alınamadı. Yenile ile tekrar deneyin.'},503);}
  if(!mine.size)return reply({superUser:false,users:[],jobs:[],total:0,page:1,pageSize,mappingRequired:true});
 }
 try{
  const rows=await readAssignments();
  const users=superUser?[...new Map(rows.map(row=>[personKey(row.assignee),row.assignee])).entries()]
   .map(([id,name])=>({id,name})).sort((a,b)=>a.name.localeCompare(b.name,'tr')):[];
  if(superUser&&query.get('accounts')==='1')return reply({users});
  const assignee=query.get('assignee');
  const filtered=rows.filter(row=>superUser?(!assignee||personKey(row.assignee)===assignee):mine.has(personKey(row.assignee)));
  const page=Math.min(Math.max(1,Math.floor(Number(query.get('page'))||1)),Math.max(1,Math.ceil(filtered.length/pageSize)));
  return reply({superUser,users,jobs:filtered.slice((page-1)*pageSize,page*pageSize),total:filtered.length,page,pageSize});
 }catch{return reply({error:'ERP atamaları alınamadı. Yenile ile tekrar deneyin.'},502);}
}
