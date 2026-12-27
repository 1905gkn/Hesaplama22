import * as THREE from 'three';

// Walking pedestrian, in a 100 x 100 sign. Cut the silhouette out of the
// background so the two colours never overlap, even at shallow camera angles.
function pedestrianSign(){
 const ring=(x,y,r,n)=>Array.from({length:n},(_,i)=>{
  const a=i*2*Math.PI/n;
  return new THREE.Vector2(x+r*Math.cos(a),y+r*Math.sin(a));
 });
 const disc=ring(50,50,50,48),head=ring(57,17,8,24);
 const body=[[44,27],[53,28],[57,31],[64,43],[77,49],[79,52],[77,56],[74,57],
  [59,50],[54,43],[51,55],[64,66],[69,84],[68,87],[64,89],[60,87],[55,72],
  [43,63],[39,74],[27,86],[23,86],[20,83],[20,79],[31,67],[36,50],[39,38],
  [31,43],[28,54],[25,56],[21,55],[20,52],[24,37],[27,35]]
  .map(([x,y])=>new THREE.Vector2(x,y));
 const points=[...disc,...head,...body];
 const faces=(outer,holes,vertices)=>THREE.ShapeUtils.triangulateShape(outer,holes)
  .flatMap(face=>face.map(i=>vertices[i]));
 return [faces(disc,[head,body],points),faces(head,[],head).concat(faces(body,[],body))];
}
let pedestrian;

// One flat, depth-tested draw for the entire plan. All coordinates are metres.
export function createFloorMarks(marks){
 if(!marks?.length)return null;
 const positions=[],colors=[],ink=new THREE.Color();
 for(const m of marks){
  const {width:w,depth:d,angle,x,z}=m;
  if(![w,d,angle,x,z].every(Number.isFinite))continue;
  const c=Math.cos(angle),s=Math.sin(angle);
  function vertex([u,v]){
   const dx=u-w/2,dz=v-d/2;
   positions.push(x+c*dx+s*dz,0,z-s*dx+c*dz);
   colors.push(ink.r,ink.g,ink.b);
  }
  function quad(a,b,e,f){vertex(a);vertex(b);vertex(e);vertex(e);vertex(f);vertex(a)}
  function line(u,v,t,r,thickness){
   const len=Math.hypot(t-u,r-v);
   if(!Number.isFinite(len)||!len)return;
   const a=(v-r)*thickness/(2*len),b=(t-u)*thickness/(2*len);
   quad([u+a,v+b],[t+a,r+b],[t-a,r-b],[u-a,v-b]);
  }
  function ellipse(u,v,rx,rz,stroke){
   const steps=64;
   const point=(i,pad)=>[u+Math.max(0,rx+pad)*Math.cos(i*2*Math.PI/steps),
                        v+Math.max(0,rz+pad)*Math.sin(i*2*Math.PI/steps)];
   for(let i=0;i<steps;i++){
    quad(point(i,stroke/2),point(i+1,stroke/2),point(i+1,-stroke/2),point(i,-stroke/2));
   }
  }
  const stroke=Math.min(m.stroke,Math.max(w,d)*.25);
  ink.set(m.color);
  switch(m.type){
   case 'mark-rect':
    for(const y of [0,d])line(-stroke/2,y,w+stroke/2,y,stroke);
    for(const t of [0,w])line(t,0,t,d,stroke);
    break;
   case 'mark-circle':ellipse(w/2,d/2,w/2,d/2,stroke);break;
   case 'mark-arrow':{
    const a=w*m.ax,b=d*m.ay,t=w*m.bx,r=d*m.by,dir=Math.atan2(r-b,t-a);
    line(a,b,t,r,stroke);
    for(const da of [-.48,.48])line(t,r,t-m.head*Math.cos(dir+da),r-m.head*Math.sin(dir+da),stroke);
    break;
   }
   case 'person':{
    pedestrian??=pedestrianSign();
    const scale=Math.max(1.1,Math.min(w,d))/100;
    for(const [i,points] of pedestrian.entries()){
     ink.set(i?'#ffffff':'#0755ad');
     for(const p of points)vertex([w/2+(p.x-50)*scale,d/2+(p.y-50)*scale]);
    }
    break;
   }
  }
 }
 if(!positions.length)return null;
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
 geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
 geometry.computeBoundingBox();
 const material=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide,toneMapped:false,
  polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
 const mesh=new THREE.Mesh(geometry,material);
 mesh.name='RafexFloorMarks';
 return mesh;
}
