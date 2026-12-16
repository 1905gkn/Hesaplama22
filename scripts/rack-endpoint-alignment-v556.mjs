import fs from 'node:fs';
export function rackEnds556(r,x=r.x,y=r.y,{footWidth,footDepth,sharedRow,plan,konsol}={}){
 const w=Number(r.w)||0,h=Number(r.h)||0,cx=x+w/2,cy=y+h/2,a=(Number(r.angle)||0)*Math.PI/180,c=Math.cos(a),s=Math.sin(a),centers=[];
 if(konsol)centers.push(...konsol);
 else if(r.b2bLayout){
  const l=r.b2bLayout,foot=footWidth||Number(r.footType)||90,rows=Math.max(1,Number(r.rafexMrRowCount)||Number(l.rowCount)||1);
  const pallet=Number(l.palletDepth)||Number(r.palD)||1200,overhang=Number(l.palletOverhang)||0,frame=Number(l.frameDepth)||pallet-2*overhang;
  const pitch=pallet+Math.max(0,(Number(l.rowGap)||0)-2*overhang),ys=h/Math.max(1,Number(r.depthMm)||pallet);
  const section=Number(l.sectionWidth)||Math.max(0,(Number(r.widthMm)||0)-2*foot);
  const uprightW=Math.max(.25,w*foot/Math.max(1,section+2*foot));
  const uprightH=Math.max(.01,(footDepth||(foot===127?105:80))*ys);
  for(let row=0;row<rows;row++){
   const top=(row*pitch+overhang)*ys,joined=sharedRow?.(row);
   for(const side of ['left','right']){
    if(joined&&r.sharedFootSide===side)continue;
    const px=side==='left'?uprightW/2:w-uprightW/2;
    centers.push([px,top+uprightH/2],[px,top+frame*ys-uprightH/2]);
   }
  }
 }else if(plan?.width>0){
  const scale=w/plan.width,shared=plan.shared;
  for(let col=0;col<=plan.bays;col++){
   const px=(plan.foot/2+col*plan.pitch)*scale,side=col===0?'left':col===plan.bays?'right':null;
   for(const part of plan.sequence||[]){
    if(part.kind!=='feet'||!(part.length>0))continue;
    if(shared?.side===side&&shared.intervals?.some(s=>s.kind===part.kind&&Math.abs(s.start-part.y)<.1&&s.end>=part.y+part.length-.1))continue;
    // The 2D frame contour draws one visible upright cap at each end.
    const inset=Math.min(plan.foot*.18,part.length/2)/2;
    centers.push([px,(part.y+inset)*scale]);
    if(part.length>2*inset)centers.push([px,(part.y+part.length-inset)*scale]);
   }
   if(plan.hasExtra&&!(shared?.extra&&shared.side===side))centers.push([px,plan.length*scale]);
  }
 }
 return centers.map(([px,py])=>{const dx=px-w/2,dy=py-h/2;return{x:cx+dx*c-dy*s,y:cy+dx*s+dy*c,rackId:r.id};});
}
export function groupEnds556(racks,origins,points=rackEnds556){
 const byId=origins.length>1?new Map(racks.map(r=>[Number(r.id),r])):null;
 const find=id=>byId?byId.get(Number(id)):racks.find(r=>Number(r.id)===Number(id));
 return origins.flatMap(o=>{const rack=find(o.id);return rack?points(rack,o.x,o.y):[];});
}
function physicalFootPoints556(r,x=r.x,y=r.y){
 const saved=r.typeName&&typeof m2SavedRackTypes!=='undefined'?m2SavedRackTypes.find(t=>t.name===r.typeName)?.drawing:null;
 const profile=[r.footProfileKey,r.footProfile,saved?.footProfileKey,saved?.footProfile].map(value=>String(value||'').match(/HR\s*\d{2,3}[.\s-]+(\d{2,3})/i)).find(Boolean);
 const footDepth=Number(profile?.[1])||undefined;
 if(r.b2bLayout){
  const parent=r.sharedFootWith!=null?(typeof m2IndexedRackById==='function'?m2IndexedRackById(r.sharedFootWith):m2LayoutState.racks.find(item=>item.id===r.sharedFootWith)):null;
  return rackEnds556(r,x,y,{footWidth:m2B2BFootWidth(r),footDepth,sharedRow:parent&&typeof sharedRow==='function'?row=>sharedRow(r,row,[parent]):null});
 }
 const konsol=window.rafexKonsolFootCentersV556?.(r);
 if(konsol)return rackEnds556(r,x,y,{konsol});
 const plan=window.rafexReadRackDetailV135?.(r,'top')||window.rafexPlanDetailV143?.(r);
 return rackEnds556(r,x,y,{footDepth,plan:plan&&{...plan,shared:window.rafexDepthSharedV524?.(r)}});
}
export function nearestEnds556(groups,anchors,raw,axis,scale,old,nearest){
 const moved=a=>({x:a.x+raw.dx,y:a.y+raw.dy});
 if(old?.anchor){const p=moved(old.anchor),cross=axis==='x'?'y':'x';if(Math.abs(old.value-p[axis])*scale<=12&&Math.abs(old.ref[cross]-p[cross])*scale<=400)return {...old,delta:old.value-p[axis]};}
 let best=null,score=Infinity;
 for(const anchor of anchors){const p=moved(anchor),match=nearest(groups,p,axis,scale,null);if(!match)continue;const cross=axis==='x'?'y':'x',cost=Math.abs(match.delta)*scale+Math.abs(match.ref[cross]-p[cross])*scale/1000;if(cost<score){score=cost;best={...match,anchor};}}
 return best;
}
export function transform(html){
 if(html.includes('/* rack-endpoints-v556 */'))return html;
 const re=/<script data-rack-alignment="v249">([\s\S]*?)<\/script>/,match=html.match(re);if(!match)throw Error('v556 alignment runtime missing');let code=match[1];
 const replace=(pattern,replacement)=>{if(!pattern.test(code))throw Error('v556 alignment anchor missing: '+pattern);code=code.replace(pattern,()=>replacement);};
 replace(/ function points\(r,x=r\.x,y=r\.y\)\{[\s\S]*?\n \}\n/,'');
 replace(/ function context\(drag,rack\)\{[^\n]*\}/," function context(drag,rack){if(drag.endpointsV556)return drag.endpointsV556;const origins=drag.groupMembers?.length?drag.groupMembers:[{id:rack.id,x:drag.originX,y:drag.originY}],ids=new Set(origins.map(o=>Number(o.id))),anchors=groupEnds556(m2LayoutState.racks,origins,physicalFootPoints556),refs=m2LayoutState.racks.filter(r=>!ids.has(Number(r.id))&&!r.staged).flatMap(r=>physicalFootPoints556(r));return drag.endpointsV556={origins,anchors,index:{x:index(refs,'x'),y:index(refs,'y')},x:null,y:null,version};}");
 replace(/ function paint\(ctx,rack,drag\)\{[^\n]*\}/,` function paint(ctx,rack,drag){const svg=document.querySelector('.rafex-drag-scene-v248 .rafex-scene-content-v248')||document.getElementById('m2LayoutSvg');if(!svg)return;const matches=['x','y'].filter(axis=>{const m=ctx[axis];return m&&Math.abs(m.anchor[axis]+rack[axis]-drag[axis==='x'?'originX':'originY']-m.value)<.01;});if(!matches.length){clear();return;}if(!guide?.isConnected||guide.parentNode!==svg){clear();guide=document.createElementNS(ns,'g');guide.setAttribute('data-rafex-alignment-v249','');guide.setAttribute('pointer-events','none');svg.append(guide);}guide.innerHTML=matches.map(axis=>{const m=ctx[axis],p={x:m.anchor.x+rack.x-drag.originX,y:m.anchor.y+rack.y-drag.originY},ref=m.ref;return axis==='x'?'<line x1="'+p.x+'" x2="'+p.x+'" y1="'+Math.min(p.y,ref.y)+'" y2="'+Math.max(p.y,ref.y)+'"/>':'<line y1="'+p.y+'" y2="'+p.y+'" x1="'+Math.min(p.x,ref.x)+'" x2="'+Math.max(p.x,ref.x)+'"/>';}).join('');}`);
 replace(/const ctx=context\(drag,rack\),matrix=svg.getScreenCTM\(\);[^\n]+/,`const ctx=context(drag,rack);if(!ctx.anchors.length)return apply.apply(this,arguments);
  const point=m2SvgPoint({clientX,clientY}),px=m2SvgPoint({clientX:clientX+1,clientY}),py=m2SvgPoint({clientX,clientY:clientY+1});
  const a=px.x-point.x,b=px.y-point.y,c=py.x-point.x,d=py.y-point.y,det=a*d-b*c;
  if(!Number.isFinite(det)||Math.abs(det)<1e-12)return apply.apply(this,arguments);
  const scale=1/Math.sqrt(Math.abs(det)),raw={dx:point.x-drag.dx-drag.originX,dy:point.y-drag.dy-drag.originY};`);
 replace(/const x=nearest\(ctx.index.x,p,'x',scale,ctx.x\),y=nearest\(ctx.index.y,p,'y',scale,ctx.y\)/,"const x=nearestEnds556(ctx.index.x,ctx.anchors,raw,'x',scale,ctx.x,nearest),y=nearestEnds556(ctx.index.y,ctx.anchors,raw,'y',scale,ctx.y,nearest)");
 replace(/const target=new DOMPoint\([^\n]+?result=apply.call\(this,svg,drag,target.x,target.y\)/,`const dx=snap.dx-raw.dx,dy=snap.dy-raw.dy,result=apply.call(this,svg,drag,clientX+(d*dx-c*dy)/det,clientY+(a*dy-b*dx)/det)`);
 code='/* rack-endpoints-v556 */\n'+[rackEnds556,groupEnds556,physicalFootPoints556,nearestEnds556].map(f=>f.toString()).join('\n')+'\n'+code.replace('window.rafexFootCenterAlignmentV334={points,clear}', 'window.rafexFootCenterAlignmentV334={points:physicalFootPoints556,clear}');
 return html.replace(re,()=>'<script data-rack-alignment="v249">'+code+'</script>');
}
if(process.argv[1]?.replaceAll('\\','/').endsWith('/rack-endpoint-alignment-v556.mjs'))for(const file of ['dist/index.html','dist/server/index.js'])if(fs.existsSync(file)){let source=fs.readFileSync(file,'utf8');if(file.endsWith('.html'))source=transform(source);else{const m=source.match(/const\s+HTML_BASE64\s*=\s*(["'])([A-Za-z0-9+/=]+)\1/);if(!m)throw Error('HTML missing');source=source.replace(m[2],Buffer.from(transform(Buffer.from(m[2],'base64').toString())).toString('base64'));}fs.writeFileSync(file,source);console.log('PASS endpoint alignment v556: '+file);}
