const fs = require('node:fs');

function replaceRequired(source, from, to, label) {
  if (!source.includes(from)) throw new Error(`${label} bulunamadı.`);
  return source.replace(from, to);
}

const viewerPath = 'client/b2b-viewer.entry.js';
let viewer = fs.readFileSync(viewerPath, 'utf8');
viewer = replaceRequired(
  viewer,
  '    for(let rowIndex=0;rowIndex<rowCount;rowIndex+=1){\n      const row=new THREE.Group();row.name=`B2B ${rowIndex+1}. sıra`;',
  '    for(let rowIndex=0;rowIndex<rowCount;rowIndex+=1){\n      this.accessoryRowIndex=rowIndex;\n      const row=new THREE.Group();row.name=`B2B ${rowIndex+1}. sıra`;',
  'B2B sıra indeksi',
);
fs.writeFileSync(viewerPath, viewer);

const buildPath = 'scripts/build.sh';
let build = fs.readFileSync(buildPath, 'utf8');

build = replaceRequired(
  build,
  'const ASSET_VERSION = "b2b-accessories-599";',
  'const ASSET_VERSION = "b2b-accessories-601";',
  'B2B aksesuar asset sürümü',
);

const nameFixes = [
  ['stop.name = `Palet Dayama K${humanLevel}`;', 'stop.name = "Palet Dayama K" + humanLevel;'],
  ['h.name = `H Travers K${humanLevel}`;', 'h.name = "H Travers K" + humanLevel;'],
  ['tray.name = `Tava K${humanLevel}-${pieceIndex + 1} · ${pieceWidth} mm`;', 'tray.name = "Tava K" + humanLevel + "-" + (pieceIndex + 1) + " · " + pieceWidth + " mm";'],
];
for (const [from, to] of nameFixes) build = replaceRequired(build, from, to, `Aksesuar isim satırı: ${from}`);

build = replaceRequired(
  build,
  '  accessoryModel(source, targetSize, swapXY = false) {',
  '  accessoryModel(source, targetSize, swapXY = false, rotate180 = false) {',
  'Aksesuar model yön parametresi',
);
build = replaceRequired(
  build,
  '    if (swapXY) oriented.rotation.z = -Math.PI / 2;',
  '    if (swapXY) oriented.rotation.z = -Math.PI / 2;\n    if (rotate180) oriented.rotation.z += Math.PI;',
  'Aksesuar 180 derece yönü',
);

