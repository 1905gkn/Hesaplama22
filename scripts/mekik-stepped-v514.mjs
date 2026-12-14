import {deepLevelModel598,deepTraverseCatalog598} from '../client/deep-levels-v598.mjs';
import fs from 'node:fs';import vm from 'node:vm';import {mekikStepped} from '../client/mekik-stepped.mjs';
export function transform(html){
 if(html.includes('data-mekik-stepped="v514"'))return html;
 const replace=(a,b)=>{if(!html.includes(a))throw Error('v514 missing '+a.slice(0,140));html=html.replace(a,b);};
 replace('function rafexPalletCapacity(drawing){const capacity=', 'function rafexPalletCapacity(drawing){if(drawing?.mekikCustomizationV514)return window.rafexMekikSteppedV514(drawing).capacity;const capacity=');
 replace("Math.max(c.firstLevelHeight+(c.levels-1)*c.levelSpacing+c.palletHeight/2,Number(d.sideUprightHeight)||0)","Math.max(c.firstLevelHeight+(c.levels-1)*c.levelSpacing,Number(d.sideUprightHeight)||c.firstLevelHeight+(c.levels-1)*c.levelSpacing+c.palletHeight/2)");
 replace('const rack = { id, typeName, showFlowArrows:', 'const rack = { id, typeName, mekikCustomizationV514:source.mekikCustomizationV514?structuredClone(source.mekikCustomizationV514):undefined, showFlowArrows:');
 replace('const bays=Math.max(0,Number(rack.bays)||0),levels=', 'if(rack.mekikCustomizationV514){window.rafexMekikSteppedV514(rack).rows.forEach(row=>add(row.name,row.qty,row.spec,row.unit));return;}\n          const bays=Math.max(0,Number(rack.bays)||0),levels=');
 replace('Object.entries(grouped(feet)).sort((a,b)=>Number(b[0])-Number(a[0])).forEach(([length,count])=>add(labels.items.foot,', 'if(drawing.mekikCustomizationV514){window.rafexMekikSteppedV514(drawing).rows.forEach(row=>add(row.name,row.spec,row.qty*multiplier));return result;}\n        Object.entries(grouped(feet)).sort((a,b)=>Number(b[0])-Number(a[0])).forEach(([length,count])=>add(labels.items.foot,');
 replace("if(system!=='drive'&&system!=='mekik2')return;\n      var bays=", "if(system!=='drive'&&system!=='mekik2')return;\n      if(system==='mekik2'&&rack.mekikCustomizationV514){const model=window.rafexMekikSteppedV514(rack);model.rows.forEach(row=>add(row.name,row.qty,row.spec,row.unit));window.rafexProductCodeRulesV322?.mekikRailExtensionRows?.(rack,model).forEach(row=>add(row.name,row.qty,row.spec,row.unit));return;}\n      var bays=");
 replace('rack&&rack.straightProfileLength,rack&&rack.systemType,','JSON.stringify(rack?.mekikCustomizationV514||null),rack&&rack.straightProfileLength,rack&&rack.systemType,');
 replace('const system=detailSystem(d),data={system,levels:d.levels,palletHeight:d.palletHeight};','const system=detailSystem(d),data={system,levels:d.levels,palletHeight:d.palletHeight,mekikCustomizationV514:d.mekikCustomizationV514};');
 replace('return [system,source,block,Math.round(Number(rack.widthMm)||0)', 'return [system,source,block,JSON.stringify(rack.mekikCustomizationV514||null),Math.round(Number(rack.widthMm)||0)');
 replace('d.levels=levels;d.palletHeight=pallet;return d}', 'd.levels=levels;d.palletHeight=pallet;return window.rafexMekikCustomizeV514?.draft(rack,d)||d}');
 replace('if(!rack||!host)return;host.innerHTML=elevations(laneDraft(rack))}', 'if(!rack||!host)return;var draft=laneDraft(rack);if(window.rafexMekikCustomizeV514?.render(draft))return;host.innerHTML=elevations(draft)}');
 replace("function closeLane(){var modal=document.getElementById('rafexLaneCustomizeV115');", "function closeLane(){window.rafexMekikCustomizeV514?.close();var modal=document.getElementById('rafexLaneCustomizeV115');");
 replace('modal.hidden=false;renderLane()}','modal.hidden=false;window.rafexMekikCustomizeV514?.init(rack,modal);renderLane()}');
 replace("var draft=laneDraft(rack),sys=systemOf(rack);try{", "var draft=laneDraft(rack),sys=systemOf(rack);if(window.rafexMekikCustomizeV514?.save(rack,draft)===false)return;try{");
 replace('rack.levels=draft.levels;rack.palletHeight=draft.palletHeight;rack.individualSpec=true;', 'rack.levels=draft.levels;rack.palletHeight=draft.palletHeight;window.rafexMekikCustomizeV514?.commit(rack,draft);rack.individualSpec=true;');
 html=html.replaceAll('/layout-3d.js?v=484','/layout-3d.js?v=514');
 html=html.replaceAll('channels=v512','channels=v514');
 const style='<style data-mekik-stepped="v514">#rafexLaneCustomizeV115.mekik-step514 .rsv115-dialog{width:min(1440px,97vw)}#rafexLaneCustomizeV115.mekik-step514 .rsv115-custom-grid{grid-template-columns:340px minmax(0,1fr)}#rafexLaneCustomizeV115.mekik-step514 .rsv115-fields{max-height:75vh;overflow:auto}#rafexLaneCustomizeV115 [data-step514] label{display:grid;grid-template-columns:1fr 110px;align-items:center;gap:8px;margin:8px 0}#rafexLaneCustomizeV115 [data-step514] input,#rafexLaneCustomizeV115 [data-step514] select{min-width:0;width:100%;box-sizing:border-box;padding:8px}#rafexLaneCustomizeV115 [data-step514] p{font-size:13px;line-height:1.5}#mekikFrames514 section{border-top:1px solid #d0ded7;padding:10px 0}#mekikCanvas514 canvas{display:block;width:100%;height:100%}#mekikTechnical514 svg{width:100%;max-height:400px}#rafexLaneCustomizeV115 .step514-tools{display:flex;gap:8px;padding:6px}#rafexLaneCustomizeV115.mekik-step514 .rsv115-live{min-width:0}#rafexLaneCustomizeV115.mekik-step514 .rsv115-save{position:sticky;top:0;background:white;z-index:2}@media(max-width:800px){#rafexLaneCustomizeV115.mekik-step514 .rsv115-custom-grid{grid-template-columns:1fr}#rafexLaneCustomizeV115.mekik-step514 .rsv115-fields{max-height:none}}</style>';
 const code='const deepTraverseCatalog598='+JSON.stringify(deepTraverseCatalog598)+';const deepLevelModel598='+deepLevelModel598.toString()+';window.rafexMekikSteppedV514='+mekikStepped.toString()+';\n'+fs.readFileSync(new URL('../client/mekik-customize-v514.js',import.meta.url),'utf8');
 const at=html.lastIndexOf('</body>');html=html.slice(0,at)+style+'<script>'+code+'</script>'+html.slice(at);
 for(const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g))if(!/src=|application\/json/.test(m[1]))new vm.Script(m[2]);
 return html;
}
export function transformFront(source){
 const old=/Math\.max\(150,([\w$]+)\+\(([\w$]+)-1\)\*([\w$]+)\+([\w$]+)\/2,Number\(([\w$]+)\?\.sideUprightHeight\)\|\|0\)/;
 const updated=/Math\.max\(150,([\w$]+)\+\(([\w$]+)-1\)\*([\w$]+),Number\(([\w$]+)\?\.sideUprightHeight\)\|\|\1\+\(\2-1\)\*\3\+[\w$]+\/2\)/;
 if(updated.test(source))return source;if(!old.test(source))throw Error('v514 front height anchor missing');
 return source.replace(old,(_,first,levels,gap,pallet,drawing)=>`Math.max(150,${first}+(${levels}-1)*${gap},Number(${drawing}?.sideUprightHeight)||${first}+(${levels}-1)*${gap}+${pallet}/2)`);
}
if(/[\\/]mekik-stepped-v514\.mjs$/.test(process.argv[1]||'')){
 for(const file of ['dist/index.html','dist/server/index.js'])if(fs.existsSync(file)){let source=fs.readFileSync(file,'utf8');if(file.endsWith('.html'))source=transform(source);else{const m=source.match(/const\s+HTML_BASE64\s*=\s*(["'])([A-Za-z0-9+/=]+)\1/);if(!m)throw Error('v514 HTML missing');source=source.replace(m[0],m[0].replace(m[2],Buffer.from(transform(Buffer.from(m[2],'base64').toString())).toString('base64')));}fs.writeFileSync(file,source);console.log('PASS v514: '+file);}
 const file='dist/mekik-front-viewer.js';if(fs.existsSync(file)){const code=transformFront(fs.readFileSync(file,'utf8'));fs.writeFileSync(file,code);const serverFile='dist/server/index.js';if(fs.existsSync(serverFile)){let server=fs.readFileSync(serverFile,'utf8');server=server.replace(/(const RAFEX_MEKIK_FRONT_VIEWER_BASE64 = ["'])([A-Za-z0-9+/=]+)(["'])/,(_,a,b,c)=>a+Buffer.from(code).toString('base64')+c);fs.writeFileSync(serverFile,server);}}
}
