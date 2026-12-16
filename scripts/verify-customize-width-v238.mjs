import assert from 'node:assert/strict';import {sectionWidthForCount,syncResizedRack} from './patch-customize-width-v238.mjs';import {sealDetail,readDetail} from './rack-detail-snapshot-v135.mjs';
import {manualPalletWeightsV398} from './manual-pallet-weight-v398.mjs';
const layout={palletCount:3,palletWidth:800,palletType:'euro',sectionWidth:2700};assert.equal(sectionWidthForCount(layout,2),1825);assert.equal(sectionWidthForCount(layout,1),950);assert.equal(sectionWidthForCount(layout,4),3600);assert.equal(sectionWidthForCount({...layout,palletCount:2,sectionWidth:1850},2),1850);assert.equal(sectionWidthForCount({...layout,palletWidth:1000},2),2225);
const source={b2bLayout:layout,b2b:{palletCount:3,importedSectionWidth:2700},b2bViewerOptions:{sectionWidth:2700,palletCount:3,footHeight:4900,traverseBottoms:[1300,2600,3900]}};const copy={...source};syncResizedRack(copy,2,.04,120,source.b2bViewerOptions);assert.equal(copy.widthMm,2065);assert(Math.abs(copy.w-82.6)<1e-8);assert.equal(copy.b2b.importedSectionWidth,1825);assert.equal(source.b2bLayout.palletCount,3);assert.equal(source.b2b.palletCount,3);assert.deepEqual(copy.b2bViewerOptions.traverseBottoms,[1300,2600,3900]);const saved=sealDetail(copy,{b2b:copy.b2bViewerOptions});assert.equal(readDetail(saved,'b2b').sectionWidth,1825);assert.equal(readDetail(saved,'b2b').palletCount,2);console.log('PASS 1/2/3/4 pallet width, custom widths, saved/report geometry, vertical details and source copy isolation');

const rows=[{weight:3000,palletHeight:1200},{palletWeight:800,weight:2400,traverseType:'CC140'},{weight:0}];
const loaded={...source,palletWeight:1000,b2b:{...source.b2b,manualLevelSpecs:rows,customLevels:rows}};
const original=JSON.stringify(loaded);
for(const count of [2,1,4]){
 const extension={...loaded};
 syncResizedRack(extension,count,.04,120,loaded.b2bViewerOptions);
 for(const field of ['manualLevelSpecs','customLevels']){
  assert.deepEqual(manualPalletWeightsV398(extension.b2b[field],count),[1000,800,0]);
  assert.deepEqual(extension.b2b[field].map(row=>row.weight),[1000*count,800*count,0]);
  assert.equal(extension.b2b[field][1].traverseType,'CC140');
  assert.notEqual(extension.b2b[field][0],rows[0]);
 }
 assert.equal(extension.palletWeight,1000);
}
assert.equal(JSON.stringify(loaded),original,'Extensions must leave the source settings byte-for-byte unchanged');
