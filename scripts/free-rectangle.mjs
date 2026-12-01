import fs from 'node:fs';
import vm from 'node:vm';

export function transform(html){
 if(html.includes('data-free-rectangle'))return html;
 const button=/<button\b[^>]*\bid=["']m2FreeButton["'][^>]*>[\s\S]*?<\/button>/;
 if(!button.test(html))throw Error('Free drawing button missing');
 html=html.replace(button,match=>match+'<button type="button" id="m2FreeRectangle" aria-pressed="false">Dikdörtgen Çiz</button>');
 const runtime=`(()=>{
 const getButton=()=>document.getElementById('m2FreeRectangle');
 const dialog=document.getElementById('m2FreeRectangleDialog'),form=dialog.querySelector('form');
 let armed=false,anchor=null;
 const arm=value=>{armed=value;const button=getButton();button?.setAttribute('aria-pressed',String(value));button?.classList.toggle('active',value);};
 document.addEventListener('click',event=>{
  if(!event.target.closest?.('#m2FreeRectangle'))return;
  if(armed){arm(false);return;}
  if(m2LayoutState.mode==='draw')m2PauseFreeArea();
  arm(true);$('m2FloorStatus').textContent='Dikdörtgenin sol üst köşesini çizimde tıkla.';
 });
 window.addEventListener('pointerdown',event=>{
  if(!armed||event.button!==0||getButton()?.contains(event.target))return;
  const svg=$('m2LayoutSvg');
  if(!svg||!svg.contains(event.target)){arm(false);return;}
  const point=m2SvgPoint(event);
  if(!point)return;
  event.preventDefault();event.stopImmediatePropagation();
  anchor=point;arm(false);form.reset();dialog.showModal();
 },true);
 window.addEventListener('keydown',e=>{if(e.key==='Escape'&&armed)arm(false);});
 form.addEventListener('submit',event=>{
  if(event.submitter?.value==='cancel')return;
  event.preventDefault();
  if(!anchor||!form.reportValidity())return;
  const width=form.elements.namedItem('width').valueAsNumber,height=form.elements.namedItem('height').valueAsNumber;
  const state=m2LayoutState,scale=state.scale;
  if(![width,height,scale].every(value=>Number.isFinite(value)&&value>0))return;
  m2PushUndo('Dikdörtgen çiz');
  const {x,y}=anchor,points=state.points,first=points[0],last=points.at(-1);
  if(state.closed&&points.length>2&&Math.hypot(first.x-last.x,first.y-last.y)>.001)points.push({...first});
  const hasWalls=points.length>0;
  state.pathBreaks ||= [];
  if(hasWalls&&!state.pathBreaks.includes(points.length-1))state.pathBreaks.push(points.length-1);
  points.push({x,y},{x:x+width*scale,y},{x:x+width*scale,y:y+height*scale},{x,y:y+height*scale});
  if(hasWalls)points.push({x,y});
  Object.assign(state,{mode:'idle',closed:!hasWalls,openFinished:hasWalls,areaEditMode:false,freeWallStartV509:false,drawFromIndex:null,branchSourceIndex:null,hover:null});
  state.edgeDimensions ||= [];
  state.edgeDimensions.length=points.length;
  $('m2FloorStatus').textContent=fmt(width)+' × '+fmt(height)+' mm dikdörtgen çizildi.';
  dialog.close();m2RenderLayout();
 });
 dialog.addEventListener('close',()=>{anchor=null;});
})();`;
 new vm.Script(runtime);
 const end=html.lastIndexOf('</body>');
 if(end<0)throw Error('Free rectangle body missing');
 return html.slice(0,end)+'<dialog id="m2FreeRectangleDialog" aria-labelledby="m2FreeRectangleTitle"><form method="dialog"><h3 id="m2FreeRectangleTitle">Dikdörtgen ölçüleri</h3><p><label>En (mm) <input name="width" type="number" required min="1" step="1" autofocus></label></p><p><label>Boy (mm) <input name="height" type="number" required min="1" step="1"></label></p><button value="cancel" formnovalidate>Vazgeç</button> <button value="draw">Çiz</button></form></dialog><script data-free-rectangle>'+runtime+'</script>'+html.slice(end);
}

if(/[\\/]free-rectangle\.mjs$/.test(process.argv[1]||''))for(const file of ['dist/index.html','dist/server/index.js']){
 if(!fs.existsSync(file))continue;
 const source=fs.readFileSync(file,'utf8');
 if(file.endsWith('.html'))fs.writeFileSync(file,transform(source));
 else {
  const match=source.match(/const\s+HTML_BASE64\s*=\s*(["'])([A-Za-z0-9+/=]+)\1/);
  if(!match)throw Error('Free rectangle HTML missing');
  fs.writeFileSync(file,source.replace(match[2],Buffer.from(transform(Buffer.from(match[2],'base64').toString())).toString('base64')));
 }
}

