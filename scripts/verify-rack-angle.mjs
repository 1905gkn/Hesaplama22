import assert from 'node:assert/strict';
import {turnRack,intersects} from './rack-angle.mjs';
import {layoutSnapshot} from '../client/layout-3d-data.mjs';
const rack={id:9,x:15,y:60,w:100,h:20,angle:0,layoutView:'b2b-top',rafexSystem:'b2b',widthMm:2500,depthMm:500,bays:1,levels:3};
const pivot={x:15,y:70};
const close=(a,b)=>assert(Math.abs(a-b)<1e-7);
for(const angle of [45,90,-25.125,180,360,-90,12.4]){
 const moved={...rack,...turnRack(rack,pivot,angle)},rad=angle*Math.PI/180;
 close(moved.x+50-50*Math.cos(rad),pivot.x);
 close(moved.y+10-50*Math.sin(rad),pivot.y);
 const restored=turnRack(moved,pivot,-angle);
 close(restored.x,rack.x);close(restored.y,rack.y);close(restored.angle,0);
 const second=turnRack({...rack,x:115},pivot,angle);
 close(Math.hypot(second.x-moved.x,second.y-moved.y),100);
 const snapshot=layoutSnapshot({scale:.04,racks:[moved]});
 close(snapshot.racks[0].angle,-moved.angle*Math.PI/180);
}
const base={cx:0,cy:0,hw:50,hh:10,rad:Math.PI/4};
assert(!intersects(base,{...base,cx:0,cy:30}));
assert(intersects(base,{...base,cx:0,cy:27}));
assert(!intersects({...base,rad:0},{...base,rad:0,cx:100}));
console.log('PASS pivot, negative and fractional angles, joined spacing, 3D, contact');
