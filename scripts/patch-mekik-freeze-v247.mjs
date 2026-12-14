import fs from 'node:fs';

export function transform(html){
 if(html.includes('/* bounded-plan-v247:'))return html;
 const a=html.indexOf('      function m2PlanWithLengths('),b=html.indexOf('      function m2PartRows(',a);
 if(a<0||b<0)throw Error('Plan anchors missing');
 html=html.slice(0,a)+fs.readFileSync(new URL('./plan-v247.js',import.meta.url),'utf8')+html.slice(b);
 const change=(before,after)=>{if(!html.includes(before))throw Error('Manual plan limit anchor missing: '+before);html=html.replace(before,()=>after);};
 change('m2ManualPlanRows.push({ kind:"brace", length:1200, count:1 })','m2ManualPlanRows.push({ kind:"brace", length:m2PlanMaximumDepth(), count:1 })');
 change('hasExtra ? 1 : 0}`; }','hasExtra ? 1 : 0}|${m2PlanMaximumDepth()}|${m2FifoTerminalLength($("m2System")?.value)}`; }');
 change('m2Plan(railLength, hasExtra),','m2Plan(railLength, hasExtra, systemType),');
 change('totalValid = total === railLength, valid = rangeValid && countValid && totalValid;',
  'totalValid = total === railLength, terminalLength=m2FifoTerminalLength($("m2System")?.value), terminalValid=!terminalLength||m2ManualPlanRows.some(row=>row.kind===(hasExtra?"brace":"foot")&&row.length===terminalLength&&row.count>0), valid = rangeValid && countValid && totalValid && terminalValid;');
 change(': `Toplam ray uzunluğu eşleşmiyor;', ': !terminalValid ? `Mekik FIFO’da arka ${hasExtra ? "düz arabağ" : "ayak derinliği"} 1.200 mm olmalıdır.` : `Toplam ray uzunluğu eşleşmiyor;');
 change('        m2ManualPlan = { key:m2ManualPlanKey(m2LastDrawing.railLength, m2LastDrawing.hasExtra),',
  '        const terminalLength=m2FifoTerminalLength($("m2System")?.value);\n        if(terminalLength){const parts=m2LastDrawing.hasExtra?braces:feet;parts.push(...parts.splice(parts.lastIndexOf(terminalLength),1));}\n        m2ManualPlan = { key:m2ManualPlanKey(m2LastDrawing.railLength, m2LastDrawing.hasExtra),');
 change(': "Ayak dağılımı bekleniyor";', ': m2FifoTerminalLength(systemType) ? "Bu ray uzunluğuna 1.200 mm arka ölçüyle ayak ve düz arabağ yerleşmiyor." : "Ayak dağılımı bekleniyor";');
 return html;
}

if(process.argv[1]?.replaceAll('\\','/').endsWith('/patch-mekik-freeze-v247.mjs')){
 const file='dist/server/index.js',source=fs.readFileSync(file,'utf8'),match=source.match(/HTML_BASE64\s*=\s*["']([A-Za-z0-9+/=]+)/);
 if(!match)throw Error('Missing HTML');
 fs.writeFileSync(file,source.replace(match[1],Buffer.from(transform(Buffer.from(match[1],'base64').toString())).toString('base64')));
}
