import fs from 'node:fs';
const runtime=fs.readFileSync(new URL('../client/product-code-rules-v322.js',import.meta.url),'utf8');
export function transform(html){
  if(html.includes('/* product-codes-v322 */'))return html;
  function replace(from,to){if(!html.includes(from))throw Error('Product codes missing anchor: '+from.slice(0,90));html=html.replace(from,to);}
  replace('      function m2B2BFootProductData(drawing){','/* product-codes-v322 */\n'+runtime+'\n      function m2B2BFootProductData(drawing){');
  replace('return{profile,width,family,height,depth,thickness,code:`${family}${heightCode}${depth}${thicknessCode}`,shoeCode:`APK${family}`,shimCode:shim};','return{profile,width,family,height,depth,thickness,code:window.rafexProductCodeRulesV322.frame(`HR${width}.80.${thickness}`,height,depth),shoeCode:window.rafexProductCodeRulesV322.weldedShoe(width),shimCode:window.rafexProductCodeRulesV322.shim(width)};');
  replace('layout.frameDepth,state.rowType,','layout.frameDepth,layout.rowGap,state.rowGap,state.footDepth,state.rowType,');
  replace("item&&item.type==='uakz';}).length;", "item&&(item.type==='uakz'||item.type==='uaz');}).length;");
  replace("var barriers=new Map();\n    all.filter(function(item){return item&&item.type==='barrier';}).forEach(function(item){var length=n(item.widthMm),key=(length?textNumber(length)+' mm':'Özel ölçü');barriers.set(key,(barriers.get(key)||0)+1);});",
    "var barriers=all.length?window.rafexProductCodeRulesV322.groupBarriers(all,allRacksV179(),textNumber):new Map();");
  replace('Object.entries(names).forEach(([type,name])=>add(name,m2LayoutSymbols.filter((symbol)=>symbol.type===type).length));',
    'Object.entries(names).forEach(([type,name])=>add(name,m2LayoutSymbols.filter((symbol)=>symbol.type===type||(type==="uakz"&&symbol.type==="uaz")).length,window.rafexProductCodeRulesV322.codeFor(name)));');
  replace('const barriers=new Map();\n        m2LayoutSymbols.filter((symbol)=>symbol.type==="barrier").forEach((symbol)=>{const length=Math.round(Number(symbol.widthMm)||0),key=`${fmt(length)} mm`;barriers.set(key,(barriers.get(key)||0)+1);});',
    'const barriers=window.rafexProductCodeRulesV322.groupBarriers(m2LayoutSymbols,m2LayoutState.racks,fmt);');
  for(const code of ['UAKS','UAKZ']){
    replace(`add("${code} ayak koruma","Bu raf tipine bağlı",`,`add("${code} ayak koruma","${code} · Bu raf tipine bağlı",`);
  }
  replace('  function rows(targetSystem){',`  function rows(targetSystem){
    var productRackV322=null;
    // Only these B2B codes are fully described by their name and specification.
    // Keep quantities, frame sharing and rack-dependent codes per placement.
    const bySpecV322=new Map(['Ayak takımı','Ayak pabucu','Şim','Kimyasal dübel','Travers','Emniyet pimi','Kat Teli','Tava','Toplama Katı ZS Travers','Toplama Katı Tava','Toplama Katı Emniyet Pimi'].map(name=>[name,new Map()]));`);
  replace('      var system=rackSystem(rack);','      productRackV322=rack;\n      var system=rackSystem(rack);');
  replace('      if(targetSystem&&system!==targetSystem)return;',`      if(targetSystem&&system!==targetSystem)return;
      if(system==='mekik2'&&typeof inventoryWarnings!=='undefined'&&inventoryWarnings&&!['fifo','filo'].includes(String(rack.systemType||'fifo').trim().replace(/[İı]/g,'i').toLowerCase())){
        inventoryWarnings.add('Mekik '+(rack.typeName||rack.id)+' için FIFO veya FILO seçimini kontrol edin.');
      }
      if(system==='mekik2'&&!rack.mekikCustomizationV514){
        window.rafexProductCodeRulesV322?.mekikRailExtensionRows?.(rack,undefined,recommendedRailThickness(rack)).forEach(row=>add(row.name,row.qty,row.spec,row.unit));
      }`);
  replace("    if(!targetSystem||targetSystem==='common')accessories()","    productRackV322=null;\n    if(!targetSystem||targetSystem==='common')accessories()");
  replace("      name=String(name);spec=String(spec||'');unit=String(unit||'adet');",String.raw`      name=String(name);spec=String(spec||'');unit=String(unit||'adet');
      var productSystemV322=productRackV322?rackSystem(productRackV322):undefined;
      if(productSystemV322==='mekik2'){
        var supportsV322=name==='Ayak takımı'?2*qty:/^ayak profili$/i.test(name)?qty:0;
        if(supportsV322){
          var profileV322=productRackV322.footProfile||productRackV322.footProfileKey||'';
          add('Ayak pabucu',supportsV322,'Kaynaklı'+(profileV322?' · '+profileV322:''));
          add('Kimyasal dübel',2*supportsV322,'');
          add('Şim',supportsV322,profileV322);
        }
        if(name==='Travers'){
          add('Emniyet pimi',2*qty,'');
          // Older and automatic shuttle drawings can provide only the beam length.
          if(/^(?:·\s*)?[\d.]+\s*mm$/i.test(spec.trim())){
            var recommendedV322=window.RafexDeep598?.deepLevelModel598({...productRackV322,levels:1,rafexSystem:'mekik2'},[{}])?.floors[0]?.traverseType;
            if(recommendedV322)spec=recommendedV322.replace('|',' ')+' · '+spec.trim().replace(/^·\s*/,'');
          }
        }
      }
      var gaugeV322=String(productRackV322?.railThickness??'').trim();
      var badGaugeV322=name==='Ray'&&['drive','mekik2'].includes(productSystemV322)&&gaugeV322&&!([2,2.5,3].includes(Number(gaugeV322.replace(',','.'))));
      if(badGaugeV322)spec='Kalınlık geçersiz · '+spec.replace(/^[^·]+mm kalınlık\s*·\s*/i,'');
      const codes=productSystemV322==='b2b'?bySpecV322.get(name):null;
      var productCodeV322=codes?.get(spec);
      if(productCodeV322===undefined){
        productCodeV322=badGaugeV322?'':window.rafexProductCodeRulesV322.codeFor(name,spec,productSystemV322,productRackV322);
        if(codes)codes.set(spec,productCodeV322);
      }
      if(productCodeV322){
        if(productCodeV322.startsWith('LPHR')&&rackSystem(productRackV322)==='drive')name='L PARÇASI HR'+productCodeV322.slice(4);
        spec=!spec&&/^UAK[ZS]$/.test(productCodeV322)?productCodeV322:productCodeV322+' · '+spec;
      }else if(typeof inventoryWarnings!=='undefined'&&inventoryWarnings&&!window.rafexProductCodeRulesV322.split?.(spec)?.code){
        var hint=name==='Travers'?' Profil ve kalınlığı kontrol edin.':name==='Ray'?' Palet tipi, derinlik ve kalınlığı kontrol edin.':'';
        inventoryWarnings.add('Ürün kodu bulunamadı. '+name+' '+spec+hint);
      }`);
  replace("add('Ayak pabucu',profileQty,'Kaynaklı');","add('Ayak pabucu',profileQty,'Kaynaklı · '+profile);");
  replace("add('Şim',profileQty,'');","add('Şim',profileQty,profile);");
  replace("add('Kimyasal dübel',profileQty*2,'KIDM12120');","add('Kimyasal dübel',profileQty*2,'');");
  replace('<span>${labels.item}</span><span>${labels.spec}</span><span>${labels.qty}</span><span>${labels.unit}</span>', '<span>${labels.item}</span><span>KOD</span><span>${labels.spec.replace(/^KOD \\/ |^CODE \\/ /,"")}</span><span>${labels.qty}</span><span>${labels.unit}</span>');
  replace('<span>${esc(row.item)}</span><span>${esc(row.spec||"—")}</span><span>${fmt(row.qty)}</span><span>${esc(row.unit)}</span>', '<span>${esc(row.item)}</span><span class="rafex-product-code">${esc(window.rafexProductCodeRulesV322.split(row.spec).code||"—")}</span><span>${esc(window.rafexProductCodeRulesV322.split(row.spec).description||"—")}</span><span>${fmt(row.qty)}</span><span>${esc(row.unit)}</span>');
  const style=`<style data-rafex-product-codes="v322">
  .m2-corporate-bom-head,.m2-corporate-bom-row{grid-template-columns:1.1fr 1.4fr 2fr .4fr!important}
  .m2-corporate-bom-head span:nth-child(3),.m2-corporate-bom-row span:nth-child(3){text-align:left!important}
  .m2-corporate-bom-head span:nth-child(n+4),.m2-corporate-bom-row span:nth-child(n+4){text-align:right!important}
  .m2-corporate-bom-head span:nth-child(4),.m2-corporate-bom-row span:nth-child(4){display:block!important}
  .m2-corporate-bom-head span:nth-child(5),.m2-corporate-bom-row span:nth-child(5){display:none!important}
  .m2-corporate-bom-row .rafex-product-code{font-size:10px!important;font-weight:800;overflow:visible!important;text-overflow:clip!important}
  </style>`;
  const end=html.lastIndexOf('</body>');
  if(end<0)throw Error('Product code style: missing body');
  html=html.slice(0,end)+style+html.slice(end);
  return html;
}

