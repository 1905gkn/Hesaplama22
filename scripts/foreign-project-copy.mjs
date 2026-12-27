import fs from 'node:fs';
import {pathToFileURL} from 'node:url';

export function installForeignProjectCopy(){
  let source=null,busy=false;
  const identity=()=>window.rafexProjectIdentityV133;
  function target(){
    if(!source || source.identity!==identity() || !source.uuid || source.uuid!==identity()?.uuid ||
       document.querySelector('#nav button.active[data-page]')?.dataset.page!=='free' ||
       typeof me==='undefined' || me?.read_only || me?.role==='observer' || source.owner!==Number(me?.id) ||
       source.serial!==Number(identity()?.historySerialNo) || window.rafexCanEditProjectV134?.()===false)return null;
    return [source.id,source.serial,source.owner].every(n=>Number.isSafeInteger(n)&&n>0) &&
      Number.isSafeInteger(source.version)&&source.version>=0 ? source : null;
  }
  function sync(){
    const button=typeof document==='undefined'?null:document.getElementById?.('m2ProjectReviseButton');
    if(!button)return;
    const record=target();
    button.disabled=busy||!record;
    button.title=record?'Proje #'+record.serial+' kaydını güncelle':'Kendi projenizi Proje Geçmişi veya Kayıtlı Projeler bölümünden açın.';
  }
  const apply=m2ApplyProjectRecord;
  m2ApplyProjectRecord=window.m2ApplyProjectRecord=function(project,asCopy){
    const result=apply.apply(this,arguments);
    const activated=value=>{
      if(value!==false){
        const records=[...(typeof projects==='undefined'?[]:projects),...(typeof m2ProjectRecords==='undefined'?[]:m2ProjectRecords)];
        const full=records.find(p=>Number(p.id)===Number(project?.id)&&!p.__summary);
        source=asCopy?null:{owner:Number(project?.created_by??full?.created_by),uuid:identity()?.uuid,
          identity:identity(),id:Number(project?.id),serial:Number(project?.serial_no??full?.serial_no),
          version:project?.history_revision??full?.history_revision};
        sync();
      }
      return value;
    };
    return result&&typeof result.then==='function'?result.then(activated):activated(result);
  };
  window.rafexForeignProjectCopyRequired=function(){
    const owner=Number(source?.owner),user=Number(typeof me==='undefined'?0:me?.id);
    return owner>0&&user>0&&owner!==user&&source.uuid===window.rafexProjectIdentityV133?.uuid;
  };
  window.rafexHistorySave={
    sync,
    async run(mode,write){
      if(busy||window.rafexProjectSavingV133)return;
      const current=identity(), opened=source, revise=mode==='revise';
      const record=revise?target():null;
      if(revise&&!record){sync();return;}
      busy=true;
      const save=document.getElementById?.('m2ProjectSaveButton');
      if(save)save.disabled=true;
      sync();
      try{
        await window.rafexDraftsV241?.backup();
        if(current!==identity()||opened!==source||(revise&&record!==target()))return;
        return await write(mode,record);
      }finally{
        busy=false;
        if(save)save.disabled=false;
        sync();
      }
    },
    async persist(document,record){
      if(record&&record!==target())throw Error('Açık proje değişti. Revizyon iptal edildi.');
      const active=identity(), opened=source;
      const url=record?'/api/projects/'+record.id+'?serial='+record.serial+'&revision='+record.version:'/api/projects';
      const result=await req(url,{method:record?'PUT':'POST',body:JSON.stringify(document)});
      if(record&&(result?.id!==record.id||result.serialNo!==record.serial||result.historyRevision!==record.version+1))
        throw Error('Revizyon doğrulanamadı. Kaydı yeniden açın.');
      if(active!==identity()||source!==opened)return null;
      if(record)record.version=result.historyRevision;
      else source=null;
      return result;
    }
  };
  sync();
}

export function transform(html){
  if(html.includes('data-foreign-project-copy'))return html;
  const before='const independentV133=arguments[0]===true;';
  if(!html.includes(before))throw Error('Project save hook missing');
  html=html.replace(before,'const foreignCopy=window.rafexForeignProjectCopyRequired?.()===true; const independentV133=arguments[0]===true||foreignCopy;');
  function change(from,to){
    if(!html.includes(from))throw Error('History revision anchor missing: '+from);
    html=html.replace(from,()=>to);
  }
  change('async function m2SaveProject() {\n        await window.rafexDraftsV241?.backup();',`async function m2SaveProject() {
        return window.rafexHistorySave.run(arguments[0],m2WriteProject);
      }
      async function m2WriteProject(mode,revisionTarget) {`);
  change('if(commonLayoutSaveV106&&!independentV133&&window.rafexSaveDrawingCatalogV158)',
    'if(commonLayoutSaveV106&&!independentV133&&!revisionTarget&&window.rafexSaveDrawingCatalogV158)');
  change('const result = await req("/api/projects", { method: "POST", body: JSON.stringify(documentV133) });',
    'const result=await window.rafexHistorySave.persist(documentV133,revisionTarget);if(!result)return;');
  change("result.serialNo+' · '+projectName+' kaydedildi.'","result.serialNo+' · '+projectName+(revisionTarget?' revize edildi.':' yeni kayıt olarak kaydedildi.')");
  change("['m2SaveRackButton','m2ProjectSaveButton']","['m2SaveRackButton','m2ProjectSaveButton','m2ProjectReviseButton']");
  change('id="m2ProjectSaveButton" onclick="m2SaveProject()">Projeyi Kaydet</button>',
    `id="m2ProjectSaveButton" title="Yeni numara ile ayrı bir kayıt oluştur" onclick="m2SaveProject()">Projeyi Kaydet</button><button type="button" class="m2-project-save" id="m2ProjectReviseButton" disabled onclick="m2SaveProject('revise')">Revize Et</button>`);
  const gate="const page=document.getElementById('page'),isCommon=common();";
  change(gate,gate+"window.rafexHistorySave?.sync();");
  change('</head>',`<style>
    .m2-project-save-box>div:first-child{flex-wrap:wrap;align-items:stretch}
    #m2ProjectSaveButton,#m2ProjectReviseButton{order:-1;white-space:nowrap;margin-left:0}
    #page #m2ProjectReviseButton{background:#fff;color:#214f3b;border:1px solid #214f3b}
    #page #m2ProjectReviseButton:disabled{background:#f1f4f2;color:#64756c;border-color:#cbd5d0;cursor:not-allowed}
    #page #m2ProjectReviseButton:enabled:hover{background:#e6f2ec}
  </style></head>`);
  const saved='if(independentV133){window.rafexOpenIndependentV133(documentV133);';
  if(!html.includes(saved))throw Error('Independent project activation hook missing');
  html=html.replace(saved,saved+'if(foreignCopy)window.rafexProjectSavedV156?.(result,documentV133);');
  const end=html.lastIndexOf('</body>');
  if(end<0)throw Error('Project runtime body missing');
  return html.slice(0,end)+`<script data-foreign-project-copy>(${installForeignProjectCopy.toString()})();</script>`+html.slice(end);
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const file=process.argv[2]||'dist/index.html';
  fs.writeFileSync(file,transform(fs.readFileSync(file,'utf8')));
}
