import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

// Legacy transforms edit their inputs. Keep every build in a private directory,
// including the verification steps that read transformed sources.
const root = fs.realpathSync(fileURLToPath(new URL('../',import.meta.url)));
const temp = fs.mkdtempSync(path.join(root,'.rafex-build-'));
try {
  for(const name of ['.openai','api','assets','client','data','db','deploy','drizzle','scripts','worker',
    'package.json','package-lock.json','portal.html','vercel.json','README.md','RACK_DETAIL_CONTRACT.md','PROJECT_PRODUCTS_API.md','PDF_AUTO_LAYOUT.md']){
    const source = path.join(root,name);
    if(fs.existsSync(source))fs.cpSync(source,path.join(temp,name),{recursive:true,preserveTimestamps:true});
  }
  fs.symlinkSync(path.join(root,'node_modules'),path.join(temp,'node_modules'),process.platform==='win32'?'junction':'dir');
  for(const phase of ['vercel-git-build','vercel-post-build']){
    const result = spawnSync('bash',['scripts/'+phase+'.sh'],{cwd:temp,stdio:'inherit'});
    if(result.error)throw result.error;
    if(result.status!==0)throw Error(phase+' failed ('+(result.signal||result.status)+')');
  }
  const dist=path.join(root,'dist'),built=path.join(temp,'dist');
  if(!fs.existsSync(dist)) fs.renameSync(built,dist);
  else fs.cpSync(built,dist,{recursive:true});
} finally {
  if(path.dirname(temp)===root && path.basename(temp).startsWith('.rafex-build-') && fs.realpathSync(temp)===temp){
    fs.rmSync(temp,{recursive:true,force:true});
  }
}
