// Run after the legacy transforms, before extracting the editor bundle.
export function ensureOutputConsistency(html) {
  function replace(start, replacement, until) {
    const pos=html.indexOf(start);
    const end=until ? html.indexOf(until,pos+start.length) : pos+start.length;
    if(pos<0 || html.indexOf(start,pos+1)>=0 || end<pos) throw Error('Output anchor: '+start);
    html=html.slice(0,pos)+replacement+html.slice(end);
  }

  // The inventory revision already skips idle/selection renders. Never veto a
  // real change with a second, incomplete list of fields (e.g. MR modules).
  replace("var inventoryPending=0,lastInventorySignature='';","var inventoryPending=0;\n  ","let previousInventoryInputs=null");
  replace("    previousInventoryInputs=m2InventoryInputs();previousInventoryHost=host;","","    var sections,warnings=new Set();");
  replace("    lastInventorySignature=signature;","");
  replace("    cleanup();return true;\n  }\n  function schedule(force){if(inventoryPending)",
    "    cleanup();previousInventoryInputs=inputs;previousInventoryHost=host;return true;\n  }\n  function schedule(force){if(inventoryPending)");

  // One fresh plan per output area. A mutable layout and a matching viewport
  // cannot identify a particular version of the drawing.
  replace('window.rafexPlanCacheV258=new WeakMap();','');
  replace('window.rafexPlanCacheV258=null;','');
  replace('(()=>{const clone=rafexPdfLayoutCloneV140;rafexPdfLayoutCloneV140=function(source,margin){const cache=window.rafexPlanCacheV258,',
    `function checkOutputPlan(source,copy){
      if(source?.id!=='m2LayoutSvg'||window.__rafexOutputSharedOnly578||!window.__rafexManualOutputBuild)return copy;
      const ids=new Set(m2LayoutState.racks.map(r=>String(r.id)));
      const drawn=copy.querySelectorAll('[data-rack]');
      if(drawn.length!==m2LayoutState.racks.length||Array.from(drawn).some(el=>!ids.delete(el.getAttribute('data-rack'))||el.hasAttribute('data-rack-viewport-body'))||ids.size){
        throw Error('Plandaki raflar yerleşimle eşleşmiyor. Alanı yeniden açıp çıktıyı tekrar oluşturun.');
      }
      return copy;
    }
    (()=>{const clone=rafexPdfLayoutCloneV140;rafexPdfLayoutCloneV140=function(source,margin){
      return checkOutputPlan(source,clone.apply(this,arguments));
    `, '};})();');
  replace('if (!force && pending.rafexCaptureLanguage439===captureLanguage) return pending;',
    'if (!force && pending.captureSignature===signature) return pending;');
  replace('task.rafexCaptureLanguage439=captureLanguage;', 'task.captureSignature=signature;');

  // The corporate output pass already awaits the selected sections. The old
  // front/side renderer otherwise starts extra B2B WebGL jobs even for MR.
  replace('async function ensureReportViews() {', `async function ensureReportViews() {
    if(window.__rafexManualOutputBuild && (document.getElementById('m2ReportType')?.value || 'corporate')==='corporate'
      && typeof window.rafexRenderSelectedB2BSections==='function')return;`);

  // Manual builds have a synchronous report DOM. Complete the three repairs
  // in registration order before rebuilding section cards, never on a later area.
  replace('setTimeout(postReport,0);setTimeout(postReport,120);',
    'if(window.__rafexManualOutputBuild)postReport();else{setTimeout(postReport,0);setTimeout(postReport,120);}');
  replace('const r=prev.apply(this,arguments);scheduleRepair();return r',
    'const r=prev.apply(this,arguments);if(window.__rafexManualOutputBuild)repairMekikReport();else scheduleRepair();return r');
  replace('const out=prev.apply(this,arguments);schedule();return out};wrap.__rafexMekikSlotV7',
    'const out=prev.apply(this,arguments);if(window.__rafexManualOutputBuild)repair();else schedule();return out};wrap.__rafexMekikSlotV7');
  replace('await wait(options.sections===false?64:400);','await wait(0);');
  replace('function copyPdfUprightPaint(){',
    `function copyPdfUprightPaint(){
    if(!document.querySelector(':is(#m2CorporatePreview,#m2CorporatePrint,#m2CorporatePrintArea) .m2-corporate-floor svg:not([data-rafex-live-snapshot])'))return;`);
  replace('if (previewPending.has(key)) {','while (previewPending.has(key)) {');
  // Never print a previous successful DOM after cancellation or failed validation.
  replace("status('Teknik çıktı güncel.');return;", "status('Teknik çıktı güncel.');return true;");
  replace("target.scrollIntoView({block:'start'});\n    }catch(error){",
    "target.scrollIntoView({block:'start'});return true;\n    }catch(error){");
  replace("          await window.rafexCreateFreeDrawingOutput();\n          const preview=",
    "          if(!await window.rafexCreateFreeDrawingOutput())return;\n          const preview=");
  replace("      function m2PrintA4Report() {","      async function m2PrintA4Report() {");
  replace('        m2RenderA4Report();\n        document.getElementById("m2A4PrintSheet")',
    `        if(document.querySelector('.m2-report-panel[data-rafex-manual-output="1"]')){
          if(!await window.rafexCreateFreeDrawingOutput())return;
        }else m2RenderA4Report();
        document.getElementById("m2A4PrintSheet")`);
  // The 12s idle timer removes the corporate print DOM. Hold through both
  // animation frames and the native dialog, releasing even after early returns.
  replace('      async function m2PrintCorporateReport(){',
    `      async function m2PrintCorporateReport(){
        const releaseOutput=window.rafexHoldPdfGateV89?.();let cleanup;
        try{`);
  replace('let cleaned=false; const cleanup=()=>{if(cleaned)return;cleaned=true;document.documentElement.classList.remove', 'let cleaned=false; cleanup=()=>{if(cleaned)return;cleaned=true;document.documentElement.classList.remove');
  replace('requestAnimationFrame(()=>requestAnimationFrame(()=>window.print()));\n      }\n      const m2LayoutRuntimeCache',
    `await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
        if(print.isConnected)window.print();else cleanup();
        }catch(error){cleanup?.();throw error;}finally{releaseOutput?.();}
      }
      const m2LayoutRuntimeCache`);
  return html;
}
