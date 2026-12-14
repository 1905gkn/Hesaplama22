import {prepareCad} from './layout-3d-cad.mjs';
import {objectBearing608} from './drive-console-seat-v608.mjs';
import {addPalletWeights599,disposePalletWeights599,nativeWeightBoxes599} from './pallet-weight-labels-v599.mjs';
import {driveInUprightHeight} from './drive-in-height.mjs';
import {prepareDriveNativePost,createDriveNativeFacing} from './drive-native-batches.mjs';
import {batchDriveStaticParts} from './drive-static-parts.mjs';
import {createDemandFrame} from './demand-frame.mjs';
import {createStaticSceneTransforms} from './static-scene-transforms.mjs';
import * as THREE from "three";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

const FRONT_DISPLAY_BAYS = 5; // Presentation only; config.bays retains the actual project count.
const ASSET_VERSION = "drive-in-front-v11";
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
let sharedModelsPromise = null;
const sourceMetrics = new WeakMap();
const technicalMaterials = {
  ayak: new THREE.MeshStandardMaterial({ color: 0x68757f, metalness: 0.62, roughness: 0.38 }),
  ray: new THREE.MeshStandardMaterial({ color: 0xd6a11f, metalness: 0.42, roughness: 0.34 }),
  konsol: new THREE.MeshStandardMaterial({ color: 0xb96e18, metalness: 0.38, roughness: 0.4 }),
  arabag: new THREE.MeshStandardMaterial({ color: 0x465963, metalness: 0.58, roughness: 0.4 }),
  palet: new THREE.MeshStandardMaterial({ color: 0x9a6028, metalness: 0.04, roughness: 0.94 }),
  topTraverse: new THREE.MeshStandardMaterial(),
  yuk: new THREE.MeshStandardMaterial({ color: 0xc58b47, metalness: 0, roughness: 0.94 }),
};
// Immutable finish pairs are shared by captures and live views without recoloring each other.
const driveFinishMaterialsV500=new Map();
function selectedDriveMaterialsV500(c){
  const key=c.footColor+':'+c.traverseColor;
  if(driveFinishMaterialsV500.has(key))return driveFinishMaterialsV500.get(key);
  const finish=(color,metalness=.34,roughness=.42)=>new THREE.MeshStandardMaterial({color,metalness,roughness});
  const galvanized=finish(0xaeb8bd,.45,.62),upright=c.footColor==='pgv'?galvanized:finish(0x004f7c);
  const beam=finish(c.traverseColor==='ral2004'?0xe25303:0xe5a100);
  const result={ayak:part=>/HR[_\s-]*\d+[_\s-]*AYAK/i.test(part.name)?upright:galvanized,ray:beam,konsol:beam,arabag:beam,topTraverse:beam};
  driveFinishMaterialsV500.set(key,result);return result;
}
const loadBoxGeometry = new THREE.BoxGeometry(1, 1, 1);

function metricsOf(source) {
  let metrics = sourceMetrics.get(source);
  if (metrics) return metrics;
  source.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(source);
  metrics = {
    center: bounds.getCenter(new THREE.Vector3()),
    size: bounds.getSize(new THREE.Vector3()),
  };
  sourceMetrics.set(source, metrics);
  return metrics;
}

function prepareFrontTopTraverse(model){
  const beam=prepareCad(model,'b2bBeam'),source=new THREE.Group();
  for(const geometry of beam.geometries)source.add(new THREE.Mesh(geometry));
  source.rotation.x=Math.PI/2;
  source.scale.setScalar(1000);
  const oriented=new THREE.Group();
  oriented.add(source);
  return {model:oriented,span:2000*(beam.mountHalfSpan||1.35),height:1000*(beam.referenceHeight||.12),contact:1000*(beam.connectorContactZ??beam.connectorMinZ??-beam.depth/2)};
}
const frontMounts=new WeakMap();
function frontUprightMount(source){
  if(frontMounts.has(source))return frontMounts.get(source);
  const {center,size}=metricsOf(source),post=new THREE.Box3();
  source.traverse(part=>{
    if(part.isMesh&&/HR[_\s-]*\d+[_\s-]*AYAK/i.test(part.name))post.union(new THREE.Box3().setFromObject(part));
  });
  const mount=post.isEmpty()?{width:1,inset:0}:{width:post.getSize(new THREE.Vector3()).x/size.x,inset:center.y+size.y/2-post.max.y};
  frontMounts.set(source,mount);
  return mount;
}
function cloneAtPhysicalScale(source, scale, material, orientation = {}) {
  const clone = source.clone(true);
  clone.traverse((part) => {
    if (!part.isMesh) return;
    part.castShadow = false;
    part.receiveShadow = false;
    part.material = typeof material === "function" ? material(part) : material;
  });
  const center = metricsOf(source).center;
  clone.scale.copy(scale);
  clone.position.set(-center.x * scale.x, -center.y * scale.y, -center.z * scale.z);
  const oriented = new THREE.Group();
  oriented.rotation.y = orientation.rotateY === false ? 0 : Math.PI;
  oriented.rotation.z = orientation.rotationZ || 0;
  oriented.add(clone);
  return oriented;
}

