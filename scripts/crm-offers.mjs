// Used both by the ERP adapter and the weekly report embedded at build time.
export function aggregateCrmOffers(rows){
 const byId=new Map(),offers=[];
 for(const row of rows){
  const offer={...row};
  if(!offer.bim){offers.push(offer);continue;}
  const prior=byId.get(offer.bim);
  if(!prior){byId.set(offer.bim,offer);offers.push(offer);continue;}
  if(prior.conflict||offer.conflict||(prior.kg!=null&&offer.kg!=null&&prior.kg!==offer.kg)){
   prior.conflict=true;
   prior.kg=null;
  }else if(prior.kg==null)prior.kg=offer.kg;
 }
 const measured=offers.filter(offer=>offer.kg!=null);
 const total=measured.reduce((sum,offer)=>sum+Math.round(offer.kg*100),0);
 const conflicts=offers.filter(offer=>offer.conflict).length;
 return {offers,count:offers.length,missing:offers.length-measured.length,totalKg:measured.length?total/100:null,averageKg:measured.length?Math.round(total/measured.length)/100:null,...(conflicts?{conflicts}:{})};
}
