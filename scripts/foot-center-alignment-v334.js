(()=>{
 const ns='http://www.w3.org/2000/svg',ENTER=8,RELEASE=12,REACH=400;let guide=null,version=0;
 function points(r,x=r.x,y=r.y){
  const w=Number(r.w)||0,h=Number(r.h)||0,cx=x+w/2,cy=y+h/2;
  if(!r.b2bLayout)return[{x:cx,y:cy,rackId:r.id}];
  const l=r.b2bLayout,scale=Number(m2LayoutState.scale)||.013,footMm=r.b2b?.mr?Number(r.b2b.uprightWidth)||60:m2B2BFootWidth(r),foot=Math.min(w,Math.max(0,footMm)*(Number(r.widthMm)>0?w/Number(r.widthMm):scale));
  const bays=Math.min(200,Math.max(1,Math.round(Number(r.bays)||1))),rows=Math.min(2,Math.max(1,Number(l.rowCount)||1)),overhang=Number(l.palletOverhang)||0,pallet=Number(l.palletDepth)||Number(r.palD)||1200,frame=Number(l.frameDepth)||pallet-2*overhang,pitch=pallet+Math.max(0,(Number(l.rowGap)||0)-2*overhang),depth=Number(r.depthMm)||pallet+(rows-1)*pitch,angle=(Number(r.angle)||0)*Math.PI/180,cos=Math.cos(angle),sin=Math.sin(angle),out=[];
  for(let row=0;row<rows;row++)for(let i=0;i<=bays;i++){
   const lx=foot/2+i*(w-foot)/bays-w/2,ly=(row*pitch+overhang+frame/2)*h/depth-h/2;
   out.push({x:cx+lx*cos-ly*sin,y:cy+lx*sin+ly*cos,rackId:r.id,row,post:i});
  }return out;
 }
 function index(refs,axis){const groups=new Map();for(const p of refs){const v=p[axis];if(!groups.has(v))groups.set(v,[]);groups.get(v).push(p);}return[...groups].map(([value,items])=>({value,items})).sort((a,b)=>a.value-b.value);}
 function nearest(groups,p,axis,scale,old){const cross=axis==='x'?'y':'x';if(old&&Math.abs(old.value-p[axis])*scale<=RELEASE&&Math.abs(old.ref[cross]-p[cross])*scale<=REACH)return{...old,delta:old.value-p[axis]};let lo=0,hi=groups.length;while(lo<hi){const m=(lo+hi)>>>1;if(groups[m].value<p[axis])lo=m+1;else hi=m;}let best=null,score=Infinity;for(let i=Math.max(0,lo-8);i<Math.min(groups.length,lo+8);i++){const g=groups[i],distance=Math.abs(g.value-p[axis])*scale;if(distance>ENTER)continue;for(const ref of g.items){const apart=Math.abs(ref[cross]-p[cross])*scale;if(apart>REACH)continue;const s=distance+apart/1000;if(s<score){score=s;best={value:g.value,ref,delta:g.value-p[axis]};}}}return best;}
 function choose(raw,x,y,valid){const options=[{dx:raw.dx+(x?.delta||0),dy:raw.dy+(y?.delta||0),x,y}];if(x&&y){const one=[{dx:raw.dx+x.delta,dy:raw.dy,x,y:null},{dx:raw.dx,dy:raw.dy+y.delta,x:null,y}];one.sort((a,b)=>Math.hypot(a.dx-raw.dx,a.dy-raw.dy)-Math.hypot(b.dx-raw.dx,b.dy-raw.dy));options.push(...one);}for(const o of options)if((o.dx===raw.dx&&o.dy===raw.dy)||valid(o.dx,o.dy))return o;return{...raw,x:null,y:null};}
 function clear(){guide?.remove();guide=null;}
 function context(drag,rack){if(drag.footCenterV334)return drag.footCenterV334;const origins=drag.groupMembers?.length?drag.groupMembers:[{id:rack.id,x:drag.originX,y:drag.originY}],ids=new Set(origins.map(o=>Number(o.id))),grab={x:drag.originX+drag.dx,y:drag.originY+drag.dy},anchors=points(rack,drag.originX,drag.originY);anchors.sort((a,b)=>Math.hypot(a.x-grab.x,a.y-grab.y)-Math.hypot(b.x-grab.x,b.y-grab.y));const refs=m2LayoutState.racks.filter(r=>!ids.has(Number(r.id))&&!r.staged).flatMap(r=>points(r));return drag.footCenterV334={origins,anchor:anchors[0],index:{x:index(refs,'x'),y:index(refs,'y')},x:null,y:null,version};}
 function paint(ctx,rack,drag){const p={x:ctx.anchor.x+rack.x-drag.originX,y:ctx.anchor.y+rack.y-drag.originY},svg=document.querySelector('.rafex-drag-scene-v248 .rafex-scene-content-v248')||document.getElementById('m2LayoutSvg');if(!svg)return;const matches=['x','y'].filter(axis=>ctx[axis]&&Math.abs(p[axis]-ctx[axis].value)<.01);if(!matches.length){clear();return;}if(!guide?.isConnected||guide.parentNode!==svg){clear();guide=document.createElementNS(ns,'g');guide.setAttribute('data-rafex-alignment-v249','');guide.setAttribute('pointer-events','none');svg.append(guide);}guide.innerHTML=matches.map(axis=>{const ref=ctx[axis].ref;return axis==='x'?'<line x1="'+p.x+'" x2="'+p.x+'" y1="'+Math.min(p.y,ref.y)+'" y2="'+Math.max(p.y,ref.y)+'"/>':'<line y1="'+p.y+'" y2="'+p.y+'" x1="'+Math.min(p.x,ref.x)+'" x2="'+Math.max(p.x,ref.x)+'"/>';}).join('');}
 const apply=m2ApplyLiveRackDrag;
 m2ApplyLiveRackDrag=function(svg,drag,clientX,clientY){
  if(window.rafexAlignmentEnabledV256===false){clear();return apply.apply(this,arguments);}if(!drag||m2LayoutState.drag!==drag||!Number.isFinite(clientX+clientY))return apply.apply(this,arguments);
  const rack=m2LayoutState.racks.find(r=>Number(r.id)===Number(drag.id));if(!rack)return apply.apply(this,arguments);const ctx=context(drag,rack),matrix=svg.getScreenCTM();if(!ctx.anchor||!matrix)return apply.apply(this,arguments);const scale=Math.max(.000001,Math.sqrt(Math.abs(matrix.a*matrix.d-matrix.b*matrix.c))),point=m2SvgPoint({clientX,clientY}),raw={dx:point.x-drag.dx-drag.originX,dy:point.y-drag.dy-drag.originY},p={x:ctx.anchor.x+raw.dx,y:ctx.anchor.y+raw.dy};
  const x=nearest(ctx.index.x,p,'x',scale,ctx.x),y=nearest(ctx.index.y,p,'y',scale,ctx.y),valid=(dx,dy)=>{if(drag.selectionGroup||drag.groupMembers?.length>1)return m2GroupTranslationValid(ctx.origins,dx,dy);return m2RackInsideArea(rack,drag.originX+dx,drag.originY+dy,rack.angle)&&!m2RackOverlaps(rack,drag.originX+dx,drag.originY+dy,rack.angle);};
  const snap=choose(raw,x,y,valid);ctx.x=snap.x;ctx.y=snap.y;const target=new DOMPoint(drag.originX+drag.dx+snap.dx,drag.originY+drag.dy+snap.dy).matrixTransform(matrix),result=apply.call(this,svg,drag,target.x,target.y);if(m2LayoutState.drag===drag)paint(ctx,rack,drag);else clear();return result;
 };
 const finish=m2FinishRetainedDragV107;m2FinishRetainedDragV107=function(){try{return finish.apply(this,arguments);}finally{clear();}};
 for(const name of ['pointerup','pointercancel','lostpointercapture'])document.addEventListener(name,clear,true);window.addEventListener('blur',clear);window.addEventListener('resize',()=>{version++;clear();});
 window.rafexAlignmentV249={clear,buildIndex:refs=>({x:index(refs,'x'),y:index(refs,'y')}),nearest,choose};window.rafexFootCenterAlignmentV334={points,clear};
})();

