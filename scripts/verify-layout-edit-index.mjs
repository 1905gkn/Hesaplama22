import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {runtime as historyPaint} from './patch-history-open-v271.mjs';

const source = fs.readFileSync(new URL('./large-layout-render.mjs', import.meta.url), 'utf8');
const start = source.indexOf('const m2EditingIndex={');
const end = source.indexOf('function m2PerfBuildSpatialTable(){', start);
assert(start >= 0 && end > start);
const racks = Array.from({ length: 1216 }, (_, id) => ({
  id: id + 1, x: id % 32 * 32, y: Math.floor(id / 32) * 20, w: 12, h: 8, angle: 0
}));
let geometryReads = 0;
const context = vm.createContext({
  m2LayoutState: { racks }, m2LayoutSymbols: [],
  m2PerfSpatialTable: { grid: new Map(), rackById: new Map(), cellSize: 120 },
  m2PerfDistanceIndex: { cellSize: 50 },
  m2RackVisualSideOverhang: () => 0,
  m2PerfRackGeometryKey: rack => [rack.x, rack.y, rack.w, rack.h, rack.angle].join('|'),
  m2PerfDistanceCellKey: (x, y) => x + ':' + y,
  m2RackBounds(rack) {
    geometryReads++;
    return {
      left: rack.x, right: rack.x + rack.w, top: rack.y, bottom: rack.y + rack.h,
      cx: rack.x + rack.w / 2, cy: rack.y + rack.h / 2
    };
  },
  m2GapBoundsV346: rack => ({ left: rack.x, right: rack.x + rack.w, top: rack.y, bottom: rack.y + rack.h })
});
vm.runInContext(source.slice(start, end) + ';globalThis.index=m2EditingIndex;', context);
context.m2SyncEditingIndex();
assert.equal(geometryReads, 1216);
assert.equal(context.index.distanceBounds.size, 1216);
const untouched = context.index.records.get(101).bounds;
const before = context.index.revision;
context.m2SyncEditingIndex();
assert.equal(geometryReads, 1216);
assert.equal(context.index.revision, before);

const moved = racks[0];
const oldBounds = context.index.distanceBounds.get(moved.id);
assert(context.index.distanceGrid.get('0:0').has(moved.id));
moved.x += 1975;
context.m2UpdateIndexedRack(moved);
assert.equal(geometryReads, 1217);
assert.notEqual(context.index.distanceBounds.get(moved.id), oldBounds);
assert.equal(context.index.records.get(101).bounds, untouched);
assert(!context.index.distanceGrid.get('0:0')?.has(moved.id));
assert(context.index.distanceGrid.get('39:0').has(moved.id));

racks.splice(0, 1);
context.m2SyncEditingIndex();
assert.equal(geometryReads, 1217);
assert(!context.index.distanceGrid.get('39:0')?.has(moved.id));
assert(!context.index.distanceBounds.has(moved.id));
assert.equal(context.index.distanceBounds.size, 1215);
console.log('PASS: 1,216 indexed racks, zero unchanged bounds rebuilt, one rack recalculated after movement, removed rack evicted.');
const profileRack=racks[10],beforeProfile=context.index.revision;
profileRack.footProfile='HR127.105.2,0';
assert.equal(context.m2UpdateIndexedRack(profileRack),true);
assert.equal(context.index.revision,beforeProfile+1,'Changing only the upright profile invalidates alignment geometry');
profileRack.rackDetail={views:{top:{sequence:[{kind:'feet',y:0,length:1200}]}}};
assert.equal(context.m2UpdateIndexedRack(profileRack),true);
assert.equal(context.index.revision,beforeProfile+2,'Replacing the plan snapshot invalidates cached foot centers');

const lookupStart = source.indexOf('function m2EditingIndexReady(racks){');
const lookupEnd = source.indexOf('function m2IndexedGapCandidates(bounds,racks){', lookupStart);
assert(lookupStart >= 0 && lookupEnd > lookupStart);
vm.runInContext(source.slice(lookupStart, lookupEnd), context);
const filter = racks.filter, find = racks.find;
racks.filter = racks.find = () => { throw Error('Selection scanned the full layout'); };
assert.equal(context.m2IndexedRackByExactId(101), racks[99]);
assert.deepEqual(Array.from(context.m2IndexedRacksForIds(new Set([1100, 101])), rack => rack.id), [101, 1100]);
racks.filter = filter; racks.find = find;
racks[99] = { ...racks[99], x: 888 };
assert.equal(context.m2IndexedRackByExactId(101).x, 888, 'Same-length replacement still resolves the current rack');
console.log('PASS: single and multi-selection use indexed lookup, maintain drawing order and resolve replacement records.');

