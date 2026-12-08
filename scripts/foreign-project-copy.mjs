import fs from 'node:fs';
import {pathToFileURL} from 'node:url';

export function installForeignProjectCopy(){
  let source=null;
  const apply=m2ApplyProjectRecord;
  m2ApplyProjectRecord=window.m2ApplyProjectRecord=function(project,asCopy){
    const result=apply.apply(this,arguments);
    const activated=value=>{
      if(value!==false){
        const records=[...(typeof projects==='undefined'?[]:projects),...(typeof m2ProjectRecords==='undefined'?[]:m2ProjectRecords)];
        const owner=project?.created_by??records.find(p=>Number(p.id)===Number(project?.id))?.created_by;
        source=asCopy?null:{owner,uuid:window.rafexProjectIdentityV133?.uuid};
      }
      return value;
    };
    return result&&typeof result.then==='function'?result.then(activated):activated(result);
  };
  window.rafexForeignProjectCopyRequired=function(){
    const owner=Number(source?.owner),user=Number(typeof me==='undefined'?0:me?.id);
    return owner>0&&user>0&&owner!==user&&source.uuid===window.rafexProjectIdentityV133?.uuid;
  };
}

export function transform(html){
  if(html.includes('data-foreign-project-copy'))return html;
  const before='const independentV133=arguments[0]===true;';
  if(!html.includes(before))throw Error('Project save hook missing');
  html=html.replace(before,'const foreignCopy=window.rafexForeignProjectCopyRequired?.()===true; const independentV133=arguments[0]===true||foreignCopy;');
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
