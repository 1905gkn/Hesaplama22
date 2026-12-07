import {transformMrConnectors596} from './mr-connector-contact-v596.mjs';
import {transformViewerSource as collectionOnly584} from './collection-only-v584.mjs';
import {transformViewerSource as sectionDimensions591} from './section-dimensions-language-v591.mjs';
import {transformViewerSource593} from './galvanized-finish-v593.mjs';
import {transformAccessoryFinishes} from './b2b-accessory-finishes.mjs';
import {transformViewerSource as manualPalletWeightSource} from './manual-pallet-weight-v398.mjs';
import {transformViewerSource as katWireSource} from './kat-wire-v392.mjs';
import {transformViewerSource as elevatedAccessoryLabels} from './elevated-accessory-labels-v390.mjs';
import {transformViewerSource as accessoryLabelPosition} from './accessory-label-position-v389.mjs';
import {transformViewerSource as collectionAccessorySource} from './collection-accessory-isolation-v387.mjs';
import {transformViewerSource as accessoryFloorsSource} from './accessory-floors-v385.mjs';
import {transformViewerSource as accessoryLabelsSource} from './accessory-labels-v384.mjs';
import {transformViewerSource} from './b2b-level-limit-v378.mjs';
import fs from 'node:fs';
import {build} from 'esbuild';
import * as THREE from 'three';
import vm from 'node:vm';
import {createHash} from 'node:crypto';
const root=process.cwd();
fs.copyFileSync('assets/kat-teli.glb','dist/kat-teli.glb');
fs.copyFileSync('assets/report-pallet.png','dist/report-pallet.png');
const vendor=await build({stdin:{contents:"export * from 'three';",resolveDir:root},bundle:true,format:'iife',globalName:'RafexThree',minify:true,target:'es2022',write:false});
fs.writeFileSync('dist/rafex-three.js',vendor.outputFiles[0].contents);
const versionHash=createHash('sha256').update(vendor.outputFiles[0].contents);
const shim=Object.keys(THREE).map(key=>'export const '+key+'=globalThis.RafexThree.'+key+';').join('\n');
const plugin={name:'one-three-instance',setup(b){b.onResolve({filter:/^three$/},()=>({path:'three',namespace:'shared-three'}));b.onLoad({filter:/.*/,namespace:'shared-three'},()=>({contents:shim,loader:'js'}));}};
let source=fs.readFileSync('dist/server/index.js','utf8');
for(const [entry,file,constant] of [
 ['dist/b2b-viewer.patched.entry.js','b2b-viewer.js','B2B_VIEWER_BASE64'],
 ['client/mr-viewer.entry.js','mr-viewer.js','MR_VIEWER_BASE64'],
 ['client/konsol-viewer.entry.js','konsol-viewer.js','KONSOL_VIEWER_BASE64'],
 ['client/mekik-front-viewer.entry.js','mekik-front-viewer.js','RAFEX_MEKIK_FRONT_VIEWER_BASE64'],
 ['client/drive-in-viewer.entry.js','drive-in-viewer.js','DRIVE_IN_VIEWER_BASE64']]){
  if(file==='b2b-viewer.js')fs.writeFileSync(entry,katWireSource(elevatedAccessoryLabels(accessoryLabelPosition(collectionAccessorySource(accessoryFloorsSource(accessoryLabelsSource(transformViewerSource(fs.readFileSync(entry,'utf8')))))))));
  if(file==='b2b-viewer.js')fs.writeFileSync(entry,manualPalletWeightSource(fs.readFileSync(entry,'utf8')));
  if(file==='b2b-viewer.js')fs.writeFileSync(entry,collectionOnly584(fs.readFileSync(entry,'utf8')));
  if(file==='b2b-viewer.js'||file==='mr-viewer.js'){
    const localized=sectionDimensions591(fs.readFileSync(entry,'utf8'),file==='b2b-viewer.js'?'b2b':'mr');
    if(file==='mr-viewer.js'){fs.mkdirSync('dist',{recursive:true});fs.writeFileSync('dist/mr-viewer.patched.entry.js',localized);}else fs.writeFileSync(entry,localized);
  }
  if(file==='konsol-viewer.js')fs.writeFileSync(entry,fs.readFileSync(entry,'utf8').replaceAll('globalThis.__rafexKonsolLoadType || next.loadType','next.loadType || globalThis.__rafexKonsolLoadType').replace('const visualUprightHeight = visualTopArmSupport + visualTopExtension;','const visualUprightHeight = Math.max(o.height, visualTopArmSupport);'));
  const selected591=file==='mr-viewer.js'?'dist/mr-viewer.patched.entry.js':entry;
  const input596=fs.readFileSync(selected591,'utf8');
  const prepared=file==='b2b-viewer.js'?transformAccessoryFinishes(input596):file==='mr-viewer.js'?transformMrConnectors596(input596)
    .replace('bounded(config.firstTraverse, 200, 0, 5000)', 'String(config.firstTraverse).trim() === "0" ? 0 : bounded(config.firstTraverse, 100, 0, 5000)')
    .replace('bounded(config.levelGap, 1000, 100, 5000)', 'bounded(config.levelGap, 500, 100, 5000)')
    .replace('bounded(config.depth, 800, 300, 2500)', 'bounded(config.depth, 500, 300, 2500)'):input596;
  const source593=transformViewerSource593(prepared,file.replace('-viewer.js',''));
  const input591={stdin:{contents:source593,resolveDir:root+(selected591.startsWith('dist/')&&file!=='mr-viewer.js'?'/dist':'/client'),sourcefile:file}};
  const result=await build({absWorkingDir:root,...input591,bundle:true,format:'iife',minify:true,target:'es2022',write:false,plugins:[plugin]});
  const code=result.outputFiles[0].text;new vm.Script(code);
  versionHash.update(code);
  if(code.includes('Multiple instances of Three.js'))throw Error('Three was still bundled: '+file);
  fs.writeFileSync('dist/'+file,code);
  const re=new RegExp('(const '+constant+' = ["\x27])([A-Za-z0-9+/=]+)(["\x27])');
  if(!re.test(source))throw Error('Viewer constant missing: '+constant);
  source=source.replace(re,(_,a,b,c)=>a+Buffer.from(code).toString('base64')+c);
}
const match=source.match(/const\s+HTML_BASE64\s*=\s*(["'])([A-Za-z0-9+/=]+)\1/);
let html=Buffer.from(match[2],'base64').toString();
const version=versionHash.digest('hex').slice(0,16);
html=html.replace(/\/(b2b|mr|konsol|mekik-front|drive-in)-viewer\.js(?:\?[^"'\s<>]*)?/g,'/$1-viewer.js?v='+version);
const first=html.indexOf('<script');html=html.slice(0,first)+'<script src="/rafex-three.js?v='+version+'"></script>'+html.slice(first);
source=source.replace(match[0],match[0].replace(match[2],Buffer.from(html).toString('base64')));
const route='    if (path === "/b2b-viewer.js")';
if(!source.includes(route))throw Error('Vendor route anchor missing');
source=source.replace(route,'    if(path === "/rafex-three.js") return new Response(Uint8Array.from(atob(RAFEX_SHARED_THREE_BASE64),c=>c.charCodeAt(0)),{headers:{"content-type":"text/javascript","cache-control":"public, max-age=31536000, immutable"}});\n'+route);
source='const RAFEX_SHARED_THREE_BASE64 = "'+Buffer.from(vendor.outputFiles[0].contents).toString('base64')+'";\n'+source;
fs.writeFileSync('dist/server/index.js',source);
console.log('PASS: five viewers use one shared Three.js instance; bundle syntax checked.');
