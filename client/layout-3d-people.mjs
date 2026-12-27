import * as THREE from 'three';

// One indexed model for all placed people. Model coordinates are millimetres,
// facing +Z with both soles on the floor, centred on the 2D symbol.
function workerGeometry(){
 const positions=[],colors=[],indices=[],ink=new THREE.Color();
 const navy=0x253955,cloth=0x324967,trim=0x172537,sole=0x171b22,leather=0x503b2e;
 const vest=0xff6418,tape=0xe3ece6,skin=0xb97950,helmet=0xffbd0d;
 function point(x,y,z){
  positions.push(x/1000,y/1000,z/1000);
  colors.push(ink.r,ink.g,ink.b);
  return positions.length/3-1;
 }
 // Each cross section is [height, centre X, centre Z, half width, half depth].
 function loft(color,sections,n=12,power=1,caps=true){
  ink.set(color);
  const start=positions.length/3;
  const curve=t=>Math.sign(t)*Math.abs(t)**power;
  for(const [y,x,z,w,d] of sections){
   for(let i=0;i<n;i++){
    const a=2*Math.PI*i/n;
    point(x+w*curve(Math.sin(a)),y,z+d*curve(Math.cos(a)));
   }
  }
  for(let j=1;j<sections.length;j++){
   const row=start+(j-1)*n;
   for(let i=0;i<n;i++){
    const a=row+i,b=row+(i+1)%n;
    indices.push(a,b,a+n,b,b+n,a+n);
   }
  }
  if(!caps)return;
  // Separate normals on flat end faces keep the curved sides smooth.
  for(const [j,sign] of [[0,-1],[sections.length-1,1]]){
   const [y,x,z]=sections[j],centre=point(x,y,z);
   for(let i=0;i<n;i++){
    const k=(start+j*n+i)*3;
    positions.push(positions[k],positions[k+1],positions[k+2]);
    colors.push(ink.r,ink.g,ink.b);
    const a=centre+1+i,b=centre+1+(i+1)%n;
    if(sign<0)indices.push(centre,b,a);else indices.push(centre,a,b);
   }
  }
 }
 function oval(color,x,y,z,w,h,d){
  loft(color,[-.98,-.65,0,.65,.98].map(t=>{
   const k=Math.sqrt(1-t*t);
   return [y+t*h,x,z,w*k,d*k];
  }),8);
 }
 for(const side of [-1,1]){
  const x=side*139,z=side*66,knee=side*107;
  loft(sole,[[0,x,z+48,65,143],[12,x,z+48,69,148],[34,x,z+48,69,148]],12,.62);
  loft(leather,[[32,x,z+48,68,147],[73,x,z+46,67,143],[92,x,z+38,62,127],
   [124,x,z,58,80],[177,x,z-5,59,69]],12,.7);
  loft(trim,[[142,x,z,66,76],[165,x,z,66,76]],10);
  loft(navy,[[154,x,z,65,72],[191,x,z,75,78],[228,x,z,65,73],
   [359,side*120,z*.8-16,73,88],[478,knee,z*.66+17,69,81],
   [512,knee,z*.66+21,78,86],[558,knee,z*.62+12,75,86],
   [737,side*94,z*.3,92,108],[884,side*88,0,96,121],[960,side*84,0,87,106]],12,.84);
  loft(cloth,[[625,side*169,z*.37,22,62],[632,side*171,z*.37,24,70],
   [753,side*166,z*.28,28,70]],8,.5);
  loft(trim,[[714,side*168,z*.3,29,72],[747,side*168,z*.3,29,72]],8,.5);
  // Relaxed arms, opposite the stride, with work gloves.
  const hand=side*272,reach=42-side*65;
  loft(cloth,[[856,hand,reach,37,40],[917,side*282,reach-10,44,50],
   [1025,side*284,reach*.55-39,54,62],[1090,side*276,-35-side*30,55,63],
   [1130,side*267,-42-side*25,60,68],[1275,side*235,-17,66,77],
   [1385,side*205,-8,74,92],[1430,side*192,0,62,74],[1455,side*175,0,37,44]],10);
  loft(trim,[[843,hand,reach,41,44],[887,side*277,reach-4,43,48]],10);
  loft(0x485059,[[710,side*259,reach+26,18,27],[728,side*267,reach+25,30,46],
   [793,hand,reach+15,34,51],[852,hand,reach,32,37]],8);
  oval(trim,side*252,791,reach+56,18,39,19);
 }
 loft(navy,[[839,0,0,124,87],[897,0,0,178,124],[1012,0,0,161,113]],14);
 loft(trim,[[943,0,0,171,125],[989,0,0,170,121]],14);
 loft(cloth,[[1290,0,0,195,122],[1418,0,0,215,102],[1469,0,0,136,86],[1490,0,0,77,78]],16);
 // Wrap the reflective bands around the vest, including the back.
 const torso=[[970,0,0,186,140],[1010,0,0,186,139],[1050,0,0,181,134],
  [1090,0,0,180,133],[1130,0,0,181,133],[1310,0,0,210,145],
  [1395,0,0,216,126],[1444,0,0,188,108],[1481,0,0,112,85]];
 for(const [first,last,color] of [[0,1,vest],[1,2,tape],[2,3,vest],[3,4,tape],[4,8,vest]])
  loft(color,torso.slice(first,last+1),24,1,false);
 for(const side of [-1,1]){
  for(const face of [-1,1]){
   ink.set(tape);
   let prev;
   for(const [y,,,w,d] of torso.slice(4)){
    const pair=[Math.PI/6-.116,Math.PI/6+.116].map(a=>
     point(side*(w+4)*Math.sin(a),y,face*(d+4)*Math.cos(a)));
    if(prev){
     const [a,b]=prev,[c,e]=pair;
     if(side===face)indices.push(a,b,c,b,e,c);
     else indices.push(a,c,b,b,c,e);
    }
    prev=pair;
   }
  }
 }
 loft(trim,torso.map(([y,,,,d])=>[y,0,d,7,3]),6);
 loft(trim,[[1454,0,0,100,93],[1497,0,0,84,82]],16);
 loft(skin,[[1477,0,7,67,65],[1570,0,11,67,67]],12);
 loft(skin,[[1520,0,77,35,35],[1536,0,54,57,68],[1570,0,33,76,89],
  [1625,0,23,87,102],[1694,0,18,88,98],[1730,0,15,72,90]],16);
 oval(0x392820,0,1643,-39,86,92,53);
 for(const side of [-1,1]){
  oval(skin,side*86,1608,16,13,31,21);
  oval(0x182934,side*40,1631,116,45,24,15);
  oval(trim,side*82,1634,65,7,7,56);
 }
 oval(trim,0,1636,124,18,6,8);
 loft(skin,[[1587,0,120,16,10],[1596,0,127,14,16],[1630,0,119,8,9]],8);
 oval(0x713e32,0,1565,122,24,3,4);
 loft(0xe39200,[[1661,0,36,115,149],[1672,0,36,117,151]],20);
 loft(helmet,[[1669,0,13,112,125],[1716,0,13,110,122],[1751,0,13,95,109],
  [1778,0,13,65,79],[1794,0,13,30,49]],20);
 loft(helmet,[[1724,0,13,25,120],[1775,0,13,23,91],[1800,0,13,20,42]],10,.7);
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
 geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
 geometry.setIndex(indices);
 geometry.computeVertexNormals();
 return geometry;
}

export function createPeople(marks){
 const people=marks?.filter(m=>m.type==='person'&&[m.x,m.z,m.angle].every(Number.isFinite));
 if(!people?.length)return null;
 const mesh=new THREE.InstancedMesh(workerGeometry(),new THREE.MeshLambertMaterial({vertexColors:true}),people.length);
 mesh.name='RafexPeople';
 const matrix=new THREE.Matrix4();
 people.forEach((p,i)=>mesh.setMatrixAt(i,matrix.makeRotationY(p.angle).setPosition(p.x,0,p.z)));
 mesh.computeBoundingBox();
 return mesh;
}
