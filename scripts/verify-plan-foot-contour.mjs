import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {transform,footContour} from './plan-foot-contour.mjs';

const source=fs.readFileSync(process.argv[2]||'local-review/rack-record.html','utf8');
const html=transform(source);
assert.equal(transform(html),html,'Patch is idempotent');
assert(html.includes(':is(rect,path[data-plan-foot-contour])'),'Colour picker targets the new silhouette');
const marker=html.indexOf('data-rafex-plan-detail="v143"');
assert(marker>=0);
const context=vm.createContext({window:{}});
vm.runInContext(html.slice(html.indexOf('>',marker)+1,html.indexOf('</script>',marker)),context);
const render=context.window.rafexRenderPlanV143;
const p={width:49300,length:22000,bays:14,depth:45,foot:100,pitch:49200/14,palW:1200,palD:800,positions:Array.from({length:45},(_,i)=>i*850),sequence:[{kind:'feet',y:0,length:1100},{kind:'braces',y:1100,length:800},{kind:'feet',y:1900,length:1100}],hasExtra:true,braces:[],showPallets:true,footFinish:'#004f7c'};
for(const compact of [false,true]){
  const svg=render(p,{compact});
  assert.equal((svg.match(/data-plan-foot-contour/g)||[]).length,45);
  for(const scale of [.01,.025,.1,1])assert.equal(render(p,{compact,scale}).replace(`scale(${scale})`,'scale(1)'),svg);
  assert(svg.includes('vector-effect="non-scaling-stroke"'));
}
const feet=s=>s.match(/<g class="rafex-plan-foot-v143"[\s\S]*?<\/g>/g);
assert.deepEqual(feet(render(p)),feet(render(p,{compact:true})),'Compact and full symbols identical');
for(const w of [70,90,100,120,127])for(const h of [w,550,1100,1200]){
  const s=footContour(w/2,0,h,{foot:w,footFinish:'#004f7c'});
  assert.equal((s.match(/<path/g)||[]).length,1);
  assert(!/NaN|Infinity/.test(s));assert(s.includes('fill="#004f7c"'));
}
for(const script of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g))if(script[2].trim()&&!/type="(?:module|application\/json)"/.test(script[1]))new vm.Script(script[2]);
fs.writeFileSync('local-review/plan-foot-contour-preview.html',`<!doctype html><meta charset="utf-8"><style>body{font:16px Arial;margin:24px}svg{border:1px solid #ddd;display:block;margin-bottom:20px}path{}</style><h2>49.300 mm · uzak görünüm</h2><svg xmlns="http://www.w3.org/2000/svg" width="1400" height="625" viewBox="0 0 50000 22322">${render(p,{compact:true})}</svg><h2>Yakın görünüm · aynı ayak</h2><svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="-100 -100 1300 1300">${footContour(50,0,1100,p)}</svg>`);
console.log('PASS: runtime syntax, physical dimensions, 45 feet, compact/full identity, 4 zoom levels, 5 profiles, finishes and idempotence.');
