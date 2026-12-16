import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {runtime as historyPaint} from './patch-history-open-v271.mjs';
import {nearestRackCenter,obstacleEdgeDistance,obstacleRectDistance} from './large-layout-render.mjs';

const source = fs.readFileSync(new URL('./large-layout-render.mjs', import.meta.url), 'utf8');
const start = source.indexOf('const m2EditingIndex={');
const end = source.indexOf('function m2PerfBuildSpatialTable(){', start);
assert(start >= 0 && end > start);
const racks = Array.from({ length: 1216 }, (_, id) => ({
  id: id + 1, x: id % 32 * 32, y: Math.floor(id / 32) * 20, w: 12, h: 8, angle: 0
}));
const centers=racks.map(rack=>({id:rack.id,x:rack.x+rack.w/2,y:rack.y+rack.h/2})).sort((a,b)=>a.x-b.x);
const distance=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2;
for(const point of centers.filter((_,i)=>i%19===0)){
  const expected=centers.filter(other=>other!==point).sort((a,b)=>distance(a,point)-distance(b,point)||a.id-b.id)[0];
  assert.equal(nearestRackCenter(centers,point),expected);
}
const offset=[{id:2,x:10,y:12},{id:3,x:20,y:0}];
assert.equal(nearestRackCenter(offset,{id:1,x:0,y:0}),offset[0],'Nearest comparison includes diagonal centers');
assert.equal(nearestRackCenter([offset[0]],offset[0]),null,'A rack never measures to itself');
const origin={x:0,y:0},right={x:1,y:0};
assert.equal(obstacleRectDistance(origin,right,{x:12,y:-2,w:8,h:4}),12,'Measure to the front edge of a rack');
assert.equal(obstacleRectDistance(origin,right,{x:12,y:3,w:8,h:4}),Infinity,'Ignore an obstacle outside the measurement line');
const tilted=obstacleRectDistance(origin,right,{x:12,y:-2,w:8,h:4,angle:45});
assert(Math.abs(tilted-(16-2*Math.SQRT2))<1e-8,'Use the real rotated edge');
assert.equal(obstacleEdgeDistance(origin,right,{x:6,y:-2},{x:10,y:2}),8,'Intersect a diagonal CAD wall');
assert.equal(obstacleEdgeDistance(origin,right,{x:3,y:0},{x:6,y:0}),3,'Measure to the start of a wall along the ray');
assert.equal(obstacleEdgeDistance(origin,right,{x:-5,y:-2},{x:-5,y:2}),Infinity,'Ignore a wall behind the selected block');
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
