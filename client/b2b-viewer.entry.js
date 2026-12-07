import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";

const SOURCE_CLEAR_LEFT = 126.70318603515625;
const SOURCE_SECTION_WIDTH = 2700;
const SOURCE_LEVEL_STEP = 1200;
const SOURCE_PALLET_DEPTH_MAX = 1241.6959228515625;
const SOURCE_FRAME_DEPTH_MIN = 116.41129302978516;
const SOURCE_FRAME_DEPTH_MAX = 1167.1944580078125;
const SOURCE_PALLET_DEPTH_MIN = 41.540748596191406;
const SOURCE_TRAVERSE_BEAM_BOTTOM = 69.90718;
const SOURCE_TRAVERSE_BEAM_HEIGHT = 119.97255;
const SOURCE_TRAVERSE_X_OFFSET = 79.15549;
const SOURCE_TRAVERSE_FRONT_OFFSET = 81.59595;
const SOURCE_TRAVERSE_BACK_OFFSET = 1077.32687;
const SOURCE_TRAVERSE_DEPTH_MIN = 30.815343856811523;
const SOURCE_TRAVERSE_DEPTH_MAX = 93.85227966308594;
const SOURCE_LOAD_BOTTOM = 227.79448;
const ASSET_VERSION = "b2b-detail-layout-camera-519";
const COLORS = {
  ral5010: 0x005078,
  ral5015: 0x287ab5,
  galvanized: 0xaeb8bd,
  pgv: 0xaeb8bd,
  ral1007: 0xe5bd00,
  ral1023: 0xf2c500,
  ral2004: 0xe25318,
};
let sharedModelsPromise = null;
let layoutAssetWarmup592=null;

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

