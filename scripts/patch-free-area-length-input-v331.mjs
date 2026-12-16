import fs from 'node:fs';
export function measuredWallInput(html){
 if(html.includes('function m2RememberMeasuredWallDirection('))return html;
 const replace=(old,next)=>{
   if(!html.includes(old))throw Error('Measured wall input anchor missing: '+old.slice(0,90));
   html=html.replace(old,()=>next);
 };
 replace('        m2LayoutKeyHandler = (event) => {',`        m2LayoutKeyHandler = (event) => {
          if (event.key === "Enter" && !event.defaultPrevented && m2LayoutState.mode === "draw" && svg.getClientRects().length &&
              $("m2SegmentLength")?.value && !event.target?.closest?.("input, textarea, select, button, a, summary, [contenteditable]")) {
            m2HandleSegmentLengthKey(event);return;
          }`);
 replace('const input = $("m2SegmentLength"); if (input) { event.preventDefault(); input.value = event.key; input.focus({ preventScroll: true }); }',
   'const input = $("m2SegmentLength"); if (input) { window.rafexShowSegmentLengthV331?.(); input.focus({ preventScroll: true }); if(document.activeElement===input){event.preventDefault();input.value=event.key;} }');
 replace('m2LayoutState.hover = m2SnapOrtho(point); window.rafexDrawHoverV260();',
   'm2LayoutState.hover = m2SnapOrtho(point); m2RememberMeasuredWallDirection(m2LayoutState.hover); window.rafexDrawHoverV260();');
 replace('      function m2HandleSegmentLengthKey(event) {',`      let m2MeasuredWallDirection=null;
      function m2RememberMeasuredWallDirection(point) {
        const start=m2CurrentDrawPoint();
        if(!start||!point)return;
        const dx=point.x-start.x,dy=point.y-start.y,distance=Math.hypot(dx,dy);
        if(distance>1e-8)m2MeasuredWallDirection={state:m2LayoutState,start,dx:dx/distance,dy:dy/distance};
      }
      function m2HandleSegmentLengthKey(event) {`);
 replace('if (event.key !== "Enter" || event.isComposing) return;',
   'if (event.key !== "Enter" || event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return;');
 replace('        if (!input?.value || !input.checkValidity()) { input?.focus({ preventScroll: true }); return; }',
   '        if (!input?.value || !input.checkValidity()) { $("m2FloorStatus").textContent="Geçerli bir çizgi uzunluğu gir."; input?.focus({ preventScroll: true }); return; }');
 replace('        m2InsertFreePoint({ x: last.x + dx * length, y: last.y + dy * length });',
   '        m2InsertFreePoint({ x: last.x + dx * length, y: last.y + dy * length });\n        m2MeasuredWallDirection={state:m2LayoutState,start:m2CurrentDrawPoint(),dx,dy};');
 const start=html.indexOf('        const last = m2CurrentDrawPoint(), hover = m2LayoutState.hover;',html.indexOf('      function m2CommitMeasuredFromHover()'));
 const end=html.indexOf('\n      }',start);
 if(start<0||end<0)throw Error('Measured wall direction missing');
 html=html.slice(0,start)+`        const start=m2CurrentDrawPoint();
        if(!start){$("m2FloorStatus").textContent="Önce duvarın başlangıç noktasını çizimde tıkla.";return;}
        m2RememberMeasuredWallDirection(m2LayoutState.hover);
        const direction=m2MeasuredWallDirection;
        if(direction?.state!==m2LayoutState||direction.start!==start){
          $("m2FloorStatus").textContent="Çizgi yönünü fareyle göster veya yön düğmelerinden birine bas.";return;
        }
        m2AddMeasuredSegment(direction.dx,direction.dy);`+html.slice(end);
 return html;
}
export function transform(html){
 if(html.includes('data-free-area-length-input="v331"'))return html;
 html=measuredWallInput(html);
 const addition=`<style data-free-area-length-input="v331">
 #page#page .area-tools>.m2-ortho-tools{
   position:fixed!important;left:0;top:0;transform:translate3d(var(--length-x),var(--length-y),0);
   z-index:120;display:none!important;width:max-content!important;min-width:0!important;max-width:calc(100vw - 16px);
   margin:0!important;padding:6px!important;box-shadow:0 2px 10px #17392b26;gap:4px;
 }
 #page#page.rafex-area-drawing-v331 .area-tools>.m2-ortho-tools.rafex-length-positioned{display:flex!important}
 #page#page .m2-ortho-tools .input-field{width:112px!important;flex:none!important}
 #page#page #m2SegmentLength{width:100%!important;box-sizing:border-box!important}
 #page#page .m2-ortho-tools button{width:28px;height:32px}
 #page#page .m2-ortho-tools small{display:none}
 </style><script data-free-area-length-input="v331">(()=>{
 let frame=0, bounds=null,lastPointer=null;
 function sync(){
   const page=document.getElementById('page'),drawing=m2LayoutState.mode==='draw';
   page?.classList.toggle('rafex-area-drawing-v331',drawing);
   if(!drawing||!m2CurrentDrawPoint()){
     bounds=null;
     m2MeasuredWallDirection=null;
     if(!drawing)lastPointer=null;
     page?.querySelector('.rafex-length-positioned')?.classList.remove('rafex-length-positioned');
   }
 }
 function place(event){
     const tools=document.querySelector('#page .area-tools > .m2-ortho-tools');
     if(!event||m2LayoutState.mode!=='draw'||!m2CurrentDrawPoint()||!tools)return;
     tools.classList.add('rafex-length-positioned');
     const width=tools.offsetWidth,height=tools.offsetHeight;
     const y=event.clientY-height-14;
     // Hold the toolbar while the pointer crosses the gap to its field or buttons.
     if(event.type==='pointermove'&&bounds?.tools===tools&&
        event.clientX>=bounds.left&&event.clientX<=bounds.left+width&&
        event.clientY>=bounds.top-15&&event.clientY<=bounds.top+height+13)return;
     const left=Math.max(8,Math.min(event.clientX-width/2,innerWidth-width-8));
     const top=Math.max(8,Math.min(y<8?event.clientY+16:y,innerHeight-height-8));
     bounds={tools,left,top};
     tools.style.setProperty('--length-x',left+'px');
     tools.style.setProperty('--length-y',top+'px');
 }
 function track(event){
   if(m2LayoutState.mode!=='draw'||!event.target.closest?.('#m2LayoutSvg'))return;
   lastPointer={type:event.type,clientX:event.clientX,clientY:event.clientY};
   cancelAnimationFrame(frame);
   frame=requestAnimationFrame(()=>{
     if(!document.querySelector('#page .area-tools > .m2-ortho-tools')?.contains(document.activeElement))place(lastPointer);
   });
 }
 window.rafexShowSegmentLengthV331=()=>{
   const start=m2CurrentDrawPoint(),svg=document.getElementById('m2LayoutSvg');
   if(!start||!svg)return;
   const matrix=svg.getScreenCTM();
   const p=matrix?new DOMPoint(start.x,start.y).matrixTransform(matrix):svg.getBoundingClientRect();
   place(lastPointer||{clientX:p.x,clientY:p.y});
 };
 document.addEventListener('pointermove',track,{passive:true});
 window.addEventListener('pointerdown',track,{capture:true,passive:true});
 const render=m2RenderLayout;
 m2RenderLayout=window.m2RenderLayout=function(){sync();const result=render.apply(this,arguments);sync();return result;};
 sync();
})();</script>`;
 const end=html.lastIndexOf('</body>');if(end<0)throw Error('v331 body missing');return html.slice(0,end)+addition+html.slice(end);
}
if(process.argv[1]?.replaceAll('\\','/').endsWith('/patch-free-area-length-input-v331.mjs')){
 const f='dist/server/index.js',s=fs.readFileSync(f,'utf8'),m=s.match(/HTML_BASE64\s*=\s*["']([A-Za-z0-9+/=]+)/);if(!m)throw Error('v331 HTML missing');fs.writeFileSync(f,s.replace(m[1],Buffer.from(transform(Buffer.from(m[1],'base64').toString())).toString('base64')));console.log('v331: free-area numeric length entry is visible and focusable while drawing');
}

