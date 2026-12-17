import fs from "node:fs";
import path from "node:path";

const workerPath = path.join(process.cwd(), "dist/server/index.js");

// Final Mekik label guard.
{
  let workerSource = fs.readFileSync(workerPath, "utf8");
  const htmlMatch = workerSource.match(/const\s+HTML_BASE64\s*=\s*(["'])([A-Za-z0-9+/=]+)\1/);
  if (!htmlMatch) throw new Error("HTML_BASE64 not found for Mekik label guard");
  let html = Buffer.from(htmlMatch[2], "base64").toString("utf8");
  const brokenGuard = "!/^Ayak (takımı|Profili)\\b/i.test(value)";
  const fixedGuard = "!/^Ayak (?:takımı|Profili)(?=\\s|$)/i.test(value)";
  if (html.includes(brokenGuard)) html = html.replace(brokenGuard, fixedGuard);
  if (!html.includes(fixedGuard)) throw new Error("Mekik Ayak takımı tekrar koruması uygulanamadı");
  const encoded = Buffer.from(html).toString("base64");
  workerSource = workerSource.slice(0, htmlMatch.index) + htmlMatch[0].replace(htmlMatch[2], encoded) + workerSource.slice(htmlMatch.index + htmlMatch[0].length);
  fs.writeFileSync(workerPath, workerSource);
  console.log("Mekik Ayak takımı tekrar döngüsü koruması aktif.");
}

await import(`./patch-free-info-system-modules-v27.mjs?build=${Date.now()}`);
await import(`./build-drive-in-assets-v1.mjs?build=${Date.now()}`);
await import(`./patch-drive-in-mekik-v1.mjs?build=${Date.now()}`);

// Konsol viewer: deliksiz IPE/INP görünümü, taban, çapraz düzeni, üst kol devamı,
// temiz plan görünüşü ve sağ üstten seçilen profil/palet yükleri.
await import(`./patch-konsol-viewer-foot-v4.mjs?build=${Date.now()}`);
await import(`./patch-konsol-viewer-fields-v5.mjs?build=${Date.now()}`);
await import(`./patch-konsol-viewer-brace-v7.mjs?build=${Date.now()}`);
await import(`./patch-konsol-viewer-top-arm-v8.mjs?build=${Date.now()}`);
await import(`./patch-konsol-viewer-top-v8.mjs?build=${Date.now()}`);
await import(`./patch-konsol-viewer-product-support-v12.mjs?build=${Date.now()}`);
await import(`./patch-konsol-viewer-load-types-v15.mjs?build=${Date.now()}`);

{const {transform}=await import('./patch-konsol-viewer-levels.mjs');const fs=await import('node:fs');const p='client/konsol-viewer.entry.js';fs.writeFileSync(p,transform(fs.readFileSync(p,'utf8')));}

// Konsol ana ekranı: exact SSI SCHÄFER KRS + kullanıcı akışı + FEM 10.2.09 ön kontrol katmanı.
await import(`./patch-konsol-cantilever-v2.mjs?build=${Date.now()}`);
await import(`./patch-konsol-request-v3.mjs?build=${Date.now()}`);
await import(`./patch-konsol-request-v3-printfix-v1.mjs?build=${Date.now()}`);
await import(`./patch-konsol-fem-10209-v10.mjs?build=${Date.now()}`);
await import(`./patch-free-konsol-plan-v38.mjs?build=${Date.now()}`);
await import(`./patch-free-nav-ortak-cizim-v39.mjs?build=${Date.now()}`);
await import(`./patch-konsol-input-redesign-v11.mjs?build=${Date.now()}`);
await import(`./patch-konsol-ortak-cizim-ui-v43.mjs?build=${Date.now()}`);
await import(`./patch-konsol-bottom-workspace-v44.mjs?build=${Date.now()}`);
await import(`./patch-konsol-section-positioner-v45.mjs?build=${Date.now()}`);
await import(`./patch-konsol-common-drawing-v46.mjs?build=${Date.now()}`);
await import(`./patch-single-module-customize-v47.mjs?build=${Date.now()}`);
await import(`./patch-common-drawing-viewport-v49.mjs?build=${Date.now()}`);
await import(`./patch-common-drawing-fixed-canvas-v50.mjs?build=${Date.now()}`);
await import(`./patch-common-drawing-upright-5010-v57.mjs?build=${Date.now()}`);
await import(`./patch-common-drawing-single-line-letter-v58.mjs?build=${Date.now()}`);
await import(`./patch-common-drawing-group-duplicate-v64.mjs?build=${Date.now()}`);
await import(`./patch-common-drawing-type-letter-scale-v65.mjs?build=${Date.now()}`);
await import(`./patch-common-drawing-precise-wall-hit-v66.mjs?build=${Date.now()}`);
await import(`./patch-b2b-tunnel-label-v67.mjs?build=${Date.now()}`);
await import(`./patch-mr-extension-controls-v70.mjs?build=${Date.now()}`);
await import(`./patch-mr-extension-activation-v71.mjs?build=${Date.now()}`);
await import(`./patch-konsol-load-switch-v13.mjs?build=${Date.now()}`);
await import(`./patch-konsol-common-save-v74.mjs?build=${Date.now()}`);
await import(`./patch-konsol-common-3d-customize-v114.mjs?build=${Date.now()}`);
await import(`./patch-common-wording-palette-v94.mjs?build=${Date.now()}`);
await import(`./patch-common-layout-zoom-crisp-v126.mjs?build=${Date.now()}`);
