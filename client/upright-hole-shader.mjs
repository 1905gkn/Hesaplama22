import {planeHoles597} from './hook-hole-joint-v597.mjs';
import {solidInnerPost605} from './inner-post-v605.mjs';

const templates=new WeakMap();
const patterns=new WeakMap();
export const uprightShaderSources=new WeakMap();
const period=.1;

function repeatingPattern(source,face){
 if(patterns.has(source))return patterns.get(source);
 const bounds=source.boundingBox;
 const bottom=bounds.min.y;
 const holes=planeHoles597(source,'z',face.at,'y',true,.00035);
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
 const section=solidInnerPost605(source);
 if(section===source)return null;
 const solid=section.clone();
 const pattern={bottom,depth:face.at,shapes};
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

export function applyUprightHoleShader(material,pattern){
 const signature=JSON.stringify(pattern);
 material.alphaToCoverage=true;
 material.customProgramCacheKey=()=>signature;
 const holeCode=pattern.shapes.map(hole=>{
  const edges=hole.contour.map(([ax,ay],i)=>{
   const [bx,by]=hole.contour[(i+1)%hole.contour.length];
   return 'rafexHoleEdge(p,vec2('+[ax,ay].map(scalar).join(',')+'),vec2('+[bx,by].map(scalar).join(',')+'),distanceSquared,inside);';
  }).join('\n');
  return `
   {
    vec2 p=vec2(rafexPost.x-${scalar(hole.x)},mod(rafexPost.y-${scalar(hole.phase)}+.05,.10)-.05);
    float widthOnScreen=min(${scalar(hole.height)}/rafexPixel.y,${scalar(hole.width)}/rafexPixel.x);
    if(rafexPost.y>=${scalar(hole.first-hole.height/2)}&&abs(p.x)<${scalar(hole.width/2+.002)}&&abs(p.y)<${scalar(hole.height/2+.002)}){
     float distanceSquared=1.0;bool inside=false;
     ${edges}
     float signedDistance=sqrt(distanceSquared)*(inside?-1.0:1.0);
     float pixel=max(rafexPixel.x,rafexPixel.y);
     if(widthOnScreen>=1.5){
      float coverage=smoothstep(-pixel*.5,pixel*.5,signedDistance);
      if(coverage<=0.0)discard;
      diffuseColor.a*=coverage;
     }else if(inside)diffuseColor.rgb*=.76;
    }
   }`;
 }).join('\n');
 material.onBeforeCompile=shader=>{
  const varyings='varying vec3 rafexPost; varying vec3 rafexPostNormal;';
  shader.vertexShader=varyings+'\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   float rafexPostScale=1.0;
   #ifdef USE_INSTANCING
   rafexPostScale=length(instanceMatrix[1].xyz);
   #endif
   rafexPost=vec3(position.x,(position.y-${scalar(pattern.bottom)})*rafexPostScale,position.z);
   rafexPostNormal=normal;`);
  shader.fragmentShader=varyings+`
   void rafexHoleEdge(vec2 p,vec2 a,vec2 b,inout float distanceSquared,inout bool inside){
    vec2 edge=b-a,offset=p-a;
    vec2 delta=offset-edge*clamp(dot(offset,edge)/max(dot(edge,edge),1e-12),0.0,1.0);
    distanceSquared=min(distanceSquared,dot(delta,delta));
    if((a.y>p.y)!=(b.y>p.y)){
     if(p.x<a.x+(p.y-a.y)*edge.x/edge.y)inside=!inside;
    }
   }
  `+shader.fragmentShader.replace('#include <alphatest_fragment>',`
    vec2 rafexPixel=max(fwidth(rafexPost.xy),vec2(.000001));
    if(abs(normalize(rafexPostNormal).z)>.995&&abs(rafexPost.z-${scalar(pattern.depth)})<.004){${holeCode}}
    #include <alphatest_fragment>`);
 };
 return material;
}