build = replaceRequired(
  build,
  '    return oriented;\n  }\n\n  trayPiecePlan(clearWidth, requestedWidth) {',
  `    return oriented;
  }

  palletStopUprightPair(section, rear) {
    const posts = [];
    const frame = section.children[0];
    frame.updateMatrixWorld(true);
    frame.traverse(post => {
      if (!post.isMesh || !/AYAK|HRTD|UPRIGHT/i.test(post.name)) return;
      const bounds = new THREE.Box3().setFromObject(post);
      const size = bounds.getSize(new THREE.Vector3());
      if (size.z < 500 || size.x > 250 || size.y > 250) return;
      posts.push({bounds, center:bounds.getCenter(new THREE.Vector3())});
    });
    const station = posts.reduce((value,post) => rear ? Math.max(value,post.center.y) : Math.min(value,post.center.y), rear ? -Infinity : Infinity);
    return posts.filter(post => Math.abs(post.center.y - station) < 25).sort((a,b) => a.center.x - b.center.x);
  }

  placePalletStop(section, targetWidth, leftEdge, frameDepth, supportHeight) {
    const doubleRow = this.options.rowType === "double";
    const pair = this.palletStopUprightPair(section, doubleRow);
    const left = pair[0], right = pair.at(-1);
    const mountCenter = frameDepth + this.options.rowGap / 2;
    const mounting = left && right && left !== right ? {
      depthScale: doubleRow ? Math.max(1, 2 * (mountCenter - (left.center.y + right.center.y) / 2)) / 325 : 1,
      leftOffset: left.bounds.max.x - leftEdge,
      rightOffset: right.bounds.min.x - leftEdge - targetWidth
    } : null;
    const stop = this.palletStopMount(targetWidth, doubleRow, mounting);
    // The reference uses the outside face for single rows and the tie axis for double rows.
    const depth = doubleRow ? mountCenter : (left ? left.bounds.min.y : 116) - 128;
    const height = supportHeight == null ? (doubleRow ? 405 : 353) : supportHeight + (doubleRow ? 100 : 78);
    stop.position.set(leftEdge, depth, -height);
    return stop;
  }

  palletStopMount(targetWidth, doubleRow = false, mounting = null) {
    const source = doubleRow ? this.models.doublePalletStop : this.models.palletStop;
    source.updateMatrixWorld(true);
    const group = new THREE.Group();
    const profileWidth = 2700;
    const [profileMinX, mountDepth, mountZ] = doubleRow
      ? [20.11297, 331.24977, -47.97376]
      : [122.42816, 42.07736, -3960.02441];
    source.traverse(part => {
      if (!part.isMesh) return;
      const name = (part.name || "").replace(/_/g, " ").toUpperCase();
      const isProfile = name.includes("TC PROFIL"), isBracket = name.includes("L PARÇA") || name.includes("L PARCA");
      const isTie = doubleRow && (name.includes("SAC ARA BAĞ") || name.includes("SAC ARA BAG"));
      if (!isProfile && !isBracket && !isTie) return;
      const geometry = part.geometry.clone().applyMatrix4(part.matrixWorld);
      geometry.computeBoundingBox();
      const rightMount = !isProfile && geometry.boundingBox.min.x > profileMinX + profileWidth / 2;
      geometry.translate(-profileMinX, -mountDepth, -mountZ);
      if (isProfile) geometry.scale(targetWidth / profileWidth, 1, 1);
      if (rightMount) geometry.translate(targetWidth - profileWidth, 0, 0);
      if (!isProfile && mounting) geometry.translate(rightMount ? mounting.rightOffset : mounting.leftOffset, 0, 0);
      if (isTie) geometry.scale(1, mounting?.depthScale ?? (Math.max(0, this.options.rowGap) + 140) / 340, 1);
      const mesh = new THREE.Mesh(geometry, part.material);
      mesh.name = isTie ? "Düz Arabağ · Palet dayama bağlantısı" : isProfile ? "Palet Dayama Profili" : "L Parçası";
      if (isTie) mesh.userData.palletStopSupportTie = true;
      group.add(mesh);
    });
    return group;
  }

  trayPiecePlan(clearWidth, requestedWidth) {`,
  'Çift sıra palet dayama model yöntemi',
);

build = replaceRequired(
  build,
  '          ...(item.type === "tray" ? { width: [200,250,300].includes(Number(item.width)) ? Number(item.width) : 300 } : {}),',
  '          ...(item.type === "tray" ? { width: [200,250].includes(Number(item.width)) ? Number(item.width) : 250 } : {}),',
  'Tava normalize ölçüleri',
);

build = replaceRequired(
  build,
  '    const depthInner = Math.max(100, frameDepth - 30);',
  '    const betweenDepth = 1100;\n    const betweenCenterY = ((SOURCE_TRAVERSE_FRONT_OFFSET + SOURCE_TRAVERSE_BACK_OFFSET) / 2) * depthScale;\n    const betweenStartY = betweenCenterY - betweenDepth / 2;',
  'Travers arası aksesuar derinliği',
);

build = replaceRequired(
  build,
  '          const stop = this.accessoryModel(this.models.palletStop, { x:clearWidth, y:163 * depthScale, z:90 }, false);',
  '          if (this.options.rowType === "double" && this.accessoryRowIndex !== 0) return;\n          const stop = this.placePalletStop(section, clearWidth, clearLeft, frameDepth, this.traverseTop(level));',
  'Çift sıra palet dayama adedi ve modeli',
);

build = replaceRequired(
  build,
  '          stop.position.set(clearLeft - 4 * sectionScale, 42 * depthScale, -(supportTop + 40));',
  '          // Pallet stop placement follows its selected reference assembly.',
  'Çift sıra palet dayama orta konumu',
);

