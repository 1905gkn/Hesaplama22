import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const html=fs.readFileSync(process.argv[2]||'dist/index.html','utf8');
const start=html.indexOf('function m2GroupTranslationValid(origins,dx,dy)');
const end=html.indexOf('function m2ApplyGroupTranslation(',start);
assert(start>=0&&end>start);
const members=Array.from({length:120},(_,i)=>({
  rack:{id:i+1,angle:0},origin:{x:(i%12)*10,y:Math.floor(i/12)*10}
}));
const ctx={members,ids:new Set(members.map(m=>m.rack.id)),bounds:new Map()};
const rackById=new Map(members.map(m=>[m.rack.id,m.rack]));
const obstacle={id:201,x:130,y:0};
rackById.set(obstacle.id,obstacle);
let gridReads=0,wallReads=0,blocked=false;
const walls=[],table={cellSize:200,rackById,grid:{
  get(key){gridReads++;return key==='0:0'?rackById.keys():[];}
}};
const sandbox={
  m2GroupMotionContextV105:()=>ctx,
  m2PerfWallGeometryTable(){wallReads++;return {segments:walls};},
  m2PerfBuildSpatialTable:()=>table,
  m2RackInsideArea(r,x,y,angle,segments){
    assert.equal(segments,walls);
    return x>=0&&y>=0;
  },
  m2RackOverlapsBlockingSymbol:r=>blocked&&r.id===120,
  m2RackBounds:(r,x=r.x,y=r.y)=>({left:x,top:y,right:x+10,bottom:y+10})
};
vm.runInNewContext(html.slice(start,end),sandbox);
const valid=(dx,dy)=>sandbox.m2GroupTranslationValid(members,dx,dy);
assert(valid(10,0),'touching a stationary neighbour is allowed');
assert.equal(wallReads,1);
assert.equal(gridReads,1,'one lookup for a shared cell');
assert(!valid(11,0),'stationary rack overlap');
assert(!valid(-1,0),'wall crossing');
blocked=true;
assert(!valid(0,0),'symbol obstruction');
blocked=false;
assert(valid(0,0),'no stale validation from a previous motion');
assert.equal(wallReads,5);
console.log('PASS dense motion: shared cells, wall snapshot, contact, obstruction and next move.');
