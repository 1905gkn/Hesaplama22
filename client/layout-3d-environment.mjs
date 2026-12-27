export function gridOutsideWalls(vertices,loops){
 if(!loops.length)return Array.from(vertices);const out=[],inside=p=>loops.some(r=>{let hit=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const a=r[i],b=r[j];if((a.z>p.z)!==(b.z>p.z)&&p.x<(b.x-a.x)*(p.z-a.z)/(b.z-a.z)+a.x)hit=!hit;}return hit;});
 for(let i=0;i<vertices.length;i+=6){const ax=vertices[i],ay=vertices[i+1],az=vertices[i+2],dx=vertices[i+3]-ax,dz=vertices[i+5]-az,cuts=[0,1];for(const ring of loops)for(let j=0;j<ring.length;j++){const a=ring[j],b=ring[(j+1)%ring.length],ex=b.x-a.x,ez=b.z-a.z,det=dx*ez-dz*ex;if(Math.abs(det)<1e-9)continue;const t=((a.x-ax)*ez-(a.z-az)*ex)/det,u=((a.x-ax)*dz-(a.z-az)*dx)/det;if(t>0&&t<1&&u>=0&&u<=1)cuts.push(t);}cuts.sort((a,b)=>a-b);for(let j=1;j<cuts.length;j++){const a=cuts[j-1],b=cuts[j],m=(a+b)/2;if(b-a<1e-8||inside({x:ax+dx*m,z:az+dz*m}))continue;out.push(ax+dx*a,ay,az+dz*a,ax+dx*b,ay,az+dz*b);}}
 return out;
}
export function closedWallFloors(segments){
 const epsilon=1e-7,vertices=new Map(),neighbors=new Map(),edges=new Set(),visited=new Set(),loops=[];
 const key=p=>Math.round(p.x/epsilon)+':'+Math.round(p.z/epsilon);
 const points=new Map(segments.flatMap(({a,b})=>[[key(a),a],[key(b),b]]));
 function connect(a,b){
  const u=key(a),v=key(b),edge=[u,v].sort().join('|');
  if(u===v||edges.has(edge))return;
  edges.add(edge);
  if(!vertices.has(u))vertices.set(u,a);
  if(!vertices.has(v))vertices.set(v,b);
  if(!neighbors.has(u))neighbors.set(u,[]);
  if(!neighbors.has(v))neighbors.set(v,[]);
  neighbors.get(u).push(v);neighbors.get(v).push(u);
 }
 // Split shared walls where a partition ends in the middle of a segment.
 for(const {a,b} of segments){
  const dx=b.x-a.x,dz=b.z-a.z,length=Math.hypot(dx,dz);
  if(length<epsilon)continue;
  const cuts=[[0,a],[length,b]];
  for(const p of points.values()){
   const x=p.x-a.x,z=p.z-a.z,along=(x*dx+z*dz)/length;
   if(along>epsilon&&along<length-epsilon&&Math.abs(x*dz-z*dx)<epsilon*length)cuts.push([along,p]);
  }
  cuts.sort((u,v)=>u[0]-v[0]);
  for(let i=1;i<cuts.length;i++)connect(cuts[i-1][1],cuts[i][1]);
 }
 // Remove open tails before tracing the bounded faces.
 const tails=[...neighbors.keys()].filter(v=>neighbors.get(v).length===1);
 for(const u of tails){
  const adjacent=neighbors.get(u);
  if(adjacent?.length!==1)continue;
  const [v]=adjacent,list=neighbors.get(v);
  neighbors.delete(u);list.splice(list.indexOf(u),1);
  if(list.length===1)tails.push(v);
 }
 for(const [u,list] of neighbors){
  const a=vertices.get(u),angle=v=>{const b=vertices.get(v);return Math.atan2(b.z-a.z,b.x-a.x);};
  list.sort((v,w)=>angle(v)-angle(w));
 }
 // Each directed edge borders one face. Keep positive-area faces and discard the exterior.
 for(const [start,list] of neighbors)for(const next of list){
  const ring=[];
  let u=start,v=next,edge=u+'|'+v;
  while(!visited.has(edge)){
   visited.add(edge);ring.push(vertices.get(u));
   const adjacent=neighbors.get(v),w=adjacent[(adjacent.indexOf(u)+adjacent.length-1)%adjacent.length];
   u=v;v=w;edge=u+'|'+v;
  }
  if(ring.length<3)continue;
  const origin=ring[0],area=ring.reduce((sum,p,i)=>{
   const q=ring[(i+1)%ring.length];
   return sum+(p.x-origin.x)*(q.z-origin.z)-(q.x-origin.x)*(p.z-origin.z);
  },0);
  if(area>epsilon*epsilon)loops.push(ring);
 }
 return loops;
}
const positive=(n,f)=>Number(n)>0?Number(n):f;
export function planWallSegments(state){
 const out=[],seen=new Set();const add=(a,b)=>{if(!a||!b||![a.x,a.y,b.x,b.y].every(v=>Number.isFinite(Number(v)))||Math.hypot(b.x-a.x,b.y-a.y)<1e-8)return;const first=[Number(a.x),Number(a.y)],last=[Number(b.x),Number(b.y)],key=[first.join(':'),last.join(':')].sort().join('|');if(seen.has(key))return;seen.add(key);out.push({a:{x:first[0],y:first[1]},b:{x:last[0],y:last[1]}})};
 const path=(p,closed,breaks=[])=>{for(let i=0;i<(closed?p.length:p.length-1);i++)if(!breaks.includes(i))add(p[i],p[(i+1)%p.length])};path(state.points||[],state.closed,state.pathBreaks||[]);for(const e of state.cadElements||[])if(e.type==='wall')path(e.points||[],e.closed);return out;
}
// Keep plan graphics separate from collidable and countable equipment.
function floorMarkSnapshot(symbols,unit){
 const marks=[];
 for(const s of symbols){
  if(!['person','mark-rect','mark-circle','mark-arrow'].includes(s.type))continue;
  const width=Number(s.w)*unit,depth=Number(s.h)*unit,x=Number(s.x)*unit+width/2,z=Number(s.y)*unit+depth/2;
  if(![x,z,width,depth].every(Number.isFinite)||width<0||depth<0||!(width+depth))continue;
  const stroke=Math.max(.5,Math.min(12,Number(s.stroke)||2));
  const mark={type:s.type,x,z,width,depth,angle:-(Number(s.angle)||0)*Math.PI/180,
   color:/^#[0-9a-f]{6}$/i.test(s.color)?s.color:'#d34b23',stroke:stroke*unit};
  if(s.type==='mark-arrow'){
   mark.ax=Number(s.ax)||0;mark.ay=Number(s.ay)||0;
   mark.bx=Number(s.bx??1);mark.by=Number(s.by??1);
   mark.head=Math.min(Math.hypot(width,depth)*.28,Math.max(5,stroke*3+3)*unit);
  }else if(!width||!depth)continue;
  marks.push(mark);
 }
 return marks;
}

export function environmentSnapshot(state,symbols){
 const authoritative=Array.isArray(symbols)||Array.isArray(state.symbols);symbols=Array.isArray(symbols)?symbols:Array.isArray(state.symbols)?state.symbols:[];
 const unit=1/(positive(state.scale,.04)*1000),segments=planWallSegments(state),all=symbols.filter(s=>['column','door','uaks','uakz','barrier'].includes(s.type)).slice(),represented=new Set(all.filter(s=>s.cadElement).map(s=>JSON.stringify([s.cadElement.type,s.cadElement.points])));
 for(const e of state.cadElements||[]){if(authoritative&&e.type==='column')continue;if(!['column','door'].includes(e.type)||represented.has(JSON.stringify([e.type,e.points]))||!e.points?.length)continue;const xs=e.points.map(p=>Number(p.x)),ys=e.points.map(p=>Number(p.y));all.push({id:e.id,type:e.type,x:Math.min(...xs),y:Math.min(...ys),w:Math.max(...xs)-Math.min(...xs),h:Math.max(...ys)-Math.min(...ys)});}
 const worldSegments=segments.map(s=>({a:{x:s.a.x*unit,z:s.a.y*unit},b:{x:s.b.x*unit,z:s.b.y*unit}}));
 return {floorMarks:floorMarkSnapshot(symbols,unit),floorLoops:closedWallFloors(worldSegments),wallless:!segments.length,wallSegments:segments.map(s=>({a:{x:s.a.x*unit,z:s.a.y*unit},b:{x:s.b.x*unit,z:s.b.y*unit}})),symbols:all.map(s=>{
 const out={id:s.id,type:s.type,x:(Number(s.x)+Number(s.w)/2)*unit,z:(Number(s.y)+Number(s.h)/2)*unit,width:positive(s.widthMm,Math.max(1,Number(s.w))*unit*1000)/1000,depth:positive(s.depthMm,Math.max(1,Number(s.h))*unit*1000)/1000,angle:-(Number(s.angle)||0)*Math.PI/180,ral:s.ral||'1007'};
 if(s.type==="door")out.height=positive(s.heightMm,1000)/1000;
 if(['uaks','uakz'].includes(s.type)&&s.rackId!=null){
  const rack=(state.racks||[]).find(r=>String(r.id)===String(s.rackId));
  if(rack&&Number.isFinite(Number(s.localX))&&Number.isFinite(Number(s.localY))){
   const a=(Number(rack.angle)||0)*Math.PI/180,c=Math.cos(a),sn=Math.sin(a),sideX=Number(s.localX)<0?1:-1,sideY=Number(s.localY)<0?1:-1,half=positive(rack.footType,90)*positive(state.scale,.04)/2,lx=Number(s.localX)+sideX*half,ly=Number(s.localY)+sideY*half;
   out.x=(Number(rack.x)+Number(rack.w)/2+lx*c-ly*sn)*unit;out.z=(Number(rack.y)+Number(rack.h)/2+lx*sn+ly*c)*unit;out.angle=-a+(sideY>0?Math.PI:0);
  }
 }return out;
 })}
}
export function rackVisualTop(r){
 const special=(r.frameHeights||[]).flatMap(row=>[Number(row.left)/1000,Number(row.right)/1000]).filter(Number.isFinite);
 const loads=r.system==='mr'?[]:r.system==='konsol'?r.floors.map(y=>y+r.productHeight+.12):r.floors.map((y,i)=>y+r.palletHeights[i]);
 return Math.max(r.height,...special,...loads);
}
export function environmentParts(data){
 const out=[],box=(kind,x,y,z,w,h,d,ry=0)=>{if([x,y,z,w,h,d,ry].every(Number.isFinite)&&w>0&&h>0&&d>0)out.push({kind,x,y,z,w,h,d,ry});};
 const symbols=data.symbols||[],points=data.points||[],thickness=.12,wallHeight=positive(data.wallHeight,1);
 let area=0;for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length];area+=a.x*b.z-b.x*a.z;}
 const segments=data.wallSegments||points.flatMap((a,i)=>{const j=(i+1)%points.length;return (j===0&&!data.closed)||data.breaks.includes(i)?[]:[{a,b:points[j]}]});
 if(!data.wallless)for(const {a,b} of segments){
  const dx=b.x-a.x,dz=b.z-a.z,length=Math.hypot(dx,dz);if(length<.001)continue;
  const ux=dx/length,uz=dz/length,sign=area>=0?1:-1,nx=sign*uz,nz=-sign*ux,cuts=[];
  for(const door of symbols.filter(s=>s.type==='door')){
   const offsetX=door.x-a.x,offsetZ=door.z-a.z,position=offsetX*ux+offsetZ*uz,distance=Math.abs(offsetX*uz-offsetZ*ux),alignment=Math.abs(Math.cos(door.angle)*ux-Math.sin(door.angle)*uz);
   if(distance>door.depth/2+.15||alignment<.95)continue;const half=door.width/2;if(position+half<=0||position-half>=length)continue;cuts.push([Math.max(0,position-half),Math.min(length,position+half)]);
  }
  let cursor=0;const wall=(start,end)=>{if(end-start<.01)return;const t=(start+end)/2;box('wall',a.x+t*ux+nx*thickness/2,wallHeight/2,a.z+t*uz+nz*thickness/2,end-start,wallHeight,thickness,-Math.atan2(dz,dx));};
  for(const [start,end] of cuts.sort((a,b)=>a[0]-b[0])){if(start>cursor)wall(cursor,start);cursor=Math.max(cursor,end);}wall(cursor,length);
 }
 for(const s of symbols){
  if(s.type==='column'){box('column',s.x,wallHeight/2,s.z,s.width,wallHeight,s.depth,s.angle);continue;}
  if(s.type!=='door')continue;
  const height=positive(s.height,1),leafHeight=Math.max(.05,height-.1),c=Math.cos(s.angle),sn=Math.sin(s.angle),post=.05,position=x=>[s.x+x*c,s.z-x*sn];
  for(const side of [-1,1]){const [x,z]=position(side*(s.width-post)/2);box('door',x,height/2,z,post,height,Math.max(.07,s.depth),s.angle);}
  box('door',s.x,height-.03,s.z,s.width,.06,Math.max(.07,s.depth),s.angle);
  // A half-open cutaway leaf makes the door location legible at the wall height.
  const width=Math.max(.1,s.width-2*post),hinge=position(-s.width/2+post),angle=s.angle-Math.PI/4;
  box('doorLeaf',hinge[0]+Math.cos(angle)*width/2,leafHeight/2,hinge[1]-Math.sin(angle)*width/2,width,leafHeight,.025,angle);
 }
 return out;
}

export function updateEnvironmentHeight(group,dummy,height){
 for(const mesh of group.children){
  if(!['wall','column'].includes(mesh.userData.environmentKind))continue;
  mesh.userData.environmentParts.forEach((p,i)=>{
   p.h=height;p.y=height/2;
   dummy.position.set(p.x,p.y,p.z);
   dummy.rotation.set(0,p.ry,0);
   dummy.scale.set(p.w,p.h,p.d);
   dummy.updateMatrix();
   mesh.setMatrixAt(i,dummy.matrix);
  });
  mesh.instanceMatrix.needsUpdate=true;
  mesh.computeBoundingSphere();
  mesh.computeBoundingBox();
 }
}