build = replaceRequired(
  build,
  '          const h = this.accessoryModel(this.models.hTraverse, { x:targetX, y:depthInner, z:89 }, true);',
  '          const h = this.accessoryModel(this.models.hTraverse, { x:targetX, y:betweenDepth, z:89 }, true, true);',
  'H travers boyu ve kanca yönü',
);

build = replaceRequired(
  build,
  '          h.position.set(clearLeft + 50 * sectionScale, 162 * depthScale, -this.traverseBottom(level));',
  '          h.position.set(clearLeft + 50 * sectionScale, betweenStartY, -this.traverseBottom(level));',
  'H travers travers arası konumu',
);

build = replaceRequired(
  build,
  '            const tray = this.accessoryModel(this.models.tray, { x:pieceWidth, y:depthInner, z:45 }, true);',
  '            const tray = this.accessoryModel(this.models.tray, { x:pieceWidth, y:betweenDepth, z:45 }, true);',
  'Tava 1100 mm sabit boyu',
);

build = replaceRequired(
  build,
  '            tray.position.set(clearLeft + cursor, 176 * depthScale, -(this.traverseBottom(level) + 65));',
  '            tray.position.set(clearLeft + cursor, betweenStartY, -(this.traverseBottom(level) + 65));',
  'Tava travers arası konumu',
);

build = replaceRequired(
  build,
  '    const full = Math.floor(width / trayWidth);\n    const remainder = width - full * trayWidth;\n    const pieces = Array.from({ length:full }, () => trayWidth);\n    if (remainder >= 50) pieces.push(remainder);\n    return pieces;',
  '    const fillerWidths = [150,100,75];\n    let bestPieces = [];\n    let bestFilled = -1;\n    const maxPrimary = Math.floor(width / trayWidth);\n    for (let primary = maxPrimary; primary >= 0; primary -= 1) {\n      const remainder = width - primary * trayWidth;\n      for (let n150 = Math.floor(remainder / 150); n150 >= 0; n150 -= 1) {\n        const after150 = remainder - n150 * 150;\n        for (let n100 = Math.floor(after150 / 100); n100 >= 0; n100 -= 1) {\n          const after100 = after150 - n100 * 100;\n          const n75 = Math.floor(after100 / 75);\n          const filled = primary * trayWidth + n150 * 150 + n100 * 100 + n75 * 75;\n          if (filled > bestFilled) {\n            bestFilled = filled;\n            bestPieces = [\n              ...Array.from({ length:primary }, () => trayWidth),\n              ...Array.from({ length:n150 }, () => 150),\n              ...Array.from({ length:n100 }, () => 100),\n              ...Array.from({ length:n75 }, () => 75),\n            ];\n          }\n        }\n      }\n      if (bestFilled === width) break;\n    }\n    return bestPieces;',
  'Tava standart parça formülü',
);

fs.writeFileSync(buildPath, build);

const uiPath = 'client/b2b-accessories.js';
let ui = fs.readFileSync(uiPath, 'utf8');
ui = replaceRequired(
  ui,
  "  const VERSION = 'b2b-accessories-v1';",
  "  const VERSION = 'b2b-accessories-v3';",
  'Aksesuar arayüz sürümü',
);

