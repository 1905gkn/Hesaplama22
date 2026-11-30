import {DataTexture,RedFormat,UnsignedByteType,RepeatWrapping,LinearFilter,LinearMipmapLinearFilter} from 'three';
import {cadPlanarFaces} from './layout-3d-cad.mjs';
import {planeHoles597} from './hook-hole-joint-v597.mjs';
import {solidInnerPost605} from './inner-post-v605.mjs';

const templates=new WeakMap();
const patterns=new WeakMap();
export const uprightShaderSources=new WeakMap();
const period=.1;

function facePattern(source,face,axis){
 const bounds=source.boundingBox;
 const bottom=bounds.min.y;
 const holes=planeHoles597(source,axis,face.at,'y',true,.00035);
 const rows=new Map();
 for(const hole of holes){
  if(hole.width<.005||hole.width>.035||hole.height<.005||hole.height>.035)continue;
  const y=hole.y-bottom;
  const phase=((y%period)+period)%period;

  const key=Math.round(hole.x*1000)+':'+Math.round(phase*1000);
  if(!rows.has(key))rows.set(key,[]);
  rows.get(key).push({...hole,physicalY:y,phase});
 }
 const selected=[...rows.values()].filter(group=>group.length>=8);
 if(!selected.length||selected.length>6||selected.reduce((sum,group)=>sum+group.length,0)<holes.length*.9)return null;
 const shapes=selected.map(group=>{
  group.sort((a,b)=>a.physicalY-b.physicalY);
  const hole=group[Math.floor(group.length/2)];
  return {x:hole.x,phase:hole.phase,width:hole.width,height:hole.height,first:group[0].physicalY,contour:hole.contour.map(([x,y])=>[x-hole.x,y-hole.y])};
 });
 const across=axis==='z'?'x':'z';
 return {axis,depth:face.at,shapes,bounds:[bounds.min[across],bounds.max[across]]};
}

function repeatingPattern(source,face){
 if(patterns.has(source))return patterns.get(source);
 const front=facePattern(source,face,'z');
 if(!front)return null;
 const bounds=source.boundingBox,faces=[front];
 const sides=cadPlanarFaces(source,'x');
 for(const edge of [bounds.min.x,bounds.max.x]){
  const candidate=sides.find(surface=>Math.abs(surface.at-edge)<.001);
  const side=candidate&&facePattern(source,candidate,'x');
  if(side)faces.push(side);
 }
 const section=solidInnerPost605(source,'y',.001);
 if(section===source)return null;
 const solid=section.clone();
 const pattern={bottom:bounds.min.y,depth:front.depth,shapes:front.shapes,faces,bounds:[bounds.min.x,bounds.max.x,bounds.min.z,bounds.max.z]};
 solid.userData={...solid.userData,postHoleShader:pattern};
 uprightShaderSources.set(pattern,source);
 patterns.set(source,solid);
 return solid;
}

export function shaderUprightTemplate(template){
 if(!['drivePost','mekikPost','b2bFrame'].includes(template.cadKind)||!template.postHoleFaces?.length)return template;
 if(templates.has(template))return templates.get(template);

 const geometries=template.geometries.map(source=>{
  if(!source.userData.uprightCandidate594)return source;
  const {min,max}=source.boundingBox;
  const face=template.postHoleFaces.find(({at})=>at>=min.z-.00002&&at<=max.z+.00002);
  if(!face||source.userData.innerPost605)return source;
  return repeatingPattern(source,face)||source;
 });
 const result={...template,geometries};
 templates.set(template,result);
 return result;
}

const scalar=value=>"("+value.toFixed(8)+")";
const sdfTextures=new WeakMap();
const sdfRange=.008;

function contourDistance(x,y,ring){
 let square=Infinity,inside=false;
 for(let i=0;i<ring.length;i++){
  const [ax,ay]=ring[i],[bx,by]=ring[(i+1)%ring.length];
  const dx=bx-ax,dy=by-ay,px=x-ax,py=y-ay;
  const t=Math.min(1,Math.max(0,(px*dx+py*dy)/Math.max(dx*dx+dy*dy,1e-16)));
  square=Math.min(square,(px-t*dx)**2+(py-t*dy)**2);
  if((ay>y)!==(by>y)&&x<ax+(y-ay)*dx/dy)inside=!inside;
 }
 return Math.sqrt(square)*(inside?-1:1);
}

