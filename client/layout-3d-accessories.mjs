import {b2bFrameLayout} from './layout-3d-b2b-placement.mjs';
export async function loadLayoutAccessories(racks,resolve=async system=>{if(system==='konsol'&&typeof window.rafexLoadHeavyViewerV1==='function')await window.rafexLoadHeavyViewerV1(system);else if(typeof window.rafexLoadViewerOnDemandV3==='function')await window.rafexLoadViewerOnDemandV3(system);return system==='b2b'?window.RafexB2BViewer:system==='konsol'?window.RafexKonsolViewer:window.RafexMRViewer;},templates={},prepareType){
 const byRack=new Map(),cache=new Map(),apis=new Map();
 try{
  for(const r of racks){
   const options=r.nativeOptions||{};
   if(!['mr','konsol'].includes(r.system)&&!(r.system==='b2b'&&
     ((options.accessories||[]).some(a=>a.levels?.length)||options.collectionFloors?.length)))continue;
   const beam=templates.b2bBeam;
   const seating=r.system==='b2b'?{
    frameDepth:r.frameDepth*1000,beamDepth:(beam?.depth||.063)*1000,
    rowCenters:b2bFrameLayout(r).centers.map(z=>z*1000),
    seatZ:r.beamYs.flatMap((y,j)=>y===null?[]:[-(y+(beam?.topY||.18)*((r.floors[j]-y)/(beam?.referenceHeight||.12)))*1000])
   }:null;
   // Only these inputs reach the native builder. Placement belongs to the instance.
   const key=r.system+':'+JSON.stringify([options,seating]);
   if(!cache.has(key)){
    const build=async()=>{
     if(!apis.has(r.system))apis.set(r.system,await resolve(r.system));
     const api=apis.get(r.system);
     if(typeof api?.layoutAccessoryGeometry!=='function')throw Error('Aksesuar CAD çizicisi hazır değil: '+r.system);
     return (await api.layoutAccessoryGeometry(structuredClone(options),seating)).map(part=>({...part,renderSystem:r.system}));
    };
    cache.set(key,prepareType?await prepareType(key,build):await build());
   }
   byRack.set(String(r.id),cache.get(key));
  }
  return byRack;
 }catch(error){disposeLayoutAccessories(cache);throw error;}
}
export function disposeLayoutAccessories(byRack){for(const g of new Set([...byRack.values()].flatMap(parts=>parts.map(p=>p.geometry))))g.dispose();}