class B2BViewer {
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    // Detached report scenes use output language, independent of saved program language.
    this.reportLanguage = !canvas.id ? document.getElementById('m2ReportLanguage')?.value : null;
    this.options = options;
    this.models = null;
    this.frame = null;
    this.view = "perspective";
    this.destroyed = false;
    this.dimensionLabels = [];
    this.dimensionWorldPosition = new THREE.Vector3();
    this.onResize = this.onResize.bind(this);
    this.animate = this.animate.bind(this);

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    this.mobileRendering = window.matchMedia('(pointer:coarse) and (max-device-width:760px)').matches;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.mobileRendering ? 1 : 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.88;
    this.renderer.shadowMap.enabled = !this.mobileRendering;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xffffff);
    this.scene.fog = new THREE.Fog(0xffffff, 32000, 70000);
    this.camera = new THREE.PerspectiveCamera(28, 1, 5, 200000);
    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.075;
    this.controls.enablePan = true;
    this.controls.screenSpacePanning = true;
    this.controls.minDistance = 500;
    this.controls.maxDistance = 100000;
    this.controls.autoRotate = false;
    this.controls.autoRotateSpeed = 0.65;

    this.scene.add(new THREE.HemisphereLight(0xffffff, 0x6f5960, 2.1));
    const key = new THREE.DirectionalLight(0xffffff, 3.6);
    key.position.set(9000, 12000, 9500);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.near = 100;
    key.shadow.camera.far = 45000;
    key.shadow.bias = -0.00015;
    this.scene.add(key);
    const fill = new THREE.DirectionalLight(0xffe9d4, 1.35);
    fill.position.set(-8000, 5000, 6000);
    this.scene.add(fill);

    this.content = new THREE.Group();
    this.scene.add(this.content);
    this.ground = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, metalness: 0 }),
    );
    this.ground.rotation.x = -Math.PI / 2;
    this.ground.receiveShadow = true;
    this.scene.add(this.ground);

    this.resizeObserver = new ResizeObserver(this.onResize);
    this.resizeObserver.observe(canvas.parentElement || canvas);
    this.onResize();
    this.load();
    requestAnimationFrame(this.animate);
  }

  emit(name, detail = {}) {
    this.canvas.dispatchEvent(new CustomEvent(name, { detail }));
  }

  async load() {
    this.emit("b2b-viewer-loading");
    try {
      if (!sharedModelsPromise) {
        const draco = new DRACOLoader();
        draco.setDecoderPath("/draco/");
        draco.setDecoderConfig({ type: "wasm" });
        const loader = new GLTFLoader();
        loader.setDRACOLoader(draco);
        loader.setMeshoptDecoder(MeshoptDecoder);
        const source = (name) => `/${name}.glb?v=${ASSET_VERSION}`;
        sharedModelsPromise = Promise.all([
          loader.loadAsync(source("b2b-takim")),
          loader.loadAsync(source("b2b-palet")),
          loader.loadAsync(source("b2b-travers")),
          loader.loadAsync(source("b2b-ayak")),
          loader.loadAsync(source("b2b-sac-arabag")),
        ]).finally(() => draco.dispose());
      }
      const [module, pallet, traverse, foot, straightTie] = await sharedModelsPromise;
      if (this.destroyed) return;
      this.models = {
        module: module.scene.clone(true),
        pallet: pallet.scene.clone(true),
        traverse: traverse.scene.clone(true),
        foot: foot.scene.clone(true),
        straightTie: straightTie.scene.clone(true),
      };
      this.stripBuiltInLoads(this.models.module);
      this.update(this.options, true);
      this.emit("b2b-viewer-ready", {
        sources: ["TAKIM (1)", "PALET(2)", "TRAVERS(2)", "AYAK2(1)", "SAC ARA BAĞ"],
      });
    } catch (error) {
      sharedModelsPromise = null;
      console.error("B2B GLB yükleme hatası", error);
      this.emit("b2b-viewer-error", { message: error?.message || "GLB yüklenemedi" });
    }
  }

  stripBuiltInLoads(root) {
    const removals = [];
    root.traverse((object) => {
      const name = (object.name || "").toLocaleUpperCase("tr-TR");
      if (name.includes("KUTU") || name.includes("PALET")) removals.push(object);
    });
    removals.sort((a, b) => this.depth(b) - this.depth(a)).forEach((object) => object.parent?.remove(object));
  }

  depth(object) {
    let value = 0;
    for (let node = object; node?.parent; node = node.parent) value += 1;
    return value;
  }

  normalizeOptions(next = {}) {
    const count = clamp(Math.round(Number(next.palletCount) || 3), 1, 4);
    const width = clamp(Number(next.palletWidth) || 800, 300, 3000);
    const depth = clamp(Number(next.palletDepth) || 1200, 300, 3000);
    const palletSideGap = clamp(Number(next.palletSideGap ?? 75) || 0, 0, 500);
    const calculated = count * width + (count + 1) * palletSideGap;
    const requestedWidth = Number(next.sectionWidth);
    const sectionWidth = Number.isFinite(requestedWidth) && requestedWidth >= count * width
      ? requestedWidth : count === 4 && width === 800 && palletSideGap === 75 ? 3600 : calculated;
    return {
      moduleCount: clamp(Math.round(Number(next.moduleCount) || 4), 1, 50),
      language: next.language || '',
      moduleOptions: Array.isArray(next.moduleOptions) ? next.moduleOptions.map((item) => ({ ...item })) : null,
      palletCount: count,
      palletWidth: width,
      palletSideGap,
      palletDepth: depth,
      palletHeight: clamp(Number(next.palletHeight) || 800, 300, 3000),
      levels: clamp(Math.round(Number(next.levels) || 4), 1, 15),
      rowType: next.rowType === "double" ? "double" : "single",
      rowGap: clamp(Number(next.rowGap) || 200, 0, 3000),
      straightTieCount: clamp(Math.round(Number(next.straightTieCount) || 0), 0, 20),
      straightTiePositions: Array.isArray(next.straightTiePositions) ? next.straightTiePositions.map(Number).filter((value) => Number.isFinite(value) && value > 0) : [],
      palletTraverseGap: clamp(Number.isFinite(Number(next.palletTraverseGap)) ? Number(next.palletTraverseGap) : 200, 0, 2000),
      levelClearances: Array.isArray(next.levelClearances) ? next.levelClearances.map((value) => clamp(Number(value) || 0, 0, 5000)) : [],
      palletHeights: Array.isArray(next.palletHeights) ? next.palletHeights.map((value,index) => index===0&&next.firstPalletPosition!=="traverse"&&value===0?0:clamp(Number(value) || 800, 300, 3000)) : [],
      traverseBottoms: Array.isArray(next.traverseBottoms)?next.traverseBottoms.map(Number):[],
      traverseHeights: Array.isArray(next.traverseHeights)?next.traverseHeights.map(Number):[],
      tunnelHeight: clamp(Number(next.tunnelHeight) || 0, 0, 30000),
      firstPalletPosition: next.firstPalletPosition === "traverse" ? "traverse" : "ground",
      firstFloorGap: clamp(Number.isFinite(Number(next.firstFloorGap)) ? Number(next.firstFloorGap) : 200, 0, 30000),
      lastPalletOverlap: clamp(Number(next.lastPalletOverlap) || (Number(next.palletHeight) || 800) / 2, 0, 3000),
      frontPalletGap: clamp(Number.isFinite(Number(next.frontPalletGap)) ? Number(next.frontPalletGap) : 50, 0, 1000),
      rearPalletGap: clamp(Number.isFinite(Number(next.rearPalletGap)) ? Number(next.rearPalletGap) : 50, 0, 1000),
      traverseHeight: clamp(Number(next.traverseHeight) || 140, 50, 500),
      footHeight: Number(next.footHeight) > 0 ? clamp(Number(next.footHeight), 500, 30000) : null,
      endFrameHeight: Number(next.endFrameHeight)>0?Number(next.endFrameHeight):null,
      frameHeights: Array.isArray(next.frameHeights)?next.frameHeights.map(r=>({...r})):null,
      footWidth: clamp(Number(next.footWidth) || 120, 60, 300),
      showPallets: next.showPallets !== false,
      dimensionLabelScale: clamp(Number(next.dimensionLabelScale) || 1, .7, 1.5),
      dimensions: {
        traverseIncluded: next.dimensions?.traverseIncluded === true,
        levels: next.dimensions?.levels !== false,
        markers: next.dimensions?.markers !== false,
        eye: next.dimensions?.eye !== false,
        width: false,
        depth: next.dimensions?.depth !== false,
      },
      sectionWidth,
      footColor: next.footColor || "ral5010",
      traverseColor: next.traverseColor || "ral1007",
    };
  }

  update(next = {}, initial = false) {
    this.options=this.normalizeOptions({...this.options,...next});
    if(!this.models)return;
    while(this.content.children.length)this.content.remove(this.content.children[0]);
    this.dimensionLabels=[];
    this.frameDepthAnchors=null;
    const baseOptions=this.options;
    const moduleSpecs=Array.isArray(baseOptions.moduleOptions)&&baseOptions.moduleOptions.length
      ? baseOptions.moduleOptions.map((item)=>this.normalizeOptions({...baseOptions,...item,moduleCount:1,moduleOptions:null}))
      : Array.from({length:baseOptions.moduleCount},()=>baseOptions);
    const baseFrameDepth=Math.max(100,baseOptions.palletDepth-baseOptions.frontPalletGap-baseOptions.rearPalletGap);
    const rowCount=baseOptions.rowType==="double"?2:1;
    const positions=[],widthSegments=[];let totalRackWidth=0;
    moduleSpecs.forEach((spec,index)=>{
      const sectionScale=spec.sectionWidth/SOURCE_SECTION_WIDTH,frameWidth=2942.650634765625*sectionScale,leftAxis=SOURCE_CLEAR_LEFT*sectionScale;
      let moduleX=0;
      if(index>0){
        const previous=moduleSpecs[index-1],previousScale=previous.sectionWidth/SOURCE_SECTION_WIDTH;
        const previousRightAxis=positions[index-1]+SOURCE_CLEAR_LEFT*previousScale+previous.sectionWidth;
        moduleX=previousRightAxis-leftAxis;
      }
      const dimensionFrom=moduleX+leftAxis-spec.footWidth,dimensionWidth=spec.sectionWidth+2*spec.footWidth;
      positions.push(moduleX);widthSegments.push({from:dimensionFrom,to:dimensionFrom+dimensionWidth,count:spec.palletCount,width:dimensionWidth,clearWidth:spec.sectionWidth,footWidth:spec.footWidth});
      totalRackWidth=Math.max(totalRackWidth,moduleX+frameWidth);
    });
    for(let rowIndex=0;rowIndex<rowCount;rowIndex+=1){
      const row=new THREE.Group();row.name=`B2B ${rowIndex+1}. sıra`;
      if(rowIndex===0){row.position.y=0;}else{row.scale.y=-1;row.position.y=baseFrameDepth*2+baseOptions.rowGap;}
      moduleSpecs.forEach((spec,moduleIndex)=>{
        this.options=spec;
        const sectionScale=spec.sectionWidth/SOURCE_SECTION_WIDTH;
        const frameDepth=Math.max(100,spec.palletDepth-spec.frontPalletGap-spec.rearPalletGap),depthScale=frameDepth/(SOURCE_FRAME_DEPTH_MAX-SOURCE_FRAME_DEPTH_MIN);
        const targetHeight=Math.max(500,this.uprightHeight()),verticalScale=targetHeight/5006.16;
        const section=new THREE.Group();section.name=`B2B Değişken Bölüm ${moduleIndex+1}`;
        const frame=this.models.module.clone(true);this.stripFrameSupports(frame);frame.scale.set(sectionScale,depthScale,verticalScale);frame.position.y=-SOURCE_FRAME_DEPTH_MIN*depthScale;this.preserveUprightThickness(frame,sectionScale);this.applyRackMaterials(frame);section.add(frame);
        const explicit=spec.frameHeights?.[rowIndex],special=Math.max(targetHeight,Number(spec.endFrameHeight)||targetHeight);
        const left=Math.max(targetHeight,Number(explicit?.left)||(moduleIndex===0?special:targetHeight)),right=Math.max(targetHeight,Number(explicit?.right)||(moduleIndex===moduleSpecs.length-1?special:targetHeight));
        this.resizeEndFrames(frame,targetHeight,left,right);
        // Measure the structural uprights, never the pallet or base plates.
        frame.updateMatrixWorld(true);
        const bounds=new THREE.Box3();
        frame.traverse(object=>{
          if(!object.isMesh||!object.geometry)return;
          const name=(object.name||"").toLocaleUpperCase("tr-TR");
          if(!/AYAK|HRTD|UPRIGHT/.test(name))return;
          const box=new THREE.Box3().setFromObject(object);
          if(box.max.z-box.min.z<targetHeight*.5)return;
          bounds.union(box);
        });
        if(!bounds.isEmpty()){
          const front=rowIndex===0?bounds.min.y:baseFrameDepth*2+baseOptions.rowGap-bounds.max.y;
          const back=rowIndex===0?bounds.max.y:baseFrameDepth*2+baseOptions.rowGap-bounds.min.y;
          const side=positions[moduleIndex]+bounds.max.x;
          const previous=this.frameDepthAnchors;
          this.frameDepthAnchors={front:Math.min(previous?.front??front,front),back:Math.max(previous?.back??back,back),side:Math.max(previous?.side??side,side)};
        }
        this.addTraverses(section,sectionScale,depthScale);if(spec.showPallets)this.addLoads(section,sectionScale);
        section.position.x=positions[moduleIndex];row.add(section);
      });
      this.content.add(row);
    }
    this.options=baseOptions;
    if(rowCount===2)this.addStraightTies(0,baseFrameDepth,baseOptions.sectionWidth/SOURCE_SECTION_WIDTH,Math.max(500,this.uprightHeight()),moduleSpecs,positions);
    this.content.rotation.x=Math.PI/2;
    this.addDimensions(baseOptions.sectionWidth+120,totalRackWidth,widthSegments);
    this.content.updateMatrixWorld(true);this.addGround();this.fitCamera(initial?"perspective":this.view);
  }

  resizeEndFrames(root,normal,left,right){
    if(left===normal&&right===normal)return;
    // CAD frames rise along negative Z; keep the base (maximum Z) fixed.
    root.updateMatrixWorld(true);
    const bounds=new THREE.Box3().setFromObject(root),mid=(bounds.min.x+bounds.max.x)/2,point=new THREE.Vector3();
    root.traverse(object=>{
      if(!object.isMesh||!object.geometry?.attributes.position)return;
      const geometry=object.geometry.clone(),positions=geometry.attributes.position,inverse=object.matrixWorld.clone().invert();
      for(let i=0;i<positions.count;i++){
        point.fromBufferAttribute(positions,i).applyMatrix4(object.matrixWorld);
        point.z=bounds.max.z+(point.z-bounds.max.z)*(point.x<mid?left:right)/normal;
        point.applyMatrix4(inverse);positions.setXYZ(i,point.x,point.y,point.z);
      }
      positions.needsUpdate=true;geometry.computeVertexNormals();geometry.computeBoundingBox();geometry.computeBoundingSphere();object.geometry=geometry;
    });
  }

  preserveUprightThickness(root,sectionScale){
    const compensation=1/Math.max(.18,sectionScale);
    root.traverse((object)=>{
      if(!object.isMesh)return;
      const name=(object.name||"").toLocaleUpperCase("tr-TR");
      if(!(name.includes("AYAK")||name.includes("HRTD")||name.includes("UPRIGHT"))||!object.geometry)return;
      const geometry=object.geometry.clone();geometry.computeBoundingBox();
      const centerX=(geometry.boundingBox.min.x+geometry.boundingBox.max.x)/2;
      geometry.translate(-centerX,0,0);geometry.scale(compensation,1,1);geometry.translate(centerX,0,0);
      object.geometry=geometry;
    });
  }

  applyRackMaterials(root) {
    const footColor = COLORS[this.options.footColor] ?? COLORS.ral5010;
    const traverseColor = COLORS[this.options.traverseColor] ?? COLORS.ral1007;
    root.traverse((object) => {
      if (!object.isMesh) return;
      object.castShadow = true;
      object.receiveShadow = true;
      const isArray = Array.isArray(object.material);
      const materials = isArray ? object.material : [object.material];
      const changed = materials.map((source) => {
        const material = source.clone();
        const name = `${object.name || ""} ${material.name || ""}`.toLocaleUpperCase("tr-TR");
        if (name.includes("KONNEKTÖR")) {
          // CAD mating faces touch the upright. Bias only their rendered depth;
          // keep the actual connector geometry and mounting position unchanged.
          material.polygonOffset = true;
          material.polygonOffsetFactor = -1;
          material.polygonOffsetUnits = -1;
          object.receiveShadow = false;
        }
        if (name.includes("DİAGONEL") || name.includes("DIAGONEL") || name.includes("ÇAĞRAZ")) material.color.setHex(COLORS.galvanized);
        else if (name.includes("TRAVERS") || name.includes("KONNEKTÖR")) material.color.setHex(traverseColor);
        else if (name.includes("AYAK") || name.includes("HRTD")) material.color.setHex(footColor);
        material.metalness = 0.28;
        material.roughness = 0.62;
        material.envMapIntensity = 0.32;
        return material;
      });
      object.material = isArray ? changed : changed[0];
    });
  }

  stripFrameSupports(root) {
    const removals = [];
    root.traverse((object) => {
      const name = (object.name || "").toLocaleUpperCase("tr-TR");
      if (name.includes("TRAVERS") || name.includes("KONNEKTÖR")) removals.push(object);
    });
    removals.sort((a, b) => this.depth(b) - this.depth(a)).forEach((object) => object.parent?.remove(object));
  }

  addStraightTies(sectionPitch, frameDepth, sectionScale, targetHeight, moduleSpecs = null, modulePositions = null) {
    const gap = Math.max(1, this.options.rowGap);
    const layer = new THREE.Group();
    layer.name = "B2B Düz Arabağlar · SAC ARA BAĞ GLB";

    const makeTie = () => {
      const source = this.models.straightTie.clone(true);
      const bounds = new THREE.Box3().setFromObject(source);
      const center = bounds.getCenter(new THREE.Vector3());
      const size = bounds.getSize(new THREE.Vector3());
      // Gerçek SAC ARA BAĞ, iki arka ayağın iç bölgesini köprüler. 200 mm net
      // sıra aralığında iki uçtaki 70'er mm kulak ayak yan yüzlerine oturur.
      const endOverlap = 70;
      const targetLength = gap + endOverlap * 2;
      const oriented = new THREE.Group();
      oriented.name = "SAC ARA BAĞ · delik yüzlerine hizalı";
      source.position.copy(center).multiplyScalar(-1);
      oriented.add(source);
      oriented.rotation.z = -Math.PI / 2;
      oriented.scale.set(targetLength / Math.max(1, size.x), 1, 1);
      source.traverse((part) => {
        if (!part.isMesh) return;
        part.castShadow = true;
        part.receiveShadow = true;
        const materials = Array.isArray(part.material) ? part.material : [part.material];
        const galvanized = materials.map((base) => {
          const material = base.clone();
          material.color.setHex(COLORS.galvanized);
          material.metalness = 0.52;
          material.roughness = 0.34;
          material.envMapIntensity = 0.42;
          return material;
        });
        part.material = Array.isArray(part.material) ? galvanized : galvanized[0];
      });
      const tie = new THREE.Group();
      tie.userData.source = "SAC ARA BAĞ.glb";
      tie.userData.sourceSize = { x:size.x, y:size.y, z:size.z };
      tie.userData.clearRowGap = gap;
      tie.userData.mountingSpan = targetLength;
      tie.userData.endOverlap = endOverlap;
      tie.userData.mounting = "between-uprights-inner-zone-side-ear-bolted";
      tie.add(oriented);
      return tie;
    };

    const originalOptions=this.options,seen=new Set();
    const specs=Array.isArray(moduleSpecs)&&moduleSpecs.length?moduleSpecs:Array.from({length:this.options.moduleCount},()=>this.options);
    specs.forEach((spec,moduleIndex)=>{
      this.options=spec;
      const localScale=spec.sectionWidth/SOURCE_SECTION_WIDTH,moduleX=Array.isArray(modulePositions)?modulePositions[moduleIndex]:moduleIndex*sectionPitch;
      const leftX=SOURCE_CLEAR_LEFT*localScale,rightX=leftX+spec.sectionWidth,moduleHeight=Math.max(500,this.uprightHeight());
      const stopLevels=new Set((spec.accessories||[]).filter(item=>item.type==="palletStop").flatMap(item=>item.levels));
      const supports=[...stopLevels].flatMap(level=>{
        if(level===0)return spec.tunnelHeight>0?[]:[405];
        const lastLevel=spec.levels-(spec.firstPalletPosition==="traverse"?0:1);
        if(level>lastLevel||this.traverseBottom(level-1)<spec.tunnelHeight)return [];
        return [this.traverseTop(level-1)+100];
      });
      const standard=Array.from({length:spec.straightTieCount},(_,index)=>spec.straightTiePositions[index]||moduleHeight*(index+1)/(spec.straightTieCount+1));
      for(const height of supports){
        if(!standard.length)break;
        let nearest=0;
        for(let index=1;index<standard.length;index++)if(Math.abs(standard[index]-height)<Math.abs(standard[nearest]-height))nearest=index;
        standard.splice(nearest,1);
      }
      const positions=standard.sort((a,b)=>a-b);
      for(const [index,height] of positions.entries()){
        [leftX,rightX].forEach((x,side)=>{
          const worldX=moduleX+x,key=`${Math.round(worldX)}:${Math.round(height)}`;if(seen.has(key))return;seen.add(key);
          const tie=makeTie(),sourceThickness=Math.max(1,Number(tie.userData.sourceSize?.y)||22.5),sideFaceOffset=sourceThickness/2;
          tie.name=`Düz Arabağ ${index+1} · SAC ARA BAĞ · iç bağlantı`;
          tie.userData.sideFaceOffset=sideFaceOffset;
          tie.position.set(worldX+(side===0?-sideFaceOffset:sideFaceOffset),frameDepth+gap/2,-height);layer.add(tie);
        });
      }
    });
    this.options=originalOptions;
    this.content.add(layer);
  }

  addTraverses(section, sectionScale, depthScale) {
    const traverseCount = this.options.firstPalletPosition === "traverse" ? this.options.levels : Math.max(0, this.options.levels - 1);
    for (let level = 0; level < traverseCount; level += 1) {
      if (this.options.tunnelHeight > 0 && this.traverseTop(level) <= this.options.tunnelHeight) continue;
      const verticalScale = this.beamHeightAt(level) / SOURCE_TRAVERSE_BEAM_HEIGHT;
      [SOURCE_TRAVERSE_FRONT_OFFSET, SOURCE_TRAVERSE_BACK_OFFSET].forEach((depthOffset, side) => {
        const traverse = this.models.traverse.clone(true);
        traverse.name = `B2B Travers K${level + 1} ${side === 0 ? "Ön" : "Arka"}`;
        traverse.scale.set(sectionScale, depthScale, verticalScale);
        traverse.position.set(
          SOURCE_TRAVERSE_X_OFFSET * sectionScale,
          (depthOffset - SOURCE_FRAME_DEPTH_MIN) * depthScale,
          SOURCE_TRAVERSE_BEAM_BOTTOM * verticalScale - this.traverseBottom(level),
        );
        if (side === 0) {
          this.mirrorFrontTraverseDepth(traverse);
          this.mountFrontTraverseOnUprightFace(traverse);
        }
        this.applyRackMaterials(traverse);
        section.add(traverse);
      });
    }
  }

  mountFrontTraverseOnUprightFace(traverse) {
    traverse.userData.mountingFace = "upright-front-face";
  }

  mirrorFrontTraverseDepth(traverse) {
    const depthSum = SOURCE_TRAVERSE_DEPTH_MIN + SOURCE_TRAVERSE_DEPTH_MAX;
    traverse.traverse((part) => {
      if (!part.isMesh || !part.geometry) return;
      const geometry = part.geometry.clone();
      const positions = geometry.attributes.position;
      for (let index = 0; index < positions.count; index += 1) {
        positions.setY(index, depthSum - positions.getY(index));
      }
      if (geometry.index) {
        const triangles = geometry.index.array;
        for (let index = 0; index < triangles.length; index += 3) {
          const swap = triangles[index + 1];
          triangles[index + 1] = triangles[index + 2];
          triangles[index + 2] = swap;
        }
        geometry.index.needsUpdate = true;
      }
      positions.needsUpdate = true;
      geometry.computeVertexNormals();
      geometry.computeBoundingBox();
      geometry.computeBoundingSphere();
      part.geometry = geometry;
    });
    traverse.userData.depthMirrored = true;
  }

  hasPalletAt(level) {
    if(level===0&&this.options.firstPalletPosition==="ground"&&this.options.palletHeights[0]===0)return false;
    return !(this.options.tunnelHeight>0&&(level===0&&this.options.firstPalletPosition==="ground"||this.traverseBottom(this.options.firstPalletPosition==="traverse"?level:level-1)<this.options.tunnelHeight));
  }

  addLoads(section, sectionScale) {
    const { palletCount, palletWidth, palletDepth, palletHeight, levels, sectionWidth } = this.options;
    const gap = (sectionWidth - palletCount * palletWidth) / (palletCount + 1);
    for (let level = 0; level < levels; level += 1) {
      if(!this.hasPalletAt(level))continue;
      const loadBottom = this.loadBottom(level);
      for (let position = 0; position < palletCount; position += 1) {
        const x = SOURCE_CLEAR_LEFT * sectionScale + gap + position * (palletWidth + gap);
        const levelPalletHeight = this.palletHeightAt(level);
        const loadHeightScale = levelPalletHeight / 966.1927337646484;
        const loadDepthScale = palletDepth / (SOURCE_PALLET_DEPTH_MAX - SOURCE_PALLET_DEPTH_MIN);
        const load = this.models.pallet.clone(true);
        load.name = `B2B Paletli Yük K${level + 1}-${position + 1}`;
        load.position.set(x - 30.177644729614258, -this.options.frontPalletGap - SOURCE_PALLET_DEPTH_MIN * loadDepthScale, SOURCE_LOAD_BOTTOM * loadHeightScale - loadBottom);
        load.scale.set(
          palletWidth / 800,
          loadDepthScale,
          loadHeightScale,
        );
        this.applyUserPalletMaterials(load);
        section.add(load);
      }
    }
  }

  applyUserPalletMaterials(root) {
    root.traverse((object) => {
      if (!object.isMesh) return;
      object.castShadow = true;
      object.receiveShadow = true;
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      const changed = materials.map((source) => {
        const material = source.clone();
        const name = (object.name || "").toLocaleUpperCase("tr-TR");
        material.color.setHex(name.includes("KUTU") ? 0xc58b47 : 0x9a6028);
        material.metalness = 0.04;
        material.roughness = 0.94;
        material.envMapIntensity = 0.12;
        return material;
      });
      object.material = Array.isArray(object.material) ? changed : changed[0];
    });
  }

  levelStep() {
    return this.options.palletHeight + this.options.palletTraverseGap + this.options.traverseHeight;
  }

  palletHeightAt(level) {
    return this.options.palletHeights[level] ?? this.options.palletHeight;
  }

  clearanceAt(level) {
    return this.options.levelClearances[level] ?? this.options.palletTraverseGap;
  }

  loadBottom(level) {
    if (this.options.firstPalletPosition === "ground" && level === 0) return 0;
    const supportingTraverse = this.options.firstPalletPosition === "traverse" ? level : level - 1;
    return this.traverseBottom(supportingTraverse) + this.beamHeightAt(supportingTraverse);
  }

  beamHeightAt(level) { return this.options.traverseHeights[level] || this.options.traverseHeight; }

  traverseBottom(level) {
    if(Number.isFinite(this.options.traverseBottoms[level]))return this.options.traverseBottoms[level];
    if (this.options.firstPalletPosition === "traverse") {
      if (level === 0) return this.options.firstFloorGap;
      return this.loadBottom(level - 1) + this.palletHeightAt(level - 1) + this.clearanceAt(level - 1);
    }
    return this.loadBottom(level) + this.palletHeightAt(level) + this.clearanceAt(level);
  }

  addDimensions(sectionPitch, rackWidthOverride = null, widthSegments = null) {
    const layer = new THREE.Group();
    layer.name = "B2B 3D Ölçüler";
    const dimensionGroup = (name) => { const group=new THREE.Group();group.name=name;layer.add(group);return group; };
    const levelsLayer=dimensionGroup("Kat ölçüleri"),markersLayer=dimensionGroup("Kot ölçüleri"),eyeLayer=dimensionGroup("Göz ölçüsü"),widthLayer=dimensionGroup("Genişlik ölçüsü"),depthLayer=dimensionGroup("Derinlik ölçüsü");
    const sectionScale = this.options.sectionWidth / SOURCE_SECTION_WIDTH;
    const frameWidth = 2942.650634765625 * sectionScale;
    const rackWidth = Number(rackWidthOverride) > 0 ? Number(rackWidthOverride) : (this.options.moduleCount - 1) * sectionPitch + frameWidth;
    const rowCount = this.options.rowType === "double" ? 2 : 1;
    const frameDepth = Math.max(100, this.options.palletDepth - this.options.frontPalletGap - this.options.rearPalletGap);
    const rackDepth = rowCount * frameDepth + (rowCount - 1) * this.options.rowGap;
    const lineX = -Math.max(560, sectionPitch * 0.16), markerX = lineX - 850, frontY = rackDepth + 300;
    const traverseCount = this.options.firstPalletPosition === "traverse" ? this.options.levels : Math.max(0, this.options.levels - 1);

    if (this.options.dimensions.levels && traverseCount > 0) {
      const collectionFloors = Array.isArray(this.options.collectionFloors)
        ? this.options.collectionFloors
          .map((floor) => ({ ...floor, bottom:Math.max(0, Number(floor?.bottom) || 0) }))
          .filter((floor) => !(this.options.tunnelHeight > 0 && floor.bottom < this.options.tunnelHeight))
          .sort((left, right) => left.bottom - right.bottom)
        : [];
      if (this.options.dimensions.traverseIncluded) {
        const tops = Array.from({length:traverseCount},(_,level)=>({
          bottom:this.traverseBottom(level),top:this.traverseTop(level)
        })).filter(floor=>!(this.options.tunnelHeight>0&&floor.bottom<this.options.tunnelHeight));
        for(let index=0;index<tops.length;index++){
          const start=index===0?0:tops[index-1].top,end=tops[index].top;
          this.addVerticalDimension(levelsLayer,lineX,frontY,start,end,
            `${index===0?'Z – K1':'K'+index+' – K'+(index+1)} · ${this.dimensionValue(end-start)}`,0);
        }
      } else if (this.options.firstPalletPosition === "traverse" && collectionFloors.length) {
        const firstCollectionBottom = collectionFloors[0].bottom;
        if (firstCollectionBottom > 0) {
          this.addVerticalDimension(
            levelsLayer,
            lineX,
            frontY,
            0,
            firstCollectionBottom,
            `Z–TOPLAMA 1  ·  ${this.dimensionValue(firstCollectionBottom)}`,
            0,
          );
        }
        collectionFloors.forEach((floor, index) => {
          const nextBottom = collectionFloors[index + 1]?.bottom ?? this.traverseBottom(0);
          const floorHeightStart = floor.bottom + Math.max(0, Number(floor.zsHeight) || 0);
          if (nextBottom <= floorHeightStart) return;
          this.addVerticalDimension(
            levelsLayer,
            lineX,
            frontY,
            floorHeightStart,
            nextBottom,
            `TOPLAMA ${index + 1}  ·  ${this.dimensionValue(nextBottom - floorHeightStart)}`,
            0,
          );
        });
      } else {
        const firstLevelHeight = this.options.tunnelHeight>0?this.options.tunnelHeight:this.traverseBottom(0);
        if(this.options.tunnelHeight>0){const first=Array.from({length:traverseCount},(_,i)=>i).find(i=>this.traverseBottom(i)>=this.options.tunnelHeight);if(first!==undefined&&this.traverseBottom(first)>this.options.tunnelHeight)this.addVerticalDimension(levelsLayer,lineX,frontY,this.options.tunnelHeight,this.traverseBottom(first),`TÜNEL – K${first+1} · ${this.dimensionValue(this.traverseBottom(first)-this.options.tunnelHeight)}`,0);}
        this.addVerticalDimension(levelsLayer,lineX,frontY,0,firstLevelHeight,`${this.options.tunnelHeight > 0 ? "TÜNEL" : "Z+TRAVERS"}  ·  ${this.dimensionValue(firstLevelHeight)}`,0);
      }
      for (let level = 1; !this.options.dimensions.traverseIncluded && level < traverseCount; level += 1) {
        if(this.options.tunnelHeight>0&&this.traverseBottom(level-1)<this.options.tunnelHeight)continue;
        this.addVerticalDimension(
          levelsLayer,
          lineX,
          frontY,
          this.traverseTop(level - 1),
          this.traverseBottom(level),
          `K${level} – K${level+1}  ·  ${this.dimensionValue(this.traverseBottom(level) - this.traverseTop(level - 1))}`,
          0,
        );
      }
    }

    const topPallet = this.loadBottom(this.options.levels - 1) + this.palletHeightAt(this.options.levels - 1);
    if (this.options.dimensions.markers) {
      this.addLevelMarker(markersLayer, markerX, frontY, topPallet, `ÜST PALET KOTU  ·  ${this.dimensionValue(topPallet)}`, 0);
      const markerHeight=this.options.frameHeights?Math.max(this.uprightHeight(),...this.options.frameHeights.map(r=>Number(r.right)||0)):Math.max(this.uprightHeight(),Number(this.options.moduleOptions?.at(-1)?.endFrameHeight??this.options.endFrameHeight)||0);
      this.addLevelMarker(markersLayer, rackWidth + 1400, frontY, markerHeight, `AYAK BOYU  ·  ${this.dimensionValue(markerHeight)}`, rackWidth);
    }

    const eyeStart = SOURCE_CLEAR_LEFT * sectionScale;
    if (this.options.dimensions.eye) {
      if (Array.isArray(widthSegments) && widthSegments.length > 1) widthSegments.forEach((segment)=>{const from=segment.from+(Number(segment.footWidth)||120);this.addHorizontalDimension(eyeLayer,from,from+segment.clearWidth,rackDepth+360,0,this.dimensionValue(segment.clearWidth));});
      else this.addHorizontalDimension(eyeLayer, eyeStart, eyeStart + this.options.sectionWidth, rackDepth + 360, 0, this.dimensionValue(this.options.sectionWidth));
    }
    if (this.options.dimensions.width) {
      if (Array.isArray(widthSegments) && widthSegments.length) {
        widthSegments.forEach((segment,index) => this.addHorizontalDimension(widthLayer, segment.from, segment.to, rackDepth + 650 + index * 520, 0, `GENİŞLİK  ·  ${this.dimensionValue(segment.width)}`));
      } else this.addHorizontalDimension(widthLayer, 0, rackWidth, rackDepth + 650, 0, `GENİŞLİK  ·  ${this.dimensionValue(rackWidth)}`);
    }
    if (this.options.dimensions.depth) {
      const anchor=this.frameDepthAnchors||{front:0,back:rackDepth,side:rackWidth};
      this.addDepthDimension(depthLayer,anchor.side+420,anchor.front,anchor.back,0,
        `${rowCount===2?'TOPLAM AYAK DERİNLİĞİ':'AYAK DERİNLİĞİ'}  ·  ${this.dimensionValue(rackDepth)}`,anchor.side);
    }
    this.content.add(layer);
  }

  dimensionValue(value) {
    return `${Math.round(value).toLocaleString("tr-TR")} mm`;
  }

  traverseTop(level) {
    return this.traverseBottom(level) + this.beamHeightAt(level);
  }

  dimensionMaterial() {
    return new THREE.LineBasicMaterial({ color:0x2b6f91, depthTest:false, transparent:true, opacity:.92 });
  }

  addLine(layer, points) {
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), this.dimensionMaterial());
    line.renderOrder = 100;
    layer.add(line);
  }

  addPoint(layer, position) {
    const marker = new THREE.Mesh(
      new THREE.SphereGeometry(24, 12, 8),
      new THREE.MeshBasicMaterial({ color:0x2b6f91, depthTest:false }),
    );
    marker.position.copy(position);
    marker.renderOrder = 102;
    layer.add(marker);
  }

  addVerticalDimension(layer, x, y, from, to, label, witnessX) {
    const bottom = new THREE.Vector3(x, y, -from), top = new THREE.Vector3(x, y, -to);
    this.addLine(layer, [bottom, top]);
    this.addLine(layer, [bottom, new THREE.Vector3(witnessX, y, -from)]);
    this.addLine(layer, [top, new THREE.Vector3(witnessX, y, -to)]);
    const arrow = 92;
    this.addLine(layer, [new THREE.Vector3(x - arrow, y, -from - arrow), bottom, new THREE.Vector3(x + arrow, y, -from - arrow)]);
    this.addLine(layer, [new THREE.Vector3(x - arrow, y, -to + arrow), top, new THREE.Vector3(x + arrow, y, -to + arrow)]);
    this.addPoint(layer, bottom); this.addPoint(layer, top);
    this.addDimensionLabel(layer, x - 380, y, (from + to) / 2, label, 700);
  }

  addLevelMarker(layer, x, y, height, label, witnessX) {
    const point = new THREE.Vector3(witnessX, y, -height);
    this.addLine(layer, [new THREE.Vector3(x, y, -height), point]);
    this.addPoint(layer, point);
    this.addDimensionLabel(layer, x - 420, y, height, label, 820);
  }

  addHorizontalDimension(layer, from, to, y, height, label) {
    const left = new THREE.Vector3(from, y, -height), right = new THREE.Vector3(to, y, -height), arrow = 92;
    this.addLine(layer, [left, right]);
    this.addLine(layer, [left, new THREE.Vector3(from, 0, -height)]);
    this.addLine(layer, [right, new THREE.Vector3(to, 0, -height)]);
    this.addLine(layer, [new THREE.Vector3(from + arrow, y - arrow, -height), left, new THREE.Vector3(from + arrow, y + arrow, -height)]);
    this.addLine(layer, [new THREE.Vector3(to - arrow, y - arrow, -height), right, new THREE.Vector3(to - arrow, y + arrow, -height)]);
    this.addPoint(layer, left); this.addPoint(layer, right);
    const labelWidth = Math.max(350, Math.min(600, (to - from) / 2.3));
    this.addDimensionLabelAt(layer, (from + to) / 2, y - 145, -height, label, labelWidth);
  }

  addDepthDimension(layer, x, from, to, height, label, anchorX = 0) {
    const front = new THREE.Vector3(x, from, -height), back = new THREE.Vector3(x, to, -height), arrow = 92;
    this.addLine(layer, [front, back]);
    this.addLine(layer, [new THREE.Vector3(anchorX, from, -height), front]);
    this.addLine(layer, [new THREE.Vector3(anchorX, to, -height), back]);
    this.addLine(layer, [new THREE.Vector3(x - arrow, from + arrow, -height), front, new THREE.Vector3(x + arrow, from + arrow, -height)]);
    this.addLine(layer, [new THREE.Vector3(x - arrow, to - arrow, -height), back, new THREE.Vector3(x + arrow, to - arrow, -height)]);
    this.addPoint(layer, front); this.addPoint(layer, back);
    if (!this.canvas.id) this.addReportDepthLabel(layer, x + 320, (from + to) / 2, -height, label);
    else this.addDimensionLabelAt(layer, x + 320, (from + to) / 2, -height, label, 620);
  }


  addReportDepthLabel(layer, x, y, z, text) {
    // Report preview and PDF share this texture; keep the measurement on its own line.
    const canvas = document.createElement("canvas"), width = 1000, height = 210, scale = 3;
    canvas.width = width * scale; canvas.height = height * scale;
    const context = canvas.getContext("2d"); context.scale(scale, scale);
    const language = () => this.reportLanguage || this.options.language || document.documentElement.lang;
    const paint = () => {
      const localized = String(window.rafexDimensionText?.(text, language()) || text);
      const separator = localized.lastIndexOf("·");
      const title = separator < 0 ? localized : localized.slice(0, separator).trim();
      const value = separator < 0 ? "" : localized.slice(separator + 1).trim();
      context.clearRect(0, 0, width, height);
      context.fillStyle = "rgba(5,40,72,.98)"; context.beginPath(); context.roundRect(0, 0, width, height, 18); context.fill();
      context.strokeStyle = "#3e8fb2"; context.lineWidth = 3; context.stroke();
      context.textAlign = "center"; context.textBaseline = "middle";
      let fontSize = 44; context.font = `600 ${fontSize}px Arial`;
      while (context.measureText(title).width > width - 64 && fontSize > 30) context.font = `600 ${--fontSize}px Arial`;
      context.fillStyle = "#d8edf7"; context.fillText(title, width / 2, 61);
      context.font = "700 82px Arial"; context.fillStyle = "#fff"; context.fillText(value, width / 2, 143);
    };
    paint();
    const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = Math.min(16, this.renderer.capabilities.getMaxAnisotropy());
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, depthTest: false, transparent: true }));
    let previousLanguage = language();
    sprite.onBeforeRender = () => { if (previousLanguage !== language()) { previousLanguage = language(); paint(); texture.needsUpdate = true; } };
    const userScale = this.options.dimensionLabelScale || 1;
    sprite.position.set(x, y, z); sprite.scale.set(1240 * userScale, 260.4 * userScale, 1);
    sprite.userData.dimensionLabel = true; sprite.userData.baseScale = sprite.scale.clone();
    sprite.renderOrder = 101; this.dimensionLabels.push(sprite); layer.add(sprite);
  }

  addDimensionLabel(layer, x, y, height, text, width = 800) {
    this.addDimensionLabelAt(layer, x, y, -height, text, width);
  }

  addDimensionLabelAt(layer, x, y, z, text, width = 800) {
    const canvas = document.createElement("canvas"), scale = 4, dimensionScale = 1.5, labelWidth = width * dimensionScale, labelHeight = 105 * dimensionScale;
    canvas.width = labelWidth * scale; canvas.height = labelHeight * scale;
    const context = canvas.getContext("2d");
    const markerText = String(text).startsWith("ÜST PALET KOTU") || String(text).startsWith("AYAK BOYU");
    const fontSize = markerText ? 72 : 84;
    context.scale(scale, scale); context.font = `900 ${fontSize}px Arial`;
    context.fillStyle = "rgba(5,40,72,.98)"; context.beginPath(); context.roundRect(0, 0, labelWidth, labelHeight, 18); context.fill();
    context.strokeStyle = "#3e8fb2"; context.lineWidth = 4; context.stroke();
    const localizedText = window.rafexDimensionText?.(text, this.reportLanguage || this.options.language || document.documentElement.lang) || text;
    context.fillStyle = "#fff"; context.textAlign = "center"; context.textBaseline = "middle"; context.fillText(localizedText, labelWidth / 2, labelHeight / 2, labelWidth - 36);
    const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = Math.min(16, this.renderer.capabilities.getMaxAnisotropy());
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map:texture, depthTest:false, transparent:true }));
    let labelLanguage = this.reportLanguage || this.options.language || document.documentElement.lang;
    sprite.onBeforeRender = () => {
      const language = this.reportLanguage || this.options.language || document.documentElement.lang;
      if (language === labelLanguage) return;
      labelLanguage = language;
      context.clearRect(0, 0, labelWidth, labelHeight);
      context.fillStyle = 'rgba(5,40,72,.98)'; context.beginPath(); context.roundRect(0, 0, labelWidth, labelHeight, 18); context.fill(); context.stroke();
      context.fillStyle = '#fff'; context.fillText(window.rafexDimensionText?.(text, language) || text, labelWidth / 2, labelHeight / 2, labelWidth - 36);
      texture.needsUpdate = true;
    };
    const userScale = this.options.dimensionLabelScale || 1;
    sprite.position.set(x, y, z); sprite.scale.set(width * 1.85 * userScale, 220 * userScale, 1); sprite.userData.dimensionLabel=true;sprite.userData.baseScale=sprite.scale.clone();sprite.renderOrder = 101;this.dimensionLabels.push(sprite);layer.add(sprite);
  }

  uprightHeight() {
    return this.options.footHeight || (this.loadBottom(this.options.levels - 1) + this.options.lastPalletOverlap);
  }

  contentBounds() {
    const bounds = new THREE.Box3().setFromObject(this.content);
    if (!this.canvas.id && this.options.dimensions?.depth) bounds.min.y -= 320;
    return bounds;
  }

  addGround() {
    const bounds = this.contentBounds();
    const size = bounds.getSize(new THREE.Vector3());
    const center = bounds.getCenter(new THREE.Vector3());
    this.ground.geometry.dispose();
    this.ground.geometry = new THREE.PlaneGeometry(Math.max(size.x * 1.55, 7000), Math.max(size.z * 2.4, 7000));
    this.ground.position.set(center.x, bounds.min.y - 12, center.z);
  }

  fitCamera(view = "perspective") {
    this.view = view;
    const bounds = this.contentBounds();
    if (bounds.isEmpty()) return;
    const size = bounds.getSize(new THREE.Vector3());
    const center = bounds.getCenter(new THREE.Vector3());
    const vFov = THREE.MathUtils.degToRad(this.camera.fov);
    const fitHeight = size.y / (2 * Math.tan(vFov / 2));
    const fitWidth = size.x / (2 * Math.tan(vFov / 2) * Math.max(this.camera.aspect, 0.25));
    const distance = Math.max(fitHeight, fitWidth, size.z * 1.2) * 1.28;
    let direction;
    if (view === "front") direction = new THREE.Vector3(0, 0.04, 1);
    else if (view === "side") direction = new THREE.Vector3(1, 0.04, 0);
    else direction = new THREE.Vector3(0.86, 0.48, 1);
    direction.normalize();
    this.camera.position.copy(center).addScaledVector(direction, distance);
    this.camera.near = Math.max(5, distance / 500);
    this.camera.far = Math.max(200000, distance * 12);
    this.camera.updateProjectionMatrix();
    this.controls.target.copy(center);
    this.controls.update();
  }

  setView(view) {
    this.fitCamera(view);
  }

  setAutoRotate(enabled) {
    this.controls.autoRotate = Boolean(enabled);
    this.controls.update();
  }

  zoom(factor) {
    const direction = this.camera.position.clone().sub(this.controls.target);
    const distance = clamp(direction.length() * factor, this.controls.minDistance, this.controls.maxDistance);
    this.camera.position.copy(this.controls.target).add(direction.setLength(distance));
    this.controls.update();
  }

  setCameraAngles(azimuth = 35, elevation = 28) {
    const bounds = this.contentBounds();
    if (bounds.isEmpty()) return;
    const center = bounds.getCenter(new THREE.Vector3());
    const radius = Math.max(this.camera.position.distanceTo(this.controls.target), 1000);
    const theta = THREE.MathUtils.degToRad(Number(azimuth) || 0);
    const phi = THREE.MathUtils.degToRad(clamp(Number(elevation) || 0, -80, 80));
    this.camera.position.set(
      center.x + radius * Math.cos(phi) * Math.sin(theta),
      center.y + radius * Math.sin(phi),
      center.z + radius * Math.cos(phi) * Math.cos(theta),
    );
    this.controls.target.copy(center);
    this.controls.update();
  }

  onResize() {
    const rect = this.canvas.getBoundingClientRect();
    const width = Math.max(1, Math.round(rect.width));
    const height = Math.max(1, Math.round(rect.height));
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }

  animate() {
    if (this.destroyed) return;
    this.controls.update();
    this.dimensionLabels.forEach((object)=>{object.getWorldPosition(this.dimensionWorldPosition).applyMatrix4(this.camera.matrixWorldInverse);const base=object.userData.baseScale,depth=Math.max(1,-this.dimensionWorldPosition.z),height=Math.max(1,this.canvas.clientHeight),ratio=2*depth*Math.tan(THREE.MathUtils.degToRad(this.camera.fov/2))*28/(height*220);object.scale.set(base.x*ratio,base.y*ratio,1);});
    this.renderer.render(this.scene, this.camera);
    requestAnimationFrame(this.animate);
  }

  destroy() {
    this.destroyed = true;
    this.resizeObserver.disconnect();
    this.controls.dispose();
    this.renderer.dispose();
  }
}