export function uprightHoleSdf(pattern){
 if(sdfTextures.has(pattern))return sdfTextures.get(pattern);
 const width=64,height=128,data=new Uint8Array(width*height);
 const [left,right]=pattern.bounds;
 const first=Math.min(...pattern.shapes.map(hole=>hole.first));
 for(let row=0;row<height;row++)for(let col=0;col<width;col++){
  const y=(row+.5)*period/height+first,x=left+(col+.5)*(right-left)/width;
  let distance=sdfRange;
  for(const hole of pattern.shapes){
   const dx=x-hole.x;
   if(Math.abs(dx)>hole.width/2+sdfRange)continue;
   const dy=((y-hole.first+period*1.5)%period)-period/2;
   if(Math.abs(dy)>hole.height/2+sdfRange)continue;
   distance=Math.min(distance,contourDistance(dx,dy,hole.contour));
  }
  data[row*width+col]=Math.round((.5+Math.max(-sdfRange,distance)/(2*sdfRange))*255);
 }
 const texture=new DataTexture(data,width,height,RedFormat,UnsignedByteType);
 texture.wrapS=texture.wrapT=RepeatWrapping;
 texture.minFilter=LinearMipmapLinearFilter;
 texture.magFilter=LinearFilter;
 texture.generateMipmaps=true;
 texture.needsUpdate=true;
 const result={texture,first};
 sdfTextures.set(pattern,result);
 return result;
}

export function applyUprightHoleShader(material,pattern){
 const [left,right,near,far]=pattern.bounds;
 const faceEntries=(pattern.faces||[{...pattern,axis:'z'}]).map((face,i)=>({...face,...uprightHoleSdf(face),uniform:'rafexUprightSdf'+i}));
 const uniforms=faceEntries.map(face=>'uniform sampler2D '+face.uniform+';').join('\n');
 const faceCode=faceEntries.map(face=>{
  const axis=face.axis,along=axis==='z'?'x':'z',[min,max]=face.bounds;
  const holeSize=Math.min(...face.shapes.map(hole=>Math.min(hole.width,hole.height)));
  const columns=[...new Set(face.shapes.map(hole=>hole.x.toFixed(4)))];
  const columnDistance=columns.map(x=>'abs(rafexPost.'+along+'-'+scalar(Number(x))+')').reduce((a,b)=>'min('+a+','+b+')');
  const firstEdge=Math.min(...face.shapes.map(hole=>hole.first-hole.height/2));
  return `if(abs(postNormal.${axis})>.995&&abs(rafexPost.${axis}-${scalar(face.depth)})<.004&&rafexPost.y>=${scalar(firstEdge)}){
     vec2 holeUv=vec2((rafexPost.${along}-${scalar(min)})/${scalar(max-min)},(rafexPost.y-${scalar(face.first)})/.1);
     vec2 holeDx=vec2(postDx.${along}/${scalar(max-min)},postDx.y/.1);
     vec2 holeDy=vec2(postDy.${along}/${scalar(max-min)},postDy.y/.1);
     float distance=(textureGrad(${face.uniform},holeUv,holeDx,holeDy).r-.5)*.016;
     float pixel=max(postPixel.${along},postPixel.y);
     float holePixels=${scalar(holeSize)}/pixel;
     if(holePixels>=1.5){
      float coverage=smoothstep(-pixel*.5,pixel*.5,distance);
      if(coverage<=0.)discard;
      diffuseColor.a*=coverage;
      diffuseColor.rgb*=1.0-.2*(1.0-smoothstep(.0002,.0025,max(distance,0.)));
     }else{
      float lineWidth=max(.001,postPixel.${along}*.45);
      float line=1.0-smoothstep(lineWidth,lineWidth+postPixel.${along},${columnDistance});
      diffuseColor.rgb*=1.0-.22*line;
     }
    }`;
 }).join(' else ');
 material.alphaToCoverage=true;
 material.customProgramCacheKey=()=>JSON.stringify(pattern);
 material.onBeforeCompile=shader=>{
  for(const face of faceEntries)shader.uniforms[face.uniform]={value:face.texture};
  const varyings='varying vec3 rafexPost; varying vec3 rafexPostNormal;';
  shader.vertexShader=varyings+'\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   float rafexPostScale=1.0;
   #ifdef USE_INSTANCING
   rafexPostScale=length(instanceMatrix[1].xyz);
   #endif
   rafexPost=vec3(position.x,(position.y-${scalar(pattern.bottom)})*rafexPostScale,position.z);
   rafexPostNormal=normal;`);
  shader.fragmentShader=varyings+'\n'+uniforms+'\n'+shader.fragmentShader.replace('#include <alphatest_fragment>',`
    vec3 postNormal=normalize(rafexPostNormal);
    vec3 postDx=dFdx(rafexPost),postDy=dFdy(rafexPost);
    vec3 postPixel=max(abs(postDx)+abs(postDy),vec3(.000001));
    float edgeX=min(rafexPost.x-${scalar(left)},${scalar(right)}-rafexPost.x);
    float edgeZ=min(rafexPost.z-${scalar(near)},${scalar(far)}-rafexPost.z);
    float edge=mix(edgeX,edgeZ,abs(postNormal.x));
    float edgePixel=mix(postPixel.x,postPixel.z,abs(postNormal.x));
    diffuseColor.rgb*=1.0-(.15+.1*abs(postNormal.x))*(1.0-smoothstep(.001,.004+edgePixel,edge));
    ${faceCode}
    #include <alphatest_fragment>`);
 };
 return material;
}