const uiWidthFixes = [
  ["    ...(item.type === 'tray' ? { width: [200,250,300].includes(Number(item.width)) ? Number(item.width) : 300 } : {}),", "    ...(item.type === 'tray' ? { width: [200,250].includes(Number(item.width)) ? Number(item.width) : 250 } : {}),"],
  ["    const tray = [200,250,300].includes(Number(trayWidth)) ? Number(trayWidth) : 300;", "    const tray = [200,250].includes(Number(trayWidth)) ? Number(trayWidth) : 250;"],
  ["        const width = [200,250,300].includes(Number(item.width)) ? Number(item.width) : 300;", "        const width = [200,250].includes(Number(item.width)) ? Number(item.width) : 250;"],
  ["${[200,250,300].map((w) => `<button type=\"button\" class=\"${width === w ? 'active' : ''}\" onclick=\"rafexAccessorySetTrayWidth(${index},${w})\">${w} mm</button>`).join('')}", "${[200,250].map((w) => `<button type=\"button\" class=\"${width === w ? 'active' : ''}\" onclick=\"rafexAccessorySetTrayWidth(${index},${w})\">${w} mm</button>`).join('')}"],
  ["if (existing < 0) accessories.push({ type, levels: [], ...(type === 'tray' ? { width: 300 } : {}) });", "if (existing < 0) accessories.push({ type, levels: [], ...(type === 'tray' ? { width: 250 } : {}) });"],
  ["    item.width = [200,250,300].includes(Number(width)) ? Number(width) : 300; render(); notify();", "    item.width = [200,250].includes(Number(width)) ? Number(width) : 250; render(); notify();"],
  ["...(item.type === 'tray' ? { width:[200,250,300].includes(Number(item.width))?Number(item.width):300 } : {})", "...(item.type === 'tray' ? { width:[200,250].includes(Number(item.width))?Number(item.width):250 } : {})"],
];
// The load-based selector already supports 200/250/300 and persists its
// additional fields. Do not temporarily rewrite it into the old width buttons.
if (!ui.includes('window.rafexAccessorySetTraySelection=')) {
  for (const [from, to] of uiWidthFixes) ui = replaceRequired(ui, from, to, `Tava arayüz ölçüsü: ${from}`);
}

ui = replaceRequired(
  ui,
  '    const full = Math.floor(width / tray);\n    const remainder = width - full * tray;\n    const pieces = full > 0 ? [{ width: tray, count: full }] : [];\n    if (remainder >= 50) pieces.push({ width: remainder, count: 1 });\n    return { clearWidth: width, trayWidth: tray, full, remainder, pieces, ignoredRemainder: remainder > 0 && remainder < 50 ? remainder : 0 };',
  '    let bestPieces = [];\n    let bestFilled = -1;\n    const maxPrimary = Math.floor(width / tray);\n    for (let primary = maxPrimary; primary >= 0; primary -= 1) {\n      const remainder = width - primary * tray;\n      for (let n150 = Math.floor(remainder / 150); n150 >= 0; n150 -= 1) {\n        const after150 = remainder - n150 * 150;\n        for (let n100 = Math.floor(after150 / 100); n100 >= 0; n100 -= 1) {\n          const after100 = after150 - n100 * 100;\n          const n75 = Math.floor(after100 / 75);\n          const filled = primary * tray + n150 * 150 + n100 * 100 + n75 * 75;\n          if (filled > bestFilled) {\n            bestFilled = filled;\n            bestPieces = [\n              ...Array.from({ length:primary }, () => tray),\n              ...Array.from({ length:n150 }, () => 150),\n              ...Array.from({ length:n100 }, () => 100),\n              ...Array.from({ length:n75 }, () => 75),\n            ];\n          }\n        }\n      }\n      if (bestFilled === width) break;\n    }\n    const counts = new Map();\n    bestPieces.forEach((piece) => counts.set(piece, (counts.get(piece) || 0) + 1));\n    const pieces = [...counts.entries()].map(([pieceWidth, count]) => ({ width:pieceWidth, count }));\n    const full = bestPieces.filter((piece) => piece === tray).length;\n    const remainder = Math.max(0, width - bestFilled);\n    return { clearWidth: width, trayWidth: tray, full, remainder, pieces, ignoredRemainder: remainder };',
  'Tava arayüz standart parça formülü',
);
ui = replaceRequired(
  ui,
  '${plan.ignoredRemainder ? ` · kalan ${plan.ignoredRemainder} mm (&lt;50 mm) için tava eklenmez` : \'\'}',
  '${plan.ignoredRemainder ? ` · kalan ${plan.ignoredRemainder} mm standart ölçülerle doldurulamıyor` : \'\'}',
  'Tava arayüz kalan metni',
);
fs.writeFileSync(uiPath, ui);

console.log('B2B palet dayama merkezi, H travers yönü ve standart tava yerleşimi düzeltmeleri uygulandı.');
