/* pallet-capacity-v280 */
// MR uses B2B slots to lay out shelves. Those slots never represent pallets.
function rafexIsMrShelf(rack){
  return !!(rack?.b2b?.mr || rack?.plan?.mr || rack?.b2bLayout?.palletType==='mr' ||
    rack?.rafexSystem==='mr' || rack?.systemType==='mr' || rack?.rackDetail?.system==='mr' ||
    rack?.system==='mr' || rack?.__rafexSystem==='mr');
}
function rafexPalletReportTypes(types){
  return Array.isArray(types)?types.filter(entry=>entry&&!rafexIsMrShelf(entry)&&!rafexIsMrShelf(entry.drawing)):[];
}
function rafexPalletCapacity(drawing){
  if(!drawing||rafexIsMrShelf(drawing))return 0;
  const layout=drawing.b2bLayout,b=drawing.b2b||{};
  const ordinary=layout?(Number(layout.palletCount)||0)*(Number(drawing.levels)||0)*(Number(layout.rowCount)||1):(Number(drawing.bays)||0)*(Number(drawing.levels)||0)*(Number(drawing.depth)||0);
  if(!layout)return ordinary;
  if(!(Number(b.tunnelHeight)>0||Number(drawing.b2bViewerOptions?.tunnelHeight)>0)){
    // A zero-height ground slot is empty. Do not remove a raised first pallet.
    const first=b.manualLevelSpecs?.[0]?.palletHeight??b.customLevels?.[0]?.palletHeight??drawing.b2bViewerOptions?.palletHeights?.[0]??b.palletHeights?.[0];
    const position=b.manualLevelSpecs?.[0]?.firstPalletPosition??b.firstPalletPosition??drawing.b2bViewerOptions?.firstPalletPosition;
    return position!=='traverse'&&(first===0||first==='0')
      ?Math.max(0,ordinary-(Number(layout.palletCount)||0)*(Number(layout.rowCount)||1)):ordinary;
  }
  const options=window.rafexReadRackDetailV135?.(drawing,'b2b')||window.rafexB2BDetailOptionsV117?.(drawing)||drawing.b2bViewerOptions||m2Rack3DOptions(drawing);
  if(typeof window.RafexB2BViewer?.palletCapacity!=='function')throw Error('Palet kapasitesi için B2B çizim modülü henüz hazır değil.');
  return window.RafexB2BViewer.palletCapacity({...options,moduleCount:1,palletCount:Number(layout.palletCount)||Number(options.palletCount)||1,rowType:Number(layout.rowCount)===2?'double':'single',levels:Number(drawing.levels)||Number(options.levels)||1,tunnelHeight:Number(b.tunnelHeight)||Number(options.tunnelHeight)||0});
}
