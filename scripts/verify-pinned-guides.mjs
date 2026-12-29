import assert from 'node:assert/strict';
import vm from 'node:vm';
import {m2VisibleDistanceGuides} from './large-layout-render.mjs';

const mekik={id:901},b2b={id:902};
const pins=new Map([[901,{left:true,gap:true}],[902,{right:true}]]);
const render=vm.runInNewContext('('+m2VisibleDistanceGuides.toString()+')',{
  m2PinnedLayoutRacks:()=>[mekik,b2b].filter(r=>pins.has(r.id)),
  m2PinnedForRack:id=>pins.get(id),
  m2WallDistanceGuides:(r,p)=>r.id+(p?p.left?'L':'R':'*'),
  m2RackDistanceGuide:r=>r.id+'G',
  m2ColumnDistanceGuide:r=>r.id+'C'
});
assert.equal(render(b2b),'902*902G902C901L901G901C');
assert.equal(render({id:'901'}),'901*901G901C902R');
assert.equal(render(null),'901L901G901C902R');
pins.delete(902);
assert.equal(render(null),'901L901G901C');
pins.clear();
assert.equal(render(null),'');
console.log('Pinned guide regression checks passed');
