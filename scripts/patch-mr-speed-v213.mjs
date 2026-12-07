import fs from 'node:fs';
export function viewerTransform(s){if(s.includes('mr-speed-v213'))return s;const rep=(a,b)=>{if(!s.includes(a))throw Error('MR anchor '+a);s=s.replace(a,()=>b)};
 const loader=s.match(/await Promise\.all\(\[([\w$]+)\("upright"/);if(!loader)throw Error('MR preload loader anchor');
 rep('window.RafexMRViewer={','window.RafexMRViewer={preload(){return Promise.all(['+loader[1]+'("upright"),'+loader[1]+'("traverse")]);},');
 const mount=s.match(/return ([\w$]+)\?\.destroy\(\),\1=new ([\w$]+)\(([\w$]+),([\w$]+)\),\1/);if(!mount)throw Error('MR mount anchor');const [,active,Viewer,canvas,options]=mount;
 rep(mount[0],'if('+active+'&&!'+active+'.destroyed&&'+active+'.canvas==='+canvas+'){if('+options+'?.config)'+active+'.setConfiguration('+options+'.config);return '+active+';}'+mount[0]);
 rep('this.renderer.shadowMap.enabled=!0','this.renderer.shadowMap.enabled=this.canvas.id!=="mrCanvas"');
 const signature=s.match(/this\.configSignature=([\w$]+);let ([\w$]+)=/);if(!signature)throw Error('MR configuration signature anchor');
 rep(signature[0],'this.configSignature='+signature[1]+';if(this.canvas.id==="mrCanvas"){const shadows=this.renderer.shadowMap;shadows.autoUpdate=false;if(shadows.enabled){shadows.needsUpdate=true;}else{requestAnimationFrame(()=>requestAnimationFrame(()=>{if(this.destroyed)return;shadows.enabled=true;shadows.needsUpdate=true;this.frameDirty=true;this.requestFrameV498?.();}));}}let '+signature[2]+'=');
 return s+'\n/* mr-speed-v213 */';
}
export function transform(html){if(html.includes('data-mr-speed="v213"'))return html;
 const start=html.indexOf('      function mrMountViewer(){'),end=html.indexOf('      function renderMR(){',start);if(start<0||end<0)throw Error('Mount anchor');
 html=html.slice(0,start)+`      function mrMountViewer(){
 const canvas=$('mrCanvas');if(!canvas)return;
 if(!canvas.__mrStatusV213){canvas.__mrStatusV213=true;canvas.addEventListener('mr-viewer-measure-edit',event=>window.mrOpenMeasureV12?.(event.detail?.key));for(const name of ['loading','model','error'])canvas.addEventListener('mr-viewer-'+name,event=>{if($('mrCanvas')!==canvas)return;const status=$('mrViewerStatus');if(status)status.textContent=name==='error'?(event.detail?.message||'MR modeli yüklenemedi.'):(event.detail?.label||'MR modeli')+(name==='model'?' · hazır':' yükleniyor…');});}
 if(!window.RafexMRViewer?.mount){if(canvas.__mrPendingV213)return;canvas.__mrPendingV213=true;if($('mrViewerStatus'))$('mrViewerStatus').textContent='MR 3D motoru hazırlanıyor…';Promise.resolve(window.rafexLoadViewerOnDemandV3?.('mr')).then(()=>{canvas.__mrPendingV213=false;if($('mrCanvas')===canvas&&window.RafexMRViewer?.mount)mrMountViewer();}).catch(error=>{canvas.__mrPendingV213=false;if($('mrCanvas')===canvas&&$('mrViewerStatus'))$('mrViewerStatus').textContent=error.message;});return;}
 try{mrViewerInstance=window.RafexMRViewer.mount(canvas,typeof mrConfigurationV2==='function'?{config:mrConfigurationV2()}:{model:'module'});}catch(error){if($('mrViewerStatus'))$('mrViewerStatus').textContent=error.message;}
 }
 window.rafexMrMountV213=mrMountViewer;
`+html.slice(end);
 const late=html.indexOf('      mrMountViewer=function(){'),lateEnd=html.indexOf('\n',late);if(late<0)throw Error('Final mount');html=html.slice(0,late)+'      mrMountViewer=window.rafexMrMountV213;'+html.slice(lateEnd);
 const product='<div class="m2-layout-products" id="m2LayoutProductList"><b>ÜRÜN LİSTESİ</b></div>';if(!html.includes(product))throw Error('Products');html=html.replace(product,'').replace('<div class="m2-report-panel">',product+'\n            <div class="m2-report-panel">');
 html=html.replaceAll('/mr-viewer.js?v=99d4f5ca8ee0f290','/mr-viewer.js?v=mr-startup-20261207b');
 const enqueue='    document.head.appendChild(script);';
 const viewerStart=html.indexOf('data-rafex-viewer-on-demand="v3"'),enqueueIndex=html.indexOf(enqueue,viewerStart);
 if(viewerStart<0||enqueueIndex<0)throw Error('MR request queue anchor');
 html=html.slice(0,enqueueIndex)+`    if(module==='mr'&&!document.querySelector('link[data-mr-cad-preload]')){
      for(const model of ['mr-ayak-top.glb','mr-zs-travers.glb']){
        const link=document.createElement('link');link.rel='preload';link.as='fetch';link.crossOrigin='anonymous';
        link.href='/'+model+'?v=mr-assembly-3';link.setAttribute('data-mr-cad-preload','');document.head.append(link);
      }
    }
`+html.slice(enqueueIndex);
 const ready='script.onload=()=>resolve(true);';const index=html.indexOf(ready,html.indexOf('data-rafex-viewer-on-demand="v3"'));if(index<0)throw Error('Loader');html=html.slice(0,index)+html.slice(index).replace(ready,'script.onload=()=>{if(module===\'mr\')window.RafexMRViewer?.preload?.().catch(()=>{});resolve(true);};');
 return html.replace('</head>','<meta data-mr-speed="v213">\n</head>');
}
if(process.argv[1]?.replaceAll('\\','/').endsWith('/patch-mr-speed-v213.mjs')){const file='dist/server/index.js',s=fs.readFileSync(file,'utf8'),m=s.match(/HTML_BASE64\s*=\s*["']([A-Za-z0-9+/=]+)/);if(!m)throw Error('Missing HTML');fs.writeFileSync(file,s.replace(m[1],Buffer.from(transform(Buffer.from(m[1],'base64').toString())).toString('base64')));const viewer='dist/mr-viewer.js';fs.writeFileSync(viewer,viewerTransform(fs.readFileSync(viewer,'utf8')));}