async function captureB2BViews(options = {}, settings = {}) {
  options = { ...options, language: settings.language || options.language || document.getElementById('m2ReportLanguage')?.value || document.documentElement.lang };
  const width = Math.max(640, Math.round(Number(settings.width) || 1200));
  const height = Math.max(480, Math.round(Number(settings.height) || 760));
  const host = document.createElement("div");
  host.setAttribute("aria-hidden", "true");
  host.style.cssText = `position:fixed;left:-100000px;top:0;width:${width}px;height:${height}px;overflow:hidden;pointer-events:none`;
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "display:block;width:100%;height:100%";
  host.appendChild(canvas);
  document.body.appendChild(host);

  let viewer;
  try {
    const ready = new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error("B2B 3D kesiti zaman aşımına uğradı.")), 20000);
      canvas.addEventListener("b2b-viewer-ready", () => { clearTimeout(timeout); resolve(); }, { once:true });
      canvas.addEventListener("b2b-viewer-error", (event) => { clearTimeout(timeout); reject(new Error(event.detail?.message || "B2B 3D kesiti oluşturulamadı.")); }, { once:true });
    });
    viewer = new B2BViewer(canvas, options);
    await ready;
    viewer.renderer.setPixelRatio(clamp(Number(settings.pixelRatio) || 2, 1, 2.5));
    viewer.onResize();
    viewer.setAutoRotate(false);
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

    const take = (view, dimensions) => {
      viewer.update({ ...options, dimensions: { traverseIncluded: options.dimensions?.traverseIncluded === true, ...dimensions } }, false);
      viewer.dimensionLabels.forEach((label) => {
        const baseScale = label?.userData?.baseScale;
        if (!baseScale || label.userData.rafexCaptureScaleApplied) return;
        baseScale.multiplyScalar(1.5);
        label.scale.copy(baseScale);
        label.userData.rafexCaptureScaleApplied = true;
      });
      viewer.setView(view);
      viewer.zoom(clamp(Number(settings.cameraPadding)||1.16,.72,1.6));
      viewer.controls.update();
      viewer.renderer.render(viewer.scene, viewer.camera);
      return canvas.toDataURL("image/png");
    };

    return {
      front: take("front", settings.frontDimensions || { levels:true, markers:true, eye:true, width:false, depth:false }),
      side: take("side", settings.sideDimensions || { levels:false, markers:false, eye:false, width:false, depth:true }),
    };
  } finally {
    viewer?.destroy();
    host.remove();
  }
}

