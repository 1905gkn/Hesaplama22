import fs from 'node:fs';
export function transform(html){
 if(html.includes('data-free-area-length-input="v331"'))return html;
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
 let frame=0, bounds=null;
 function sync(){
   const page=document.getElementById('page'),drawing=m2LayoutState.mode==='draw';
   page?.classList.toggle('rafex-area-drawing-v331',drawing);
   if(!drawing||!m2CurrentDrawPoint()){
     bounds=null;
     page?.querySelector('.rafex-length-positioned')?.classList.remove('rafex-length-positioned');
   }
 }
 function track(event){
   if(m2LayoutState.mode!=='draw'||!event.target.closest?.('#m2LayoutSvg'))return;
   cancelAnimationFrame(frame);
   frame=requestAnimationFrame(()=>{
     const tools=document.querySelector('#page .area-tools > .m2-ortho-tools');
     if(m2LayoutState.mode!=='draw'||!m2CurrentDrawPoint()||!tools||tools.contains(document.activeElement))return;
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
   });
 }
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