// The source contains a mirrored pair. Its bearing ledge is 59 mm above
// the bottom; the full 209 mm envelope also includes the upright connector.
// Scale each bracket uniformly, then change the pair spacing independently.
function consolePairAtSpan(source, span, uprightWidth=90) {
  const factor = 70 / 59;
  const pair = new THREE.Group();
  const parts = source.children.slice().sort((a, b) => metricsOf(a).center.x - metricsOf(b).center.x);
  parts.forEach((part, index) => {
    const origin = new THREE.Group();
    origin.add(part.clone(true));
    const width = metricsOf(origin).size.x * factor;
    const bracket = cloneAtPhysicalScale(origin, new THREE.Vector3(factor, factor, factor), technicalMaterials.konsol, { rotateY: false });
    bracket.position.x = index === 0 ? -span / 2 + uprightWidth / 2 + width / 2 + .2 : span / 2 - uprightWidth / 2 - width / 2 - .2;
    pair.add(bracket);
  });
  pair.rotation.y=Math.PI;pair.userData.bearing608=objectBearing608(pair,'z');
  return pair;
}

class DriveInFrontViewer {
  constructor(canvas, config = {}) {
    this.canvas = canvas;
    this.config = this.normalize(config);
    this.destroyed = false;
    this.models = null;
    this.root = new THREE.Group();
    this.lastWidth = 0;
    this.lastHeight = 0;
    this.resizeFrame = 0;
    this.cachedBounds = new THREE.Box3();
    this.layoutSignature = null;
    this.renderCount = 0;
    this.layoutEvents = 0;
    this.boundsScans = 0;
    this.drawFrame = createDemandFrame(() => this.drawScene());

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = false;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xffffff);
    this.scene.add(this.root);
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0x7d8781, 2.6));
    const key = new THREE.DirectionalLight(0xffffff, 3.2);
    key.position.set(-4000, 6500, 9000);
    this.scene.add(key);
    const fill = new THREE.DirectionalLight(0xffffff, 1.35);
    fill.position.set(5000, -4500, 3500);
    this.scene.add(fill);

    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 100000);
    this.camera.up.set(0, 0, 1);
    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableRotate = false;
    this.controls.enablePan = false;
    this.controls.enableZoom = false;
    this.controls.screenSpacePanning = true;
    this.controls.addEventListener("change", () => this.renderScene());

    this.resizeObserver = new ResizeObserver(() => this.scheduleResize());
    this.resizeObserver.observe(canvas.parentElement || canvas);
    this.scheduleResize(true);
    this.ready = this.load();
  }

  normalize(next = {}) {
    const palletHeight = clamp(Number(next.palletHeight) || 1200, 300, 3000);
    const firstLevelHeight = clamp(Number.isFinite(Number(next.firstLevelHeight)) ? Number(next.firstLevelHeight) : 2400, 0, 5000);
    const palletDepth = clamp(Number(next.palletDepth) || 800, 300, 3000);
    const depthPallets = clamp(Math.round(Number(next.depthPallets) || 5), 1, 60);
    const systemType = String(next.systemType || "fifo").toLowerCase() === "filo" ? "filo" : "fifo";
    const inputFirstGap=Number(next.firstPalletGap??150);
    const entryClearance=clamp(Number(next.entryClearance??50)||0,0,2000);
    const firstPalletGap=clamp(Number.isFinite(inputFirstGap)?inputFirstGap:150,0,2000);
    const palletGap = clamp(Number(next.palletGap) || 50, 0, 2000);
    const gapCount = Math.max(0, depthPallets - 1);
    const specialGapCount = systemType === "filo" ? Math.min(1, gapCount) : Math.min(2, gapCount);
    const railLength = depthPallets * palletDepth + specialGapCount * firstPalletGap + (gapCount - specialGapCount) * palletGap + entryClearance*(systemType==="fifo"?2:1);
    return {
      palletWeight:next.palletWeight??null,deepLevels:next.deepLevels||null,driveStepped:next.driveStepped||null,showPallets:next.showPallets!==false,
      bays: clamp(Math.round(Number(next.bays) || 1), 1, 50),
      totalWidth: Number(next.totalWidth) > 0 ? Number(next.totalWidth) : clamp(Math.round(Number(next.bays) || 1),1,50) * (clamp(Number(next.palletWidth)||1200,300,3000)+150)+90,
      levels: clamp(Math.round(Number(next.levels) || 4), 1, 15),
      palletWidth: clamp(Number(next.palletWidth) || 1200, 300, 3000),
      palletDepth,
      palletHeight,
      depthPallets,
      systemType,
      entryClearance,
      firstPalletGap,
      palletGap,
      railLength,
      footColor: ["ral5010","pgv"].includes(next.footColor ?? next.mekikFootColor) ? (next.footColor ?? next.mekikFootColor) : "ral5010",
      traverseColor: ["ral1007","ral2004"].includes(next.traverseColor ?? next.mekikTraverseColor) ? (next.traverseColor ?? next.mekikTraverseColor) : "ral1007",
      firstLevelHeight,
      levelSpacing: clamp(Number(next.levelSpacing) || palletHeight + 70 + 80, 380, 5000),
    };
  }

  configKey(value = this.config) {
    return [value.bays, value.levels, value.depthPallets, value.palletWidth, value.palletDepth, value.palletHeight, value.firstLevelHeight, value.levelSpacing, value.systemType, value.entryClearance, value.firstPalletGap, value.palletGap, value.totalWidth,value.footColor,value.traverseColor,value.showPallets,JSON.stringify([value.driveStepped,value.deepLevels,value.palletWeight])].join("|");
  }

  emit(name, detail = {}) { this.canvas.dispatchEvent(new CustomEvent(name, { detail })); }

  async load() {
    this.emit("drive-in-loading");
    try {
      if (!sharedModelsPromise) {
        const draco = new DRACOLoader();
        draco.setDecoderPath("/draco/");
        draco.setDecoderConfig({ type: "wasm" });
        const loader = new GLTFLoader();
        loader.setDRACOLoader(draco);
        loader.setMeshoptDecoder(MeshoptDecoder);
        const source = (name) => `/drive-in/${name}.glb?v=${ASSET_VERSION}`;
        sharedModelsPromise = Promise.all([
          loader.loadAsync(source("drive-in-ayak-top")),
          loader.loadAsync(source("drive-in-ray")),
          loader.loadAsync(source("drive-in-konsol")),
          loader.loadAsync(source("drive-in-arabag")),
          loader.loadAsync(source("drive-in-palet")),
          loader.loadAsync("/b2b-travers.glb").then(({scene})=>prepareFrontTopTraverse(scene)).catch(error=>{console.warn("Drive-In üst traversi yüklenemedi",error);return null;}),
        ]).finally(() => draco.dispose());
      }
      const [ayak, ray, konsol, arabag, palet, topTraverse] = await sharedModelsPromise;
      if (this.destroyed) return;
      const optimizedPost=await prepareDriveNativePost(ayak.scene);const innerPosts605={};this.postSource605=ayak.scene;
      if (this.destroyed) return;
      this.models = { innerPosts605, ayak: optimizedPost, ray: ray.scene, konsol: konsol.scene, arabag: arabag.scene, palet: palet.scene, topTraverse };
      this.rebuild();
      this.emit("drive-in-ready", { sources: ["DRIVE IN AYAK TOP", "DRIVE IN RAY BÜKÜMLÜ", "KONSOL", "ARABAĞ DRIVEIN", "DRIVE IN PALET", "ÜST TRAVERS"] });
    } catch (error) {
      sharedModelsPromise = null;
      console.error("Drive In GLB yükleme hatası", error);
      this.emit("drive-in-error", { message: error?.message || "Drive In GLB yüklenemedi" });
    }
  }

  update(next = {}) {
    const normalized = this.normalize({ ...this.config, ...next });
    if (this.configKey(normalized) === this.configKey(this.config)) return;
    this.config = normalized;
    if (this.models) this.rebuild();
  }

  addPart(source, scale, position, material, orientation) {
    const finishes=selectedDriveMaterialsV500(this.config);
    for(const key of ["ayak","ray","konsol","arabag","topTraverse"])if(material===technicalMaterials[key]){material=finishes[key];break;}
    const holder = new THREE.Group();
    holder.position.copy(position);
    holder.add(cloneAtPhysicalScale(source, scale, material, orientation));
    this.root.add(holder);
    return holder;
  }

  addLoadBox(size, position, weight) {
    const mesh = new THREE.Mesh(loadBoxGeometry, technicalMaterials.yuk);
    mesh.scale.copy(size);mesh.userData.palletWeight599=weight;
    mesh.position.copy(position);
    mesh.visible=this.config.showPallets!==false;this.root.add(mesh);
    return mesh;
  }

  ensureInnerPosts605(){
    if(!this.postSource605||!this.config.driveStepped||this.config.driveStepped.frames.length<2||this.innerPostJob605)return;
    this.innerPostJob605=(async()=>{for(const mask of [3,1,2]){await new Promise(resolve=>setTimeout(resolve,0));if(this.destroyed)return;this.models.innerPosts605[mask]=await prepareDriveNativePost(this.postSource605,mask);}if(!this.destroyed)this.rebuild();})().catch(error=>{this.innerPostJob605=null;console.error(error);});
  }
  rebuild() {
    this.ensureInnerPosts605();
    if(this.config.driveStepped?.hasExtra&&this.postSource605&&!this.terminalPostJob){
      this.terminalPostJob=prepareDriveNativePost(this.postSource605,4).then(model=>{
        if(!this.destroyed){this.models.terminalPost=model;this.rebuild();}
      }).catch(error=>console.warn('Drive-In uç profili yüklenemedi',error));
    }
    this.layoutSignature=null;
    this.nativeFacing=null;
    disposePalletWeights599(this.root);
    this.root.traverse(mesh=>{if(mesh.isInstancedMesh)mesh.dispose();});
    this.root.clear();
    this.visualPalletBottomZ = [];
    this.palletBounds = [];
    const c = this.config;const stepped=c.driveStepped;
    const uprightWidth = 90;
    const bayClear = c.palletWidth + 150 - uprightWidth;
    const bayPitch = bayClear + uprightWidth;
    const rackWidth = FRONT_DISPLAY_BAYS * bayClear + (FRONT_DISPLAY_BAYS + 1) * uprightWidth;
    const rackHeight = driveInUprightHeight(c);
    const depth = Math.max(c.palletDepth, c.railLength);
    const ayakSize = metricsOf(this.models.ayak).size;
    const raySize = metricsOf(this.models.ray).size;
    const konsolModel = consolePairAtSpan(this.models.konsol, bayPitch);
    const konsolSize = metricsOf(konsolModel).size,railSeat608=objectBearing608(this.models.ray,'z'),rayMetrics608=metricsOf(this.models.ray),railOffset608=railSeat608.seats[0].x-rayMetrics608.center.x,railTop608=railSeat608.at-rayMetrics608.center.z,railDrop608=(railSeat608.at-railSeat608.bottom)*150/metricsOf(this.models.ray).size.z;
    const arabagSize = metricsOf(this.models.arabag).size;
    const paletSize = metricsOf(this.models.palet).size;
    const ayakScale = new THREE.Vector3(uprightWidth / ayakSize.x, 1, rackHeight / ayakSize.z);
    const rayScale = new THREE.Vector3(1, depth / raySize.y, 150 / raySize.z);
    const konsolScale = new THREE.Vector3(1, 1, 1);
    const arabagScale = new THREE.Vector3(uprightWidth / arabagSize.x, 1, 1);
    // Yeni palet kaynağının planı 800 × 1200 mm'dir. Kaynağın X ekseni raf
    // derinliğine, Y ekseni ön görünüş genişliğine çevrilir. Fiziksel palet
    // kalınlığı 150 mm'de tutulur; formdaki yükseklik palet dahil toplamdır.
    const paletDepthScale = c.palletDepth / paletSize.x;
    const paletWidthScale = c.palletWidth / paletSize.y;
    const palletThickness = 150;
    const paletThicknessScale = palletThickness / paletSize.z;
    const paletScale = new THREE.Vector3(paletDepthScale, paletWidthScale, paletThicknessScale);
    const frontY = depth / 2;
    const terminalPost=stepped?.hasExtra?this.models.terminalPost:null;
    const terminalSize=terminalPost?metricsOf(terminalPost).size:null;
    const terminalY=depth-uprightWidth/2;

    for (let i = 0; i <= FRONT_DISPLAY_BAYS; i += 1) {
      const x = uprightWidth / 2 + i * bayPitch;
      if(stepped){for(const f of stepped.frames)this.addPart(this.models.innerPosts605?.[(f.index<stepped.frames.length-1?1:0)|(f.index>0?2:0)]||this.models.ayak,new THREE.Vector3(uprightWidth/ayakSize.x,f.depth/ayakSize.y,f.height/ayakSize.z),new THREE.Vector3(x,frontY-(f.start+f.end)/2,f.height/2),technicalMaterials.ayak);}else this.addPart(this.models.ayak, ayakScale, new THREE.Vector3(x, frontY - ayakSize.y / 2, rackHeight / 2), technicalMaterials.ayak);
    }

    if(terminalPost)for(let i=0;i<=FRONT_DISPLAY_BAYS;i++){
      const x=uprightWidth/2+i*bayPitch;
      this.addPart(terminalPost,new THREE.Vector3(uprightWidth/terminalSize.x,1,rackHeight/terminalSize.z),new THREE.Vector3(x,frontY-terminalY,rackHeight/2),technicalMaterials.ayak,{rotateY:false});
    }

    const topTraverse=this.models.topTraverse;
    if(topTraverse){
      const firstFrame=stepped?.frames?.[0];
      const height=firstFrame?.height||rackHeight;
      const mount=frontUprightMount(this.models.ayak);
      const scale=new THREE.Vector3((bayPitch-uprightWidth*mount.width)/topTraverse.span,1,140/topTraverse.height);
      const {size,center}=metricsOf(topTraverse.model);
      const inset=mount.inset*(firstFrame?firstFrame.depth/ayakSize.y:1);
      const y=frontY-(firstFrame?.start||0)-inset-topTraverse.contact-center.y+.2;
      for(let bay=0;bay<FRONT_DISPLAY_BAYS;bay++){
        const x=uprightWidth/2+(bay+.5)*bayPitch;
        this.addPart(topTraverse.model,scale,new THREE.Vector3(x,y,height-size.z*scale.z/2),technicalMaterials.topTraverse,{rotateY:false,rotationZ:Math.PI});
      }
    }
    const baseTieSpans=new Map();
    for (let level = 0; level < c.levels; level += 1) {
      const supportZ = c.driveStepped?.floors?.[level]?.y ?? c.deepLevels?.[level]?.y ?? c.firstLevelHeight + level * c.levelSpacing;const levelPalletHeight598=c.driveStepped?.floors?.[level]?.palletHeight??c.deepLevels?.[level]?.palletHeight??c.palletHeight;const floor=stepped?.floors[level],firstPallet=floor?.positions[0]??c.entryClearance,runs=floor?.runs||[{start:0,end:depth,supports:[0]}];
      // Formdaki ilk kat ve kat aralığı değerleri taşıma üst kotunu belirtir.
      const supportTopZ = supportZ;
      for (let bay = 0; bay < FRONT_DISPLAY_BAYS; bay += 1) {
        const left = uprightWidth + bay * bayPitch;
        const right = left + bayClear;
        const centerX = (left + right) / 2;
        for(const run of runs){const rayPositionY=frontY-(run.start+run.end)/2,scale=new THREE.Vector3(1,(run.end-run.start)/raySize.y,150/raySize.z);this.addPart(this.models.ray,scale,new THREE.Vector3(centerX+konsolModel.userData.bearing608.seats[0].x+railOffset608,rayPositionY,supportTopZ-railTop608*150/raySize.z),technicalMaterials.ray,{rotateY:false,rotationZ:Math.PI});this.addPart(this.models.ray,scale,new THREE.Vector3(centerX+konsolModel.userData.bearing608.seats[1].x-railOffset608,rayPositionY,supportTopZ-railTop608*150/raySize.z),technicalMaterials.ray,{rotateY:false});for(const at of run.supports)this.addPart(konsolModel,konsolScale,new THREE.Vector3(centerX,frontY-at-konsolSize.y/2,supportTopZ-railDrop608-konsolModel.userData.bearing608.at),technicalMaterials.konsol,{rotateY:false});}
        const palletSeatZ = supportTopZ;
        const palletPart=this.addPart(this.models.palet, paletScale, new THREE.Vector3(centerX, frontY - firstPallet - c.palletDepth / 2, palletSeatZ + palletThickness / 2), technicalMaterials.palet, { rotateY: false, rotationZ: -Math.PI / 2 });
        palletPart.visible=c.showPallets;
        palletPart.updateMatrixWorld(true);
        const palletBounds = new THREE.Box3().setFromObject(palletPart);
        if (!this.palletBounds[level]) this.palletBounds[level] = palletBounds.clone();
        else this.palletBounds[level].union(palletBounds);
        this.visualPalletBottomZ[level] = this.palletBounds[level].min.z;
        this.addLoadBox(
          new THREE.Vector3(c.palletWidth * 0.94, c.palletDepth * 0.94, levelPalletHeight598 - palletThickness),
          new THREE.Vector3(centerX, frontY - firstPallet - c.palletDepth / 2, palletSeatZ + palletThickness + (levelPalletHeight598 - palletThickness) / 2),
          c.driveStepped?.floors?.[level]?.palletWeight??c.deepLevels?.[level]?.palletWeight??c.palletWeight,
        );
      }
      for (let i = 0; i <= FRONT_DISPLAY_BAYS; i += 1) {
        const x = uprightWidth / 2 + i * bayPitch;
        if(!stepped){
          this.addPart(this.models.arabag,arabagScale,new THREE.Vector3(x,frontY-ayakSize.y-arabagSize.y/2,supportZ+arabagSize.z/2),technicalMaterials.arabag);
        }else for(const run of runs)for(let fi=run.firstFrame;fi<run.lastFrame;fi++){
          const a=stepped.frames[fi].end,b=stepped.frames[fi+1].start;
          if(b<=a)continue;
          const y=frontY-(a+b)/2,scale=new THREE.Vector3(uprightWidth/arabagSize.x,(b-a)/arabagSize.y,1);
          this.addPart(this.models.arabag,scale,new THREE.Vector3(x,y,supportZ+arabagSize.z/2),technicalMaterials.arabag);
          if(i===0)baseTieSpans.set(fi,{y,scale});
        }
        if(terminalSize&&stepped.terminalTie&&runs.some(run=>run.lastFrame===stepped.frames.length-1)){
          const a=stepped.frames.at(-1).end,b=terminalY-terminalSize.y/2;
          if(b>a){
            const y=frontY-(a+b)/2,scale=new THREE.Vector3(uprightWidth/arabagSize.x,(b-a)/arabagSize.y,1);
            this.addPart(this.models.arabag,scale,new THREE.Vector3(x,y,supportZ+arabagSize.z/2),technicalMaterials.arabag);
            if(i===0)baseTieSpans.set(stepped.frames.length-1,{y,scale});
          }
        }
      }
    }
    if(!stepped)baseTieSpans.set(0,{y:frontY-ayakSize.y-arabagSize.y/2,scale:arabagScale});
    for(const {y,scale} of baseTieSpans.values())for(let i=0;i<=FRONT_DISPLAY_BAYS;i++){
      const x=uprightWidth/2+i*bayPitch;
      this.addPart(this.models.arabag,scale,new THREE.Vector3(x,y,Math.max(80,arabagSize.z/2)),technicalMaterials.arabag);
    }
    const groundPallet=stepped?.groundPallet;
    if(groundPallet&&c.showPallets)for(let bay=0;bay<FRONT_DISPLAY_BAYS;bay++){
      const x=uprightWidth+bayClear/2+bay*bayPitch,y=frontY-(groundPallet.positions?.[0]??groundPallet.position??c.entryClearance)-c.palletDepth/2;
      this.addPart(this.models.palet,paletScale,new THREE.Vector3(x,y,palletThickness/2),technicalMaterials.palet,{rotateY:false,rotationZ:-Math.PI/2});
      const height=groundPallet.height-palletThickness;
      if(height>0)this.addLoadBox(new THREE.Vector3(c.palletWidth*.94,c.palletDepth*.94,height),new THREE.Vector3(x,y,palletThickness+height/2),groundPallet.weight);
    }
    addPalletWeights599(this.root,nativeWeightBoxes599(this.root),{endOnly:true});
    this.nativeFacing=createDriveNativeFacing(this.root);
    this.staticBatches=batchDriveStaticParts(this.root);
    if(this.staticTransforms)this.staticTransforms.refresh();else this.staticTransforms=createStaticSceneTransforms(this.scene);
    this.cachedBounds.setFromObject(this.root);this.boundsScans++;
    this.fitCamera();
    this.renderScene();
  }

  fitCamera() {
    const bounds = this.cachedBounds;
    if (bounds.isEmpty()) return;
    const size = bounds.getSize(new THREE.Vector3());
    const center = bounds.getCenter(new THREE.Vector3());
    const width = this.lastWidth || Math.max(1, Math.round(this.canvas.getBoundingClientRect().width));
    const height = this.lastHeight || Math.max(1, Math.round(this.canvas.getBoundingClientRect().height));
    const aspect = Math.max(0.3, width / Math.max(1, height));
    let halfW = size.x * 0.6;
    let halfH = size.z * 0.62;
    if (halfW / halfH < aspect) halfW = halfH * aspect; else halfH = halfW / aspect;
    // Teknik kot ve toplam yükseklik ölçülerine iki yanda sabit okuma alanı bırak.
    halfW *= 1.22;
    halfH *= 1.22;
    // Reserve screen space for dimension labels on both sides, even in a
    // narrow/tall panel whose aspect ratio would otherwise fit only the rack.
    const modelWidthPx = Math.max(120, width - 420);
    halfW = Math.max(halfW, size.x * width / (2 * modelWidthPx));
    halfH = Math.max(halfH, halfW / aspect);
    this.camera.left = -halfW;
    this.camera.right = halfW;
    this.camera.top = halfH;
    this.camera.bottom = -halfH;
    this.camera.position.set(center.x, center.y + Math.max(10000, size.y * 3), center.z);
    this.camera.near = 1;
    this.camera.far = Math.max(100000, size.y * 10 + 10000);
    this.controls.target.copy(center);
    this.camera.lookAt(center);
    this.camera.zoom = 1;
    this.camera.updateProjectionMatrix();
    this.controls.update();
    this.camera.updateMatrixWorld();
  }

  emitLayout() {
    if (!this.models) return;
    const width = this.lastWidth || this.canvas.clientWidth;
    const height = this.lastHeight || this.canvas.clientHeight;
    this.camera.updateMatrixWorld();
    const signature=[width,height,...this.camera.matrixWorld.elements,...this.camera.projectionMatrix.elements].join(',');
    if(signature===this.layoutSignature)return;
    const bounds=this.cachedBounds,center=bounds.getCenter(new THREE.Vector3());
    this.layoutSignature=signature;this.layoutEvents++;
    const project = (x, z) => {
      const point = new THREE.Vector3(x, center.y, z).project(this.camera);
      return { x: (point.x + 1) * width / 2, y: (1 - point.y) * height / 2 };
    };
    const lowerLeft = project(bounds.min.x, bounds.min.z);
    const upperRight = project(bounds.max.x, bounds.max.z);
    const rackWidth = FRONT_DISPLAY_BAYS * (this.config.palletWidth + 150) + 90;
    const rackEdgeA = project(0, 0).x;
    const rackEdgeB = project(rackWidth, 0).x;
    const palletPoints = this.palletBounds.map(box => {
      const edges = [project(box.min.x, box.min.z), project(box.max.x, box.min.z)].sort((a,b)=>a.x-b.x);
      return {left:edges[0],right:edges[1]};
    });
    this.emit("drive-in-layout", {
      left: Math.min(rackEdgeA, rackEdgeB),
      right: Math.max(rackEdgeA, rackEdgeB),
      top: Math.min(lowerLeft.y, upperRight.y),
      bottom: Math.max(lowerLeft.y, upperRight.y),
      groundY: project(0, 0).y,
      supportYs: Array.from({ length: this.config.levels }, (_, level) => (
        palletPoints[level].left.y
      )),
      palletPoints,
      uprightTopY: project(0, driveInUprightHeight(this.config)).y,
      columnXs: Array.from({length:FRONT_DISPLAY_BAYS+1},(_,i)=>project(45+i*(this.config.palletWidth+150),0).x).sort((a,b)=>a-b),
      bayPitch: this.config.palletWidth + 150,
      totalWidth: this.config.totalWidth,
      displayBays: FRONT_DISPLAY_BAYS,
      loadTopY: project(0, Math.max(...Array.from({length:this.config.levels},(_,i)=>(this.config.driveStepped?.floors?.[i]?.y??this.config.deepLevels?.[i]?.y??this.config.firstLevelHeight+i*this.config.levelSpacing)+(this.config.driveStepped?.floors?.[i]?.palletHeight??this.config.deepLevels?.[i]?.palletHeight??this.config.palletHeight)))).y,
      width,
      height,
    });
  }

  scheduleResize(force = false) {
    if (this.destroyed) return;
    if (force && this.resizeFrame) cancelAnimationFrame(this.resizeFrame);
    if (this.resizeFrame && !force) return;
    this.resizeFrame = requestAnimationFrame(() => { this.resizeFrame = 0; this.resize(force); });
  }

  resize(force = false) {
    if (this.destroyed) return;
    const rect = this.canvas.getBoundingClientRect();
    const width = Math.max(1, Math.round(rect.width));
    const height = Math.max(1, Math.round(rect.height));
    if (!force && width === this.lastWidth && height === this.lastHeight) return;
    this.lastWidth = width;
    this.lastHeight = height;
    this.renderer.setSize(width, height, false);
    if (this.models) this.fitCamera();
    this.renderScene();
  }

  renderScene() { if (!this.destroyed) this.drawFrame.request(); }
  drawScene() { if (!this.destroyed) {this.nativeFacing?.update(this.camera);this.renderer.render(this.scene, this.camera);this.renderCount++;this.emitLayout();const stats=this.nativeFacing?.stats();if(stats){this.canvas.dataset.driveCadFull=String(stats.fullTriangles);this.canvas.dataset.driveCadDrawn=String(stats.drawnTriangles);this.canvas.dataset.drawCalls=String(this.renderer.info.render.calls);this.canvas.dataset.drawTriangles=String(this.renderer.info.render.triangles);}Object.assign(this.canvas.dataset,{driveRenderVersion:'v538',renderFrames:String(this.renderCount),layoutEvents:String(this.layoutEvents),boundsScans:String(this.boundsScans),staticDrawsBefore:String(this.staticBatches?.sourceMeshes||0),staticDrawsAfter:String(this.staticBatches?.remainingDraws||0)});} }
  render() { if (!this.destroyed) this.drawFrame.flush(); }

  destroy() {
    if (this.destroyed) return;
    this.destroyed = true;
    this.drawFrame.dispose();
    if (this.resizeFrame) cancelAnimationFrame(this.resizeFrame);
    this.resizeObserver?.disconnect?.();
    this.controls?.dispose?.();
    this.root.traverse(mesh=>{if(mesh.isInstancedMesh)mesh.dispose();});
    this.root.clear();
    this.renderer?.renderLists?.dispose?.();
    this.renderer?.dispose?.();
  }
}

let active = null;
window.RafexDriveInViewer = {
  async capture(config) {
    const host=document.createElement('div');host.style.cssText='position:fixed;left:-20000px;top:0;width:1260px;height:760px';
    const canvas=document.createElement('canvas');canvas.style.cssText='width:1260px;height:760px';host.append(canvas);document.body.appendChild(host);
    let layout;canvas.addEventListener('drive-in-layout',event=>{layout=event.detail;});
    const capture=new DriveInFrontViewer(canvas,config);
    try{
      await capture.ready;if(!capture.models)throw Error('Drive-In ön görünüşü yüklenemedi');
      capture.resize(true);capture.render();
      return {image:canvas.toDataURL('image/png'),layout,config:capture.config};
    }finally{capture.destroy();host.remove();}
  },
  mount(canvas, config = {}) {
    if (active && active.canvas === canvas && !active.destroyed) { active.update(config); return active; }
    if (active) active.destroy();
    active = new DriveInFrontViewer(canvas, config);
    return active;
  },
  update(config = {}) { active?.update?.(config); },
  destroy() { active?.destroy?.(); active = null; },
};
window.dispatchEvent(new Event("rafex-drive-in-viewer-ready"));


