import fs from 'node:fs';
import {pathToFileURL} from 'node:url';

export function turnRack(r,p,degrees){
 const a=degrees*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
 const x=r.x+r.w/2-p.x,y=r.y+r.h/2-p.y;
 const angle=Math.round(((Number(r.angle)||0)+degrees)*1e6)/1e6;
 return {x:p.x+c*x-s*y-r.w/2,y:p.y+s*x+c*y-r.h/2,angle:Math.round((((angle%360)+360)%360)*1e6)/1e6};
}

// AABB is only the broad phase for an angled rack. Test both local axes
// of each footprint before treating empty space near its corners as occupied.
export function intersects(a,b){
 const dx=b.cx-a.cx,dy=b.cy-a.cy;
 for(const t of [a.rad,b.rad]){
  for(const phi of [t,t+Math.PI/2]){
   const extent=r=>Math.abs(Math.cos(phi-r.rad))*r.hw+Math.abs(Math.sin(phi-r.rad))*r.hh;
   if(Math.abs(dx*Math.cos(phi)+dy*Math.sin(phi))>=extent(a)+extent(b)-1e-8)return false;
  }
 }
 return true;
}

function install(turn){
 const byId=id=>document.getElementById(id);
 let armed=false,edit=null,down=null,frame=0;
 const button=()=>byId('m2AngleTool');
 const status=t=>{const n=byId('m2FloorStatus');if(n)n.textContent=t};
 const stop=e=>{e.preventDefault();e.stopImmediatePropagation()};
 function close(){
  cancelAnimationFrame(frame);frame=0;
  edit?.guide.remove();edit?.panel.remove();edit=null;armed=false;down=null;
  button()?.setAttribute('aria-pressed','false');
  byId('m2LayoutSvg')?.classList.remove('angle-picking');
 }
 function cancel(){close();status('Açı verme iptal edildi.')}
 function start(){
  const menu=button().closest('details');if(menu)menu.open=false;
  if(armed)return cancel();
  armed=true;button().setAttribute('aria-pressed','true');
  byId('m2LayoutSvg').classList.add('angle-picking');
  status('Blokta sabit kalacak noktaya tıklayın. Fareyle döndürün veya derece yazın. Esc ile vazgeçin.');
 }
 function preview(){
  frame=0;if(!edit)return;
  const {p,angle,shape,line,output}=edit;
  if(!Number.isFinite(angle))return;
  const rotation='rotate('+angle+' '+p.x+' '+p.y+')';
  shape.setAttribute('transform',rotation);line.setAttribute('transform',rotation);
  const value=String(angle).replace('.',',');
  if(!edit.typing){edit.input.value=value;edit.input.select()}
  output.textContent='Dönüş '+value+'° · Yeni açı '+Number((((edit.base+angle)%360+360)%360).toFixed(3))+'°';
 }
 function apply(){
  if(!edit)return;
  const {rows,p,angle,input,svg}=edit;
  if(!Number.isFinite(angle)){input.focus({preventScroll:true});return}
  const live=new Set(m2LayoutState.racks);
  if(!svg.isConnected||rows.some(({rack,origin})=>!live.has(rack)||['x','y','angle','w','h'].some(k=>rack[k]!==origin[k])))return cancel();
  if(angle%360===0)return close();
  const proposed=rows.map(({origin})=>turn(origin,p,angle));
  const ids=rows.map(o=>o.rack.id);
  const blocked=rows.some(({rack},i)=>{
   const {x,y,angle}=proposed[i];
   return !m2RackInsideArea(rack,x,y,angle)||m2RackOverlapsExcept(rack,x,y,angle,ids);
  });
  if(blocked){cancelAnimationFrame(frame);frame=0;edit.output.textContent='Çakışma var. Başka bir açı seçin.';return}
  m2PushUndo('Açı ver');
  rows.forEach(({rack},i)=>Object.assign(rack,proposed[i]));
  const selected=edit.rack.id;
  close();m2ClearMultiSelection();m2SelectedSymbolId=null;m2LayoutState.selected=selected;
  m2RenderLayout();status('Blok '+angle+'° döndürüldü.');
 }
 function pick(e,svg){
  const p=m2SvgPoint(e),id=e.target.closest('[data-rack]')?.dataset.rack;
  const racks=m2LayoutState.racks;
  const rack=racks.find(r=>String(r.id)===id)||racks.findLast(r=>m2RackContainsCanvasPoint(r,p));
  if(!rack){status('Sabit kalacak noktayı bir blok üzerinde seçin.');return}
  const rows=m2JoinedRackMembers(rack).map(r=>({rack:r,origin:{x:r.x,y:r.y,w:r.w,h:r.h,angle:r.angle}}));
  const guide=document.createElementNS(svg.namespaceURI,'g');
  guide.style.pointerEvents='none';
  guide.innerHTML='<path fill="#0e9366" fill-opacity=".27" stroke="#007954" stroke-width="2.5" vector-effect="non-scaling-stroke"/><line stroke="#007954" stroke-width="2" stroke-dasharray="5 3" vector-effect="non-scaling-stroke"/><circle fill="#c63422" stroke="white" stroke-width="2" vector-effect="non-scaling-stroke"/>';
  const [shape,line,pin]=guide.children;
  const pt=(r,u,v)=>m2RackLocalPoint(r,r.w*u/2,r.h*v/2);
  shape.setAttribute('d',rows.map(({rack:r})=>'M'+[pt(r,-1,-1),pt(r,1,-1),pt(r,1,1),pt(r,-1,1)].map(q=>q.x+','+q.y).join('L')+'Z').join(''));
  const left=pt(rack,-1,0),right=pt(rack,1,0);
  const dist=q=>Math.hypot(q.x-p.x,q.y-p.y);
  const tip=dist(left)>dist(right)?left:right;
  for(const [key,val] of Object.entries({x1:p.x,y1:p.y,x2:tip.x,y2:tip.y}))line.setAttribute(key,val);
  const mat=svg.getScreenCTM();
  pin.setAttribute('r',5/Math.hypot(mat.a,mat.b));pin.setAttribute('cx',p.x);pin.setAttribute('cy',p.y);
  svg.append(guide);
  const panel=document.createElement('form');panel.id='m2AnglePanel';
  panel.innerHTML='<div><label>Dönüş <input aria-label="Dönüş açısı" inputmode="decimal" autocomplete="off" value="0"> °</label><button type="submit">Uygula</button><button type="button" aria-label="Vazgeç">×</button></div><output></output><small>Fareyle yön verin · Enter onay · Esc iptal</small>';
  (svg.closest('dialog')||document.fullscreenElement||document.body).append(panel);
  const input=panel.querySelector('input');
  edit={screenX:e.clientX,screenY:e.clientY,rack,rows,p,svg,shape,line,guide,panel,input,output:panel.querySelector('output'),base:Number(rack.angle)||0,angle:0,ref:Math.atan2(tip.y-p.y,tip.x-p.x)};
  input.onfocus=()=>input.select();
  input.oninput=()=>{
   const str=input.value.trim().replace(',','.');
   edit.typing=true;
   edit.angle=/^[+-]?(?:\d+(?:\.\d{0,3})?|\.\d{1,3})$/.test(str)&&Math.abs(Number(str))<=360?Number(str):NaN;
   if(Number.isFinite(edit.angle))preview();else edit.output.textContent='−360 ile 360 arasında derece girin.';
  };
  panel.onsubmit=event=>{event.preventDefault();apply()};
  panel.querySelector('[type=button]').onclick=cancel;
  const resume=document.createElement('button');
  resume.type='button';resume.textContent='Fareyle çevir';
  resume.onclick=()=>{edit.typing=false;input.focus({preventScroll:true});input.select()};
  panel.querySelector('small').before(resume);
  preview();
  panel.style.left=Math.max(4,Math.min(innerWidth-panel.offsetWidth-6,e.clientX-panel.offsetWidth/2))+'px';
  if(e.clientY>panel.offsetHeight+60)panel.style.bottom=(innerHeight-e.clientY+52)+'px';
  else panel.style.top=Math.min(innerHeight-panel.offsetHeight-4,e.clientY+52)+'px';
  input.focus({preventScroll:true});input.select();
  status('Kırmızı nokta sabit. Sağa dönüş pozitif, sola dönüş negatif. Enter veya tıklamayla onaylayın.');
 }
 window.addEventListener('click',e=>{if(e.target.closest?.('#m2AngleTool')){stop(e);start()}},true);
 window.addEventListener('pointerdown',e=>{
  if(!armed||e.target.closest?.('#m2AngleTool'))return;
  if(edit?.panel.contains(e.target)){edit.typing=true;return}
  const svg=byId('m2LayoutSvg');
  if(!svg?.contains(e.target)){cancel();return}
  if(e.button!==0){cancel();return}
  stop(e);
  if(edit){apply();return}
  pick(e,svg);down={x:e.clientX,y:e.clientY};
 },true);
 window.addEventListener('pointermove',e=>{
  if(!edit||edit.panel.contains(e.target)||edit.typing)return;
  if(down&&Math.hypot(e.clientX-down.x,e.clientY-down.y)<5)return;
  const q=m2SvgPoint(e),{p,ref}=edit;
  const m=edit.svg.getScreenCTM();
  if(!m||Math.hypot(q.x-p.x,q.y-p.y)*Math.hypot(m.a,m.b)<9)return;
  const a=Math.atan2(q.y-p.y,q.x-p.x)-ref;
  edit.angle=Math.round(Math.atan2(Math.sin(a),Math.cos(a))*1800/Math.PI)/10;
  if(!frame)frame=requestAnimationFrame(preview);
  e.stopImmediatePropagation();
 },true);
 window.addEventListener('pointerup',e=>{
  if(edit&&down&&Math.hypot(e.clientX-down.x,e.clientY-down.y)>6){edit.typing=true;cancelAnimationFrame(frame);frame=0;edit.input.value=String(edit.angle).replace('.',',');edit.input.select();preview()}
  down=null;
 },true);
 window.addEventListener('keydown',e=>{
  if(!armed)return;
  if(e.key==='Escape'){stop(e);cancel();return}
  if(!edit)return;
  if(e.key==='Enter'&&e.target.tagName!=='BUTTON'){stop(e);apply();return}
  if(e.target===edit.input){
   e.stopImmediatePropagation();
  }
 },true);
 window.addEventListener('resize',()=>{if(armed)cancel()});
 window.addEventListener('scroll',()=>{
  if(!edit)return;
  const m=edit.svg.getScreenCTM();
  if(!m||!edit.svg.getClientRects().length)return cancel();
  const pivot=new DOMPoint(edit.p.x,edit.p.y).matrixTransform(m);
  if(Math.abs(pivot.y-edit.screenY)>2||Math.abs(pivot.x-edit.screenX)>2)cancel();
 },true);
}
export function transform(html){
 if(html.includes('id="m2AngleTool"'))return html;
 const token='<button type="button" onclick="m2RotateRack()">90° Döndür</button>';
 if(!html.includes(token))throw Error('Rotation button missing');
 html=html.replace(token,token+'<button type="button" id="m2AngleTool" aria-pressed="false">Açı Ver</button>');
 const old='const quarterTurn = Math.abs(angle % 180) === 90, overhang = m2RackVisualSideOverhang(rack), width = quarterTurn ? rack.h : rack.w + overhang * 2, height = quarterTurn ? rack.w + overhang * 2 : rack.h,';
 if(html.split(old).length!==3)throw Error('Unexpected rack bounds');
 html=html.replaceAll(old,`const oblique=angle%90!==0, quarterTurn=Math.abs(angle%180)===90, raw=rack.w+2*m2RackVisualSideOverhang(rack),
          c=oblique?Math.abs(Math.cos(angle*Math.PI/180)):0, sn=oblique?Math.abs(Math.sin(angle*Math.PI/180)):0,
          width=oblique?raw*c+rack.h*sn:quarterTurn?rack.h:raw, height=oblique?raw*sn+rack.h*c:quarterTurn?raw:rack.h,`);
 const where=html.indexOf('function m2RackBounds(');
 html=html.slice(0,where)+`function m2AngleContact(r,angle,a,o,b){
    if(!(angle%90||o.angle%90))return true;
    const box=(item,deg,bounds)=>({cx:bounds.cx,cy:bounds.cy,hw:item.w/2+m2RackVisualSideOverhang(item),hh:item.h/2,rad:(deg||0)*Math.PI/180});
    return (${intersects})(box(r,angle,a),box(o,o.angle,b));
  }
  `+html.slice(where);
 for(const name of ['m2RackOverlaps','m2RackOverlapsExcept']){
  const i=html.indexOf('function '+name+'('),j=html.indexOf('return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;',i);
  if(i<0||j<0||j-i>900)throw Error(name);
  const end=html.indexOf(';',j);
  html=html.slice(0,end)+' && m2AngleContact(rack,angle,a,other,b)'+html.slice(end);
 }
 const symbolTest='const overlaps=(a,b)=>a.left<b.right-eps&&a.right>b.left+eps&&a.top<b.bottom-eps&&a.bottom>b.top+eps;';
 const start=html.indexOf('function installSymbolSpace()');
 if(start<0||!html.slice(start).includes(symbolTest))throw Error('Symbol overlap check missing');
 html=html.slice(0,start)+html.slice(start)
  .replace(symbolTest,symbolTest.slice(0,-1)+'&&(!(a.obb||b.obb)||angleOverlap(a,b));')
  .replace('function rackBlocks(r,s){',`function angleOverlap(a,b){
   const box=p=>p.obb||{cx:(p.left+p.right)/2,cy:(p.top+p.bottom)/2,hw:(p.right-p.left)/2,hh:(p.bottom-p.top)/2,rad:0};
   return (${intersects})(box(a),box(b));
  }
  function rackBlocks(r,s){
   if(r.angle%90&&!throughTunnel(r,s)){
    const b=m2RackBounds(r);
    return [{...b,obb:{cx:b.cx,cy:b.cy,hw:r.w/2+m2RackVisualSideOverhang(r),hh:r.h/2,rad:r.angle*Math.PI/180}}];
   }`)
  .replace('return {left:Math.min(...p.map(p=>p.x)),right:Math.max(...p.map(p=>p.x)),top:Math.min(...p.map(p=>p.y)),bottom:Math.max(...p.map(p=>p.y))};',
    'return {left:Math.min(...p.map(p=>p.x)),right:Math.max(...p.map(p=>p.x)),top:Math.min(...p.map(p=>p.y)),bottom:Math.max(...p.map(p=>p.y)),obb:{cx:cx+(lo+hi)/2*Math.cos(rad),cy:cy+(lo+hi)/2*Math.sin(rad),hw:(hi-lo)/2,hh:r.h/2,rad}};');
 const css=`#m2AngleTool[aria-pressed=true]{background:#176347;color:white}.angle-picking,.angle-picking *{cursor:crosshair!important}
 #m2AnglePanel{position:fixed;z-index:2147483646;background:white;color:#163e32;box-shadow:0 4px 24px #1234;border:1px solid #abc9bb;border-radius:12px;padding:10px;font:14px Arial}
 #m2AnglePanel div{display:flex;align-items:center;gap:6px}#m2AnglePanel input{width:72px;padding:6px;height:34px;font-weight:bold}#m2AnglePanel button{padding:6px 10px;min-height:34px;background:#18513e;color:white;border-radius:7px}#m2AnglePanel output,#m2AnglePanel small{display:block;margin-top:6px}#m2AnglePanel output{font-weight:700;min-height:18px}#m2AnglePanel>button{margin-top:5px;background:#ecf4f1;color:#18513e;width:100%;min-height:26px;padding:4px}#m2AnglePanel small{color:#425e54}`;
 return html.replace('</head>','<style>'+css+'</style><script data-angle-tool>('+install+')('+turnRack+');</script></head>');
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const path=process.argv[2]||'dist/index.html';
 fs.writeFileSync(path,transform(fs.readFileSync(path,'utf8')));
}
