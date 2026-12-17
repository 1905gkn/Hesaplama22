import {deepLevelModel598} from './deep-levels-v598.mjs';
// Millimetres. A single source for stepped shuttle geometry, capacity and BOM.
export function mekikStepped(r) {
 const c=r?.mekikCustomizationV514;if(!c)return null;
 const systemType=String(r.systemType||'fifo').trim().replace(/[İı]/g,'i').toLowerCase();
 if(r.systemType!==systemType)r={...r,systemType};
 const n=(v,f)=>v!==null&&v!==''&&Number.isFinite(Number(v))?Number(v):f;
 const lastFoot=(r.plan?.feet?.length||0)-1;
 const terminalTie=r.rafexSystem!=='drive'&&systemType==='fifo'&&r.hasExtra&&n(r.plan?.braces?.[lastFoot],0)===1200;
 const levels=Math.max(1,Math.min(30,Math.round(n(r.levels,1)))),depth=Math.max(1,Math.round(n(r.depth,1))),pd=n(r.palD,800),ph=n(r.palletHeight,1200),first=n(r.firstRailHeight,430),gap=n(r.levelH,ph+380),length=n(r.railLength||r.depthMm,depth*(pd+50)-50),bays=Math.max(1,n(r.bays,1));
 if(c.lanes?.some(v=>v&&Object.keys(v).length)){
  const pitch=(n(r.totalWidth||r.widthMm,0)-n(r.footType,100))/bays,base={...c};delete base.lanes;
  const lanes=Array.from({length:bays},(_,index)=>({index,model:mekikStepped({...r,bays:1,totalWidth:pitch+n(r.footType,100),widthMm:pitch+n(r.footType,100),joinGroup:null,sharedFootWith:null,depthSharedSupport:null,mekikCustomizationV514:{...base,...c.lanes[index],lanes:undefined}})}));
  const adjacent=row=>lanes.filter(l=>l.index===row-1||l.index===row).map(l=>l.model),firstModel=lanes[0].model;
  const frameRows=Array.from({length:bays+1},(_,row)=>firstModel.frames.map((frame,index)=>{const values=adjacent(row).map(m=>m.frames[index]);return {...frame,height:Math.max(...values.map(f=>f.height)),levels:Math.max(...values.map(f=>f.levels)),minimum:Math.max(...values.map(f=>f.minimum))};}));
  const shared=(typeof window!=='undefined'&&window.rafexDepthSharedV524?.(r))||r.depthSharedSupport||{feet:[],braces:[],extra:false};
  const sharedRow=row=>shared.side===(row===0?'left':row===bays?'right':null),rows=[],groups=new Map(),fmt=v=>new Intl.NumberFormat('tr-TR',{maximumFractionDigits:2}).format(v);
  const add=(name,qty,spec='',unit=name==='Ayak takımı'?'takım':'adet')=>{if(!(qty>0))return;const key=JSON.stringify([name,spec,unit]);const old=groups.get(key);if(old)old.qty+=qty;else{const row={name,qty,spec,unit};groups.set(key,row);rows.push(row);}};
  for(const lane of lanes)for(const row of lane.model.rows)if(!['Ayak takımı','Ayak Profili','Düz arabağ'].includes(row.name))add(row.name,row.qty,row.spec,row.unit);
  for(let row=0;row<=bays;row++){
   for(const f of frameRows[row])if(!(sharedRow(row)&&shared.feet.includes(f.index)))add('Ayak takımı',1,(r.footProfile?r.footProfile+' · ':'')+'Yükseklik '+fmt(f.height)+' mm · Derinlik '+fmt(f.depth)+' mm');
   const ties=new Set();for(const model of adjacent(row))for(const floor of model.floors)for(const run of floor.runs){
    for(let j=run.firstFrame;j<run.lastFrame;j++)ties.add(j+':'+floor.index);
    if(terminalTie&&run.lastFrame===lastFoot)ties.add(lastFoot+':'+floor.index);
   }
   for(const key of ties){const j=Number(key.split(':')[0]);if(!(sharedRow(row)&&shared.braces.includes(j)))add('Düz arabağ',1,fmt(n(r.plan.braces[j],0))+' mm');}
   if(r.hasExtra&&!(sharedRow(row)&&shared.extra))add('Ayak Profili',1,(r.footProfile?r.footProfile+' · ':'')+'L '+fmt(Math.max(...adjacent(row).map(m=>m.height)))+' mm');
  }
  const frames=firstModel.frames.map((f,i)=>({...f,height:Math.max(...frameRows.map(row=>row[i].height)),levels:Math.max(...frameRows.map(row=>row[i].levels)),minimum:Math.max(...frameRows.map(row=>row[i].minimum))}));
  return {...firstModel,version:547,lanes,frameRows,laneOverrides:JSON.parse(JSON.stringify(c.lanes)),frames,height:Math.max(...lanes.map(l=>l.model.height)),automatic:Math.max(...lanes.map(l=>l.model.automatic)),minimum:Math.max(...lanes.map(l=>l.model.minimum)),capacity:lanes.reduce((sum,l)=>sum+l.model.capacity,0),rows,errors:lanes.flatMap(l=>l.model.errors.map(e=>(l.index+1)+'. kanal: '+e))};
 }
 let positions=(r.palletPositions||[]).slice(0,depth).map(Number);if(positions.length!==depth){positions=[];let at=0;for(let i=0;i<depth;i++){positions.push(at);at+=pd+(i===0||r.systemType==='fifo'&&i===depth-2?n(r.firstPalletGap,200):n(r.palletGap,50));}}
 const frames=[];let cursor=0;for(let i=0;i<(r.plan?.feet||[]).length;i++){const d=n(r.plan.feet[i],0);frames.push({index:i,start:cursor,end:cursor+d,depth:d,limit:Math.max(1,Math.min(levels,Math.round(n(c.frameLevels?.[i],levels))))});cursor+=d+n(r.plan.braces?.[i],0);}
 if(!frames.length)throw Error('Mekik ayak yerleşimi eksik.');
 const manual598=deepLevelModel598(r,c.levelSpecs),floors=[];let previous=depth;
 const drive=r.rafexSystem==='drive'||r.systemType==='drive',halfFoot=n(r.footType,100)/2;
 const profilePosition=at=>Math.round(Math.max(halfFoot,Math.min(length-halfFoot,at))*1000);
 const entry=profilePosition(frames[0].start),exit=profilePosition(r.hasExtra?length:frames.at(-1).end);
 for(let i=0;i<levels;i++){
  const usedStations=new Set();
  const count=Math.max(1,Math.min(previous,Math.round(n(c.depths?.[i],depth))));previous=count;
  const requested=positions.slice(depth-count),start=requested[0],end=length;
  // Extend to the nearest support in front of the first retained pallet.
  const support=[...frames].reverse().find(f=>f.start<=start)||frames[0],active=frames.filter(f=>f.index>=support.index&&f.limit>=i+1),runs=[];
  for(const f of active){const last=runs.at(-1);if(last&&f.index===last.lastFrame+1){last.end=f.end;last.lastFrame=f.index;}else runs.push({start:f.start,end:f.end,firstFrame:f.index,lastFrame:f.index});}
  for(const run of runs){run.start=Math.max(0,run.start);run.end=Math.min(end,run.end);}
  // A full-depth legacy run may end just beyond the final frame.
  for(const run of runs)if(run.lastFrame===frames.length-1)run.end=end;
  const usable=requested.filter(p=>runs.some(run=>p>=run.start-1&&p+pd<=run.end+1));
  // A partial terminal frame needs only the face reached by this level.
  // Keep the pallet interval; never round a rail out to both frame posts.
  for(let j=runs.length-1;j>=0;j--){const run=runs[j],loads=usable.filter(p=>p>=run.start-1&&p+pd<=run.end+1);if(!loads.length){runs.splice(j,1);continue;}
   const candidates=frames.slice(run.firstFrame,run.lastFrame+1).flatMap(f=>[{at:f.start,frame:f.index},{at:f.end,frame:f.index}]);
   run.start=loads[0];run.end=loads.at(-1)+pd;
   if(drive&&positions[0]>0){
    if(loads[0]===positions[0]&&run.firstFrame===0)run.start=0;
    if(systemType==='fifo'&&loads.at(-1)===positions.at(-1)&&run.lastFrame===frames.length-1)run.end=length;
   }
   let supports=candidates.filter(p=>p.at>=run.start-1&&p.at<=run.end+1);
   if(!supports.length){const closest=[...candidates].sort((a,b)=>Math.max(run.start-a.at,0,a.at-run.end)-Math.max(run.start-b.at,0,b.at-run.end))[0];run.start=Math.min(run.start,closest.at);run.end=Math.max(run.end,closest.at);supports=[closest];}
   // Only shortened boundaries receive terminal supports and a 100 mm rail tail.
   // Standard full-depth levels retain their original entry/exit connections.
   const cutStart=loads[0]>positions[0]+1,cutEnd=loads.at(-1)+pd<positions.at(-1)+pd-1;
   // A terminal profile belongs to the full-depth exit. Keep its rail and
   // traverse even when the last pallet ends before that profile.
   if(r.hasExtra&&run.lastFrame===frames.length-1&&!cutEnd)run.end=Math.max(run.end,length);
   const terminalSupports=[];
   if(cutStart){const terminal=candidates.filter(p=>p.at<=loads[0]+1).at(-1);if(terminal){run.start=terminal.at-100;terminalSupports.push(terminal);}}
   if(cutEnd){const terminal=candidates.find(p=>p.at>=loads.at(-1)+pd-1);if(terminal){run.end=terminal.at+100;terminalSupports.push(terminal);}}
   if(terminalSupports.length){supports=candidates.filter(p=>p.at>=run.start-1&&p.at<=run.end+1);run.terminalSupports=[...new Set(terminalSupports.map(p=>p.at))];}
   run.firstFrame=Math.min(...supports.map(p=>p.frame));run.lastFrame=Math.max(...supports.map(p=>p.frame));run.supports=[...new Set(supports.map(p=>p.at))];
   // Preserve native FIFO/FILO outer-entry exclusions, but retain a required
   // inner terminal support instead of dropping it merely for being first.
   run.stations=run.supports.filter(p=>run.terminalSupports?.includes(p)||(!(r.systemType==='fifo'&&p===frames[0].start)&&p!==frames.at(-1).end));
   if(r.hasExtra&&run.lastFrame===frames.length-1){const extra=length-n(r.footType,100)/2;if(!run.stations.some(at=>Math.abs(at-extra)<.1))run.stations.push(extra);}
   if(!run.stations.length)run.stations=[run.supports[0]];
   if(!drive){
    const profiles=[...run.supports];
    if(r.hasExtra&&run.lastFrame===frames.length-1&&!cutEnd)profiles.push(length-halfFoot);
    run.stations=profiles.filter(at=>{
     const position=profilePosition(at);
     if(position===entry||r.systemType!=='filo'&&position===exit||usedStations.has(position))return false;
     usedStations.add(position);return true;
    });
   }
  }
  floors.push({index:i,y:first+i*gap,count,positions:usable,runs,...manual598?.floors[i]});
 }
 const top=manual598?.floors.at(-1).y??first+(levels-1)*gap,automatic=manual598?.automatic??Math.ceil((top+ph/2)/50)*50,manual=Math.ceil(n(c.uprightHeight,0)/50)*50,height=c.heightMode==='manual'?manual:automatic,errors=[...(manual598?.errors||[])];
 if(height<top)errors.push('Ayak boyu son paletin oturduğu kottan ('+top+' mm) kısa olamaz.');
 for(const floor of floors)if(!floor.positions.length)errors.push('K'+(floor.index+1)+' katında kullanılabilir palet yeri kalmadı. Ayak katlarını veya derinliği kontrol edin.');
 for(const f of frames){const supported=floors.filter(l=>l.runs.some(run=>f.index>=run.firstFrame&&f.index<=run.lastFrame));f.levels=supported.length;f.minimum=supported.at(-1)?.y||first;const auto=supported.length===levels?height:supported.length?Math.min(height,Math.ceil((f.minimum+(supported.at(-1)?.palletHeight??ph)/2)/50)*50):Math.min(height,first);f.height=Math.ceil((n(c.frameHeights?.[f.index],0)||auto)/50)*50;if(f.height<f.minimum)errors.push((f.index+1)+'. ayak boyu bağlı olduğu son ray kotundan kısa olamaz.');}
 const shared=(typeof window!=='undefined'&&window.rafexDepthSharedV524?.(r))||r.depthSharedSupport||{feet:[],braces:[],extra:false};
 const rows=[];const add=(name,qty,spec='')=>{if(qty>0)rows.push({name,qty,spec,unit:name==='Ayak takımı'?'takım':'adet'});};
 const fmt=v=>new Intl.NumberFormat('tr-TR',{maximumFractionDigits:2}).format(v),groups=new Map();for(const f of frames){const key=f.depth+'|'+f.height;groups.set(key,(groups.get(key)||0)+bays+1-Number(shared.feet.includes(f.index)));}for(const [key,qty]of groups){const [d,h]=key.split('|').map(Number);add('Ayak takımı',qty,(r.footProfile?r.footProfile+' · ':'')+'Yükseklik '+fmt(h)+' mm · Derinlik '+fmt(d)+' mm');}
 const traverse=typeof r.traverseRecommendation==='string'?r.traverseRecommendation:r.traverseRecommendation?.label||r.traverseType||'',pitch=(n(r.totalWidth||r.widthMm,0)-n(r.footType,100))/bays;
 for(const floor of floors)for(const run of floor.runs){add('Travers',run.stations.length*bays,(floor.traverseType?.replace('|',' ')||traverse)+' · '+fmt(pitch)+' mm');add('Ray',bays*2,fmt(n(String(r.railThickness??'').replace(',','.'),2.5))+' mm kalınlık · H '+fmt(n(r.railHeight,150))+' mm · L '+fmt(run.end-run.start)+' mm · '+floor.positions.filter(p=>p>=run.start&&p+pd<=run.end+1).length+' derinlik');for(let j=run.firstFrame;j<run.lastFrame;j++)add('Düz arabağ',(bays+1-Number(shared.braces.includes(j))),fmt(n(r.plan.braces[j],0))+' mm');}
 if(terminalTie)for(const floor of floors)if(floor.runs.some(run=>run.lastFrame===lastFoot))add('Düz arabağ',bays+1-Number(shared.braces.includes(lastFoot)),'1.200 mm');
 const railQty=floors.reduce((a,l)=>a+l.runs.length*bays*2,0),fifo=r.systemType==='fifo';
 const entryCount=floors.reduce((count,floor)=>{
  const reaches=at=>floor.runs.some(run=>run.supports.some(support=>Math.abs(profilePosition(support)-at)<1000));
  const front=reaches(entry);
  const rear=fifo&&exit>entry&&(reaches(exit)||r.hasExtra&&floor.runs.some(run=>run.end*1000>=exit));
  return count+Number(front)+Number(rear);
 },0);
 const entryConsoleQty=entryCount*bays*2;
 add('Palet yastığı',railQty*(fifo?2:1));add('Forklift stoperi',fifo?railQty*2:bays+1);
 if(!drive){
  add('Giriş konsolu',entryConsoleQty);
  if(!fifo)add('Arka stoper',entryConsoleQty);
 }
 add('Yatay çapraz seti',bays*Math.floor(levels/2));if(r.hasExtra)add('Ayak Profili',bays+1-Number(shared.extra),(r.footProfile?r.footProfile+' · ':'')+'L '+fmt(height)+' mm');
 return {version:517,anchor:'rear',levels,depth,positions,floors,frames,height:Math.max(height,...frames.map(f=>f.height)),minimum:top,automatic,capacity:bays*floors.reduce((s,l)=>s+l.positions.length,0),rows,errors};
}

