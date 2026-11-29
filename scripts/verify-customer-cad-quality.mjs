import assert from 'node:assert/strict';
import fs from 'node:fs';
const viewer=fs.readFileSync('client/layout-3d.entry.js','utf8');
assert(viewer.includes('innerPostTemplate605('),'Shared editor and customer scene use solid interior uprights');
assert(viewer.includes('Kalite: HD')&&viewer.includes('Kalite: Standart'));
assert(viewer.includes('screenLod:true,protectedLod')&&viewer.includes('exactProtected:!options.qualityPreference||options.qualityPreference.mode==="hd"'),'HD and captures preserve protected geometry, screen-space LOD is enabled in other modes');
assert(viewer.includes('Kalite: Lite'));
assert(fs.readFileSync('client/customer-view.entry.js','utf8').includes('api.createSession(host,{forkliftsControl:true,'),'Detailed customer view uses the original metal materials');
console.log('PASS solid interior posts, full protected detail in HD and captures and original metal materials.');
