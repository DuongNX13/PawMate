import assert from 'node:assert/strict';
export const rows = [
  ['DT-01',360,800],['DT-01',390,844],['DT-01',430,932],
  ['DT-02',360,800],['DT-02',430,932],
  ['DT-08',360,800],['DT-08',430,932],
].map(([family,width,height])=>({family,width,height,
  slug:`${family.toLowerCase().replace('-','')}-${width}`,
  run:`closure-r27-${family.toLowerCase().replace('-','')}-${width}`,
  id:`ANDROID-${family}-${width}x${height}`,
  screen:family==='DT-01'?'PetDetailScreen':family==='DT-02'?'CreatePetScreen':'RescueReportReviewSheet',
  key:family==='DT-01'?'pet-detail-avatar':family==='DT-02'?'pet-form-avatar-picker':'rescue-report-review-sheet',
}));
export function fixtureRow(slug){const matches=rows.filter(r=>r.slug===slug);assert.equal(matches.length,1,'Allowlisted unique fixture');return matches[0];}
