(function(root){
 'use strict';
 function snapshot(rows){
  if(!Array.isArray(rows)||rows.length>10000)throw Error('Ürün dökümü alınamadı.');
  const map=new Map();
  for(const row of rows){
   const quantity=Number(row.qty);
   if(!Number.isFinite(quantity)||quantity<0)throw Error('Ürün adedi geçersiz; kayıt oluşturulmadı.');
   if(quantity===0)continue;
   const parts=root.rafexProductCodeRulesV322.split(row.spec);
   const name=String(row.name||row.item||''),description=String(parts.description||''),unit=String(row.unit||'adet'),code=parts.code||null;
   if(!name||name.length>512||description.length>2000||unit.length>64||(code&&code.length>128))throw Error('Ürün bilgisi geçersiz; kayıt oluşturulmadı.');
   const key=JSON.stringify(code?[code,unit]:[null,name,description,unit]);
   const item=map.get(key)||{code,name,description,quantity:0,unit};
   item.quantity+=quantity;
   if(!Number.isFinite(item.quantity))throw Error('Ürün adedi çok büyük.');
   map.set(key,item);
  }
  return {version:1,source:'layout-inventory-v44',products:[...map.values()],capturedAt:new Date().toISOString()};
 }
 // Keep only the last successful capture. Compare the complete serialized input
 // including symbols, custom levels and shared supports before reusing an area.
 let lastAreas=new Map(),lastInputs=[];
 function capture(record){
  if(typeof root.rafexLayoutInventoryRowsV44!=='function')throw Error('Ürün hesabı hazır değil; tekrar deneyin.');
  const payload=record.payload,areas=payload.areas;
  const layouts=Array.isArray(areas)&&areas.length?areas.map(area=>area.layout):[payload.layout];
  if(layouts.some(layout=>!layout||!Array.isArray(layout.racks)))throw Error('Yerleşimin ürün dökümü alınamadı.');
  const previousState=m2LayoutState,previousSymbols=m2LayoutSymbols,rows=[];
  const inputs=[root.rafexLayoutInventoryRowsV44,root.rafexProductCodeRulesV322,root.rafexMrQuantitySummaryV42,
   root.rafexSharedFramesV255,root.rafexB2BDetailOptionsV117,root.rafexPhysicalLevelsV121,root.RafexDeep598,
   root.rafexMekikSteppedV514,root.rafexDriveSteppedV521];
  const reuse=inputs.every((v,i)=>v===lastInputs[i]),next=new Map();
  let remaining=4*1024*1024,index=0;
  try{
   for(const layout of layouts){
    const input=JSON.stringify(layout);
    let items=reuse&&lastAreas.get(input);
    if(!items){
     m2LayoutState=JSON.parse(input);
     m2LayoutSymbols=m2LayoutState.symbols||[];
     items=root.rafexLayoutInventoryRowsV44();
    }
    rows.push(...items);
    if(input.length<=remaining&&items.length&&items.every(item=>root.rafexProductCodeRulesV322.split(item.spec).code)){
     remaining-=input.length;
     next.set(input,items);
    }
    index++;
   }
   payload.productSnapshotV372=snapshot(rows);
   lastAreas=next;lastInputs=inputs;
  }catch(error){
   console.error('RAFEX ürün dökümü hazırlanamadı',{areaIndex:index<layouts.length?index:null});
   throw error;
  }finally{m2LayoutState=previousState;m2LayoutSymbols=previousSymbols;}
  return record;
 }
 root.rafexProjectProductsV372=Object.freeze({snapshot,capture});
})(typeof window==='undefined'?globalThis:window);