// Customer links contain an immutable 3D snapshot. Upgrade old derived geometry
// once during preparation without changing the source project or saved slots.
export function upgradeMekikStepped(r){
 const s=r?.mekikStepped;if(r?.system!=='mekik2'||!s)return r;
 // Some v517 shared snapshots trimmed the rail before their terminal profile.
 // Repair that derived snapshot once; retain immutable source and idempotence.
 const terminal=r.depth*1000-r.foot*500;
 if(s.version>=517&&(!r.hasExtra||s.floors?.every(f=>f.runs.every(run=>run.lastFrame!==s.frames.length-1||run.end>=terminal))))return r;
 const frames=s.frames,floors=s.floors;if(!frames?.length||!floors?.length)return r;
 const raw={levels:s.levels,depth:s.depth,bays:r.bays,palD:r.palletDepth*1000,palW:r.palletWidth*1000,palletHeight:r.palletHeight*1000,railLength:r.depth*1000,totalWidth:r.width*1000,footType:r.foot*1000,firstRailHeight:floors[0].y,levelH:floors.length>1?floors[1].y-floors[0].y:1580,systemType:r.systemType||'fifo',hasExtra:r.hasExtra,palletPositions:s.positions,plan:{feet:frames.map(f=>f.depth),braces:frames.slice(0,-1).map((f,i)=>frames[i+1].start-f.end)},mekikCustomizationV514:{depths:floors.map(f=>f.count),heightMode:'manual',uprightHeight:s.height,frameLevels:frames.map(f=>f.limit),frameHeights:frames.map(f=>f.height)}};
 return {...r,mekikStepped:mekikStepped(raw)};
}