let active = null;
window.RafexB2BViewer = {
  preloadLayoutAssets(){
    if(!layoutAssetWarmup592)layoutAssetWarmup592=(async()=>{
      const model=Object.create(B2BViewer.prototype);
      Object.assign(model,{destroyed:false,options:model.normalizeOptions({}),emit(){},update(){}});
      await model.load();if(!model.models)throw Error('B2B CAD modelleri yüklenemedi.');
    })().catch(error=>{layoutAssetWarmup592=null;throw error;});
    return layoutAssetWarmup592;
  },
  async layoutAccessoryGeometry(options,seating=null){
    const model=Object.create(B2BViewer.prototype),content=new THREE.Group();let failure=null;
    Object.assign(model,{content,canvas:{id:'layout-accessories'},destroyed:false,options:model.normalizeOptions({...options,moduleCount:1,moduleOptions:null,showPallets:false}),emit(name,detail){if(name==='b2b-viewer-error')failure=detail?.message;},addDimensions(){},addGround(){},fitCamera(){}});
    model.update=()=>{};await model.load();delete model.update;if(!model.models)throw Error(failure||'Aksesuar CAD modelleri yüklenemedi');
    const sharedGeometry=new Set(),sharedMaterials=new Set();for(const root of Object.values(model.models))root.traverse(m=>{if(m.isMesh){sharedGeometry.add(m.geometry);for(const mat of Array.isArray(m.material)?m.material:[m.material])sharedMaterials.add(mat);}});
    if(seating?.frameDepth>0&&typeof model.accessoryTraverseSpan==='function'){const nativeSpan=model.accessoryTraverseSpan;model.accessoryTraverseSpan=function(section,level){const span=nativeSpan.call(this,section,level);if(!span)return span;const frame=section.children.find(child=>!/^B2B Travers /.test(child.name)&&child.getObjectByProperty('isMesh',true));const bounds=frame?new THREE.Box3().setFromObject(frame):null,centerY=bounds&&!bounds.isEmpty()?(bounds.min.y+bounds.max.y)/2:span.centerY,depth=seating.frameDepth,beamDepth=seating.beamDepth||63;return {...span,seatZ:seating.seatZ?.[Number(level)-1]??span.seatZ,centerY,outerStartY:centerY-depth/2,outerEndY:centerY+depth/2,outerDepth:depth,innerStartY:centerY-depth/2+beamDepth,innerEndY:centerY+depth/2-beamDepth,centerDepth:Math.max(1,depth-beamDepth)};};}
    if(seating?.frameDepth>0&&typeof model.centerAccessoryBetweenTraverses==='function'){const nativeCenter=model.centerAccessoryBetweenTraverses;model.centerAccessoryBetweenTraverses=function(object,section,level,depth){return nativeCenter.call(this,object,section,level,/^Tava /.test(object.name)?Math.max(1,seating.frameDepth-(seating.beamDepth||63)):depth);};}
    const result=[];
    try{model.update(model.options,true);content.updateMatrixWorld(true);const frame=new THREE.Box3();content.traverse(m=>{if(m.isMesh&&/AYAK|HRTD|UPRIGHT/i.test(m.name)){const b=new THREE.Box3().setFromObject(m);if(b.max.y-b.min.y>model.options.footHeight*.5)frame.union(b);}});if(frame.isEmpty())frame.setFromObject(content);const center=frame.getCenter(new THREE.Vector3());
      content.traverse(m=>{if(!m.isMesh)return;let accessory=false,wire=null,tray=null,stop=false;for(let at=m;at&&at!==content;at=at.parent)if(/Palet Dayama|H Travers|^Tava |Toplama|Kat Teli|^Düz Arabağ /i.test(at.name)){accessory=true;if(/Palet Dayama/i.test(at.name))stop=true;if(/Kat Teli/i.test(at.name))wire=at;if(/(?:^Tava |Toplama Tava)/i.test(at.name))tray=at;}if(!accessory)return;const g=m.geometry.clone().applyMatrix4(m.matrixWorld);if(m.matrixWorld.determinant()<0){if(!g.index)g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i));const ix=g.index.array;for(let i=0;i<ix.length;i+=3)[ix[i+1],ix[i+2]]=[ix[i+2],ix[i+1]];}g.translate(-center.x,0,-center.z);if((wire||tray)&&seating?.frameDepth>0){const b=new THREE.Box3().setFromObject(wire||tray),z=(b.min.z+b.max.z)/2-center.z,depth=b.max.z-b.min.z,target=(seating.rowCenters||[z]).reduce((a,v)=>Math.abs(v-z)<Math.abs(a-z)?v:a,(seating.rowCenters||[z])[0]);if(depth>0){g.translate(0,0,-z);g.scale(1,1,(tray?Math.max(1,seating.frameDepth-(seating.beamDepth||63)+20):seating.frameDepth)/depth);g.translate(0,0,target);}}g.scale(.001,.001,.001);g.computeBoundingBox();g.computeBoundingSphere();const mat=Array.isArray(m.material)?m.material[0]:m.material;result.push({geometry:g,color:m.userData.palletStopSupportTie?0xaeb8bd:stop?(m.userData.palletStopColor??COLORS[model.options.traverseColor]??COLORS.ral1007):tray?0xaeb8bd:(mat?.color?.getHex?.()??0xaeb8bd),palletStop:stop&&!m.userData.palletStopSupportTie,name:m.name,sourceKey:m.geometry.uuid+JSON.stringify([0,1,2,4,5,6,8,9,10].map(i=>m.matrixWorld.elements[i]))+JSON.stringify([!!tray,!!wire,seating?.frameDepth,seating?.beamDepth])});});return result;
    }finally{const gs=new Set(),ms=new Set();content.traverse(m=>{if(m.isMesh){if(!sharedGeometry.has(m.geometry))gs.add(m.geometry);for(const mat of Array.isArray(m.material)?m.material:[m.material])if(!sharedMaterials.has(mat))ms.add(mat);}});gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());content.clear();}
  },

  palletCapacity(options) {
    const model=Object.create(B2BViewer.prototype);model.options=model.normalizeOptions({...options,moduleCount:1,moduleOptions:null});
    const occupied=Array.from({length:model.options.levels},(_,level)=>level).filter(level=>model.hasPalletAt(level));
    return occupied.length*model.options.palletCount*(model.options.rowType==='double'?2:1);
  },
  getSavedDetail() { return active?.canvas?.id === 'b2bMain3DCanvas' ? JSON.parse(JSON.stringify(active.options)) : null; },
  mount(canvas, options) {
    // Customize owns a detached scene; legacy recovery hooks must not take its canvas.
    if (canvas?.id === 'm2CustomizeCanvas' && window.rafexMountB2BCustomizeViewerV118) return null;
    if (!(canvas instanceof HTMLCanvasElement)) throw new Error("B2B 3D tuvali bulunamadı.");
    active?.destroy();
    active = new B2BViewer(canvas, options);
    if (canvas.id === "b2bMain3DCanvas") window.rafexDetailMouseV293?.(active, canvas);
    return active;
  },
  update(options) {
    active?.update(options);
  },
  setView(view) {
    active?.setView(view);
  },
  zoom(factor) {
    active?.zoom(factor);
  },
  setAutoRotate(enabled) {
    active?.setAutoRotate(enabled);
  },
  setCameraAngles(azimuth, elevation) {
    active?.setCameraAngles(azimuth, elevation);
  },
  getActiveViewer() {
    return active;
  },
  destroy() {
    active?.destroy();
    active = null;
  },
  captureViews(options, settings) {
    return captureB2BViews(options, settings);
  },
};

window.dispatchEvent(new CustomEvent("rafex-b2b-viewer-ready"));
