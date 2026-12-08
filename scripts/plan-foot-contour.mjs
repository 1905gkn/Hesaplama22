import fs from 'node:fs';
import {pathToFileURL} from 'node:url';

// One closed silhouette avoids overlapping shoe/body edges and subpixel centre
// lines. Geometry stays in millimetres; only the thin outline stays screen sized.
export function footContour(cx,cy,h,p){
  const w=p.foot,cap=Math.min(w*.18,h/2),inset=w*.22;
  return `<g class="rafex-plan-foot-v143" transform="translate(${cx-w/2} ${cy})"><path data-plan-foot-contour="v616" d="M0 0H${w}V${cap}H${w-inset}V${h-cap}H${w}V${h}H0V${h-cap}H${inset}V${cap}H0Z" fill="${p.footFinish||'#a8b0b3'}" stroke="#59636b" stroke-width=".45" vector-effect="non-scaling-stroke" stroke-linejoin="round" shape-rendering="geometricPrecision"/></g>`;
}

export function transform(html){
  if(html.includes('data-plan-foot-contour="v616"'))return html;
  const start=html.indexOf('  const foot=(cx,cy,h)=>'),end=html.indexOf('\n  let out=',start);
  if(start<0||end<0)throw Error('Plan foot renderer hook missing');
  // Keep the existing shared-frame exclusion logic in the surrounding loops.
  return (html.slice(0,start)+`  const foot=(cx,cy,h)=>(${footContour.toString()})(cx,cy,h,p);`+html.slice(end))
    .replaceAll('#m2Top .rafex-plan-foot-v143 rect', '#m2Top .rafex-plan-foot-v143 :is(rect,path[data-plan-foot-contour])');
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const file=process.argv[2]||'dist/index.html';
  fs.writeFileSync(file,transform(fs.readFileSync(file,'utf8')));
}
