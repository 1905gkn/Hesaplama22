import {deepLevelModel598,driveGroundClearance} from './deep-levels-v598.mjs';
import {mekikStepped} from './mekik-stepped.mjs';
import {driveTerminalTieLength} from './deep-straight-tie.mjs';
import {driveRearBracePlan} from './drive-rear-brace-plan.mjs';

// Shared rear-anchored placement, with Drive-In height and product rules.
// Millimetres throughout. No shuttle FIFO accessory multipliers enter here.
export function driveStepped(r){
 const saved=r?.driveCustomizationV521;
 if(!saved&&(!r?.plan?.feet?.length||(r.rafexSystem!=="drive"&&r.systemType!=="drive")))return null;
 const c={groundPallet:true,...saved};
 if(!r.depth&&r.palletPositions?.length)r={...r,depth:r.palletPositions.length};
 if(!r.plan?.feet?.length)throw Error('Drive-In ayak yerleşimi eksik.');
 const n=(v,f=0)=>v!==null&&v!==''&&Number.isFinite(Number(v))?Number(v):f;
 const ceil=v=>Math.ceil(v/50)*50;
 const clearance=driveGroundClearance(c,r.palletHeight,r.railHeight);
 const firstRailHeight=Math.max(n(r.firstRailHeight,430),clearance);
 const specs=c.levelSpecs?.map((spec,i)=>i===0&&clearance&&spec.height!=null?{...spec,height:Math.max(clearance,n(spec.height,clearance))}:spec);
 const base=mekikStepped({...r,rafexSystem:'drive',firstPalletGap:r.firstPalletGap??50,firstRailHeight,mekikCustomizationV514:{...c,levelSpecs:specs,heightMode:'auto',frameHeights:[]}});
 const manual598=deepLevelModel598({...r,firstRailHeight,rafexSystem:'drive'},specs),ph=n(r.palletHeight,1200),cols=Math.max(1,n(r.bays,1))+1,bays=cols-1;
 const minimum=manual598?.automatic??ceil(base.floors.at(-1).y+ph+220),height=c.heightMode==='manual'?ceil(n(c.uprightHeight)):minimum;
 const errors=base.errors.filter(e=>!e.startsWith('Ayak boyu'));
 if(height<minimum)errors.push('Drive-In ayak boyu üst palet kotu ve 220 mm üst bağlantı payından ('+minimum+' mm) kısa olamaz.');
 for(const f of base.frames){
  const supported=base.floors.filter(l=>l.runs.some(run=>f.index>=run.firstFrame&&f.index<=run.lastFrame));
  f.levels=supported.length;f.minimum=ceil((supported.at(-1)?.y||base.floors[0].y)+(supported.at(-1)?.palletHeight??ph)+220);
  const automatic=supported.length===base.levels?height:Math.min(height,f.minimum);
  f.height=ceil(n(c.frameHeights?.[f.index])||automatic);
  if(f.height<f.minimum)errors.push((f.index+1)+'. Drive-In ayak boyu taşıdığı paletin üst kotu ve üst bağlantı payından kısa olamaz.');
 }
 const shared=(typeof window!=='undefined'&&window.rafexDepthSharedV524?.(r))||r.depthSharedSupport||{feet:[],braces:[],extra:false};
 const rows=[],fmt=v=>new Intl.NumberFormat('tr-TR',{maximumFractionDigits:2}).format(v);
 const add=(name,qty,spec='')=>{if(qty>0)rows.push({name,qty,spec,unit:name==='Ayak takımı'?'takım':'adet'});};
 const feet=new Map();for(const f of base.frames){const key=f.depth+'|'+f.height;feet.set(key,(feet.get(key)||0)+cols-Number(shared.feet.includes(f.index)));}
 for(const [key,qty]of feet){const [d,h]=key.split('|').map(Number);add('Ayak takımı',qty,(r.footProfile?r.footProfile+' · ':'')+'Yükseklik '+fmt(h)+' mm · Derinlik '+fmt(d)+' mm');}
 const pitch=(n(r.totalWidth||r.widthMm)-n(r.footType,90))/bays;
 const lastFrame=base.frames.at(-1);
 const terminalTie=r.hasExtra&&lastFrame?driveTerminalTieLength(n(r.railLength||r.depthMm,base.depth*(n(r.palD,800)+50)-50),lastFrame.end,n(r.footType,100)):0;
 const tieLevels=new Map();
 const countTie=index=>tieLevels.set(index,(tieLevels.get(index)||0)+1);
 for(const floor of base.floors)for(const run of floor.runs){
  add('Ray',bays*2,fmt(n(String(r.railThickness??'').trim().replace(',','.'),2.5))+' mm kalınlık · H '+fmt(n(r.railHeight,150))+' mm · L '+fmt(run.end-run.start)+' mm · '+floor.positions.filter(p=>p>=run.start&&p+n(r.palD,800)<=run.end+1).length+' derinlik');
  for(let j=run.firstFrame;j<run.lastFrame;j++)countTie(j);
  if(terminalTie&&run.lastFrame===lastFrame.index)countTie(lastFrame.index);
 }
 for(const [index,levels] of tieLevels){
  const length=n(r.plan.braces[index])||(index===lastFrame.index?terminalTie:0);
  add('Düz arabağ',(cols-Number(shared.braces.includes(index)))*(levels+1),fmt(length)+' mm');
 }
 add('Üst bağlantı traversi',(base.frames.length*2+Number(Boolean(r.hasExtra)))*bays,fmt(pitch)+' mm');
 const extraProfiles=r.hasExtra?cols-Number(shared.extra):0;
 const footTeams=[...feet.values()].reduce((sum,qty)=>sum+qty,0);
 const uprightAccessoryQty=2*footTeams+extraProfiles;
 add('L PARÇASI',uprightAccessoryQty);
 add('Tek yönlü konsol',uprightAccessoryQty*base.levels);
 add('Derinliğine profil',cols,fmt(base.depth)+' derinlik');
 add('Kılavuz rayı',cols,fmt(base.depth)+' derinlik');
 add('Forklift stoperi',cols);
 add('Yatay çapraz seti',bays*Math.floor(base.levels/2));
 if(extraProfiles)add('Ayak Profili',extraProfiles,(r.footProfile?r.footProfile+' · ':'')+'L '+fmt(Math.max(height,...base.frames.map(f=>f.height)))+' mm');
 const first=base.floors[0],groundHeight=n(c.groundPalletHeight,first?.palletHeight??ph);
 const groundPallet=c.groundPallet===true&&first&&first.y-n(r.railHeight,150)>=groundHeight
  ?{height:groundHeight,weight:first.palletWeight??r.palletWeight??null,positions:base.positions}:null;
 const totalPalletLevels=base.levels+Number(Boolean(groundPallet?.positions.length));
 add('Palet dayama traversi',bays*totalPalletLevels,fmt(pitch)+' mm');
 const rearBracing=driveRearBracePlan(bays);
 const seismicGroups=rearBracing.braceBays.length;
 add('Deprem çaprazı',seismicGroups,fmt(totalPalletLevels)+' kat');
 add('Deprem çaprazı profili',seismicGroups*totalPalletLevels*2);
 const rearBraceProfiles=rearBracing.openBays.length*totalPalletLevels;
 add('ARKA ÇAPRAZ PROFİL L=3000',rearBraceProfiles);
 return {...base,groundPallet,rearBracing,hasExtra:Boolean(r.hasExtra),terminalTie,capacity:base.capacity+(groundPallet?.positions.length??0)*bays,version:521,system:'drive',rows,height:Math.max(height,...base.frames.map(f=>f.height)),automatic:minimum,minimum,errors};
}
