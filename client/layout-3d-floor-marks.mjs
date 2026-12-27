import * as THREE from 'three';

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