const built = process.argv[2] || 'dist/index.html';
if (fs.existsSync(built)) {
  const html = fs.readFileSync(built, 'utf8');
  const first = html.indexOf('function m2IndexedViewportEntries(bounds){');
  const last = html.indexOf('function m2PerfCollisionCandidates(', first);
  assert(first >= 0 && last > first);
  context.m2SyncEditingIndex();
  vm.runInContext(html.slice(first, last), context);
  const rack = racks[1], gap = context.index.records.get(rack.id).gap;
  const readsBefore = geometryReads;
  const row = Array.from(context.m2IndexedGapCandidates(gap, racks, 'right'));
  const column = Array.from(context.m2IndexedGapCandidates(gap, racks, 'top'));
  const intersects = (a, b, low, high) => a[low] <= b[high] && a[high] >= b[low];
  for (const other of racks) {
    const box = context.index.records.get(other.id).gap;
    if (intersects(gap, box, 'top', 'bottom')) assert(row.includes(other));
    if (intersects(gap, box, 'left', 'right')) assert(column.includes(other));
  }
  assert(row.length < racks.length / 4 && column.length < racks.length / 4);
  assert.equal(context.m2IndexedGapBounds(rack), gap);
  assert.equal(context.m2IndexedRackBounds(rack), context.index.records.get(rack.id).bounds);
  const entries = context.m2IndexedViewportEntries(gap);
  assert(entries.some(entry => entry.rack === rack));
  assert(entries.length < racks.length / 4);
  assert.equal(geometryReads, readsBefore);
  assert.equal(context.m2IndexedGapCandidates(gap, racks.slice(), 'right').length, racks.length);
  const moving = racks.at(-1), peer = racks.at(-2);
  const origin = {x:moving.x,y:moving.y};
  context.m2LayoutState.drag = {id:peer.id,groupMembers:[peer,moving]};
  moving.y = rack.y;
  assert(context.m2IndexedGapCandidates(gap,racks,'right').includes(moving),'A moving peer entering the lane must be considered');
  assert.equal(context.m2IndexedRackBounds(rack),context.index.records.get(rack.id).bounds);
  assert.equal(context.m2IndexedGapBounds(rack),gap);
  assert.equal(geometryReads,readsBefore,'No static geometry rebuild during drag');
  assert.equal(context.m2IndexedRackBounds(moving).top,moving.y);
  assert.equal(context.m2IndexedGapBounds(moving).top,moving.y);
  Object.assign(moving,origin);
  context.m2LayoutState.drag=null;
  const dragStart=html.indexOf('function m2PerfMovingGroupSeismicSvg(movingIds){');
  const frameStart=html.indexOf('function m2PerfRenderSingleRackDragFrame()',dragStart);
  const frame=html.slice(frameStart,html.indexOf('window.rafexFreeGroupDragV68=',frameStart));
  assert(dragStart>=0&&frameStart>dragStart);
  assert(frame.includes('m2PerfTranslateDragSymbols(')&&frame.indexOf('m2PerfTranslateDragSymbols(')<frame.indexOf('drag.rafexGuidePaintAt'));
  assert(!frame.includes('+m2PerfMovingGroupSeismicSvg'));
  const light={dataset:{seismicRacks:'1'},getAttribute:()=>''};
  const mesh={dataset:{attachmentRacks:'2'},getAttribute:()=>''};
  const tie={dataset:{attachmentRacks:'1,2'},getAttribute:()=>''};
  const line=()=>({setAttribute(k,v){this[k]=v;}});
  const lines=[line(),line()];
  const heavy={dataset:{seismicRacks:'2,3'},querySelectorAll:()=>lines};
  const guard={},barrier={},picked={},drag={},ids=new Set([1,2]);
  let queries=0;
  const scene=vm.createContext({
    $:()=>({querySelectorAll(){queries++;return [light,mesh,tie,heavy];}}),
    m2LayoutSymbols:[{type:'uakz',rackId:1,id:11},{type:'barrier',rackId:2,barrierScan:{},id:12},{type:'uaks',rackId:3,id:13}],
    m2PerfSymbolDomTable:new Map([['11',{node:guard}],['12',{node:barrier}],['13',{node:picked}]]),
    m2PerfTranslateEntry({node},x,y){node.position=[x,y];},
    m2IndexedRackById:id=>racks[id-1],
    m2SeismicEndpoints:([a,b])=>({a,b,c:a,d:b})
  });
  vm.runInContext(html.slice(dragStart,frameStart),scene);
  const baseX=rack.x;
  for(const dx of [10,20,0]){
    racks[1].x=baseX+dx;
    scene.m2PerfTranslateDragSymbols(drag,ids,dx,7);
    for(const node of [light,mesh,tie,guard,barrier])assert.deepEqual(node.position,[dx,7]);
    assert(!picked.position);
    assert.equal(lines[0].x1,racks[1].x);
    assert.equal(lines[0].x2,racks[2].x);
  }
  assert.equal(queries,1);
  console.log('PASS: rigid accessories move every frame, partial braces keep the fixed end and DOM lookup runs once.');
  assert.match(html, /const pendingV148=true;/);
  assert.match(html, /data-rack-viewport-body=""/);
  console.log('PASS: aligned gap lanes and viewport use neighboring buckets, preserve candidates and reuse cached bounds.');
}

let paints = 0, catalogs = 0, finalRack, nextFrame = 0;
const frames = new Map();
const history = vm.createContext({
  window: null,
  m2LayoutRenderFrame: null,
  m2RenderLayout() { paints++; assert.equal(finalRack, 'active area'); },
  m2RenderSavedRackTypes() { catalogs++; },
  m2ApplyProjectRecord() {
    history.m2RenderLayout();
    history.m2RenderSavedRackTypes();
    return true;
  },
  requestAnimationFrame(fn) { frames.set(++nextFrame, fn); return nextFrame; },
  cancelAnimationFrame(id) { frames.delete(id); }
});
history.window = history;
vm.runInContext(historyPaint, history);
assert.equal(history.m2ApplyProjectRecord({}), true);
finalRack = 'active area';
history.m2RenderLayout();
history.m2RenderSavedRackTypes();
history.m2LayoutRenderFrame = history.requestAnimationFrame(() => history.m2RenderLayout());
assert.equal(paints, 0);
assert.equal(catalogs, 0);
while (frames.size) {
  const [id, fn] = frames.entries().next().value;
  frames.delete(id);
  fn();
}
assert.equal(paints, 1);
assert.equal(catalogs, 1);
console.log('PASS: project apply, active-area restoration and queued redraw produce one layout paint and one catalog paint.');
