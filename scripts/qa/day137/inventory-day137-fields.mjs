import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';
// The declaration comes from an immutable prior gate/provider proof, never a guessed file default.
export function classifyFieldArtifact({runId,declaredCount,exists,rows,legacyMutation=false}){
  assert(/^d137-local-[a-z0-9-]+$/.test(runId),'RUN_ID');assert(Number.isSafeInteger(declaredCount)&&declaredCount>=0,'DECLARED_COUNT');
  if(!exists){assert.equal(declaredCount,0,'MISSING_REQUIRED_FIELDS');if(legacyMutation)assert.equal(runId,'d137-local-20261002-r11','LEGACY_R11_ONLY');return {runId,declaredCount,actualCount:0,presence:'DECLARED_ZERO_NO_FILE',verdict:'PASS_INVENTORY'};}
  assert(Array.isArray(rows),'FIELDS_ARRAY');assert.equal(rows.length,declaredCount,'FIELD_COUNT_DRIFT');assert.equal(new Set(rows.map(r=>r.id)).size,rows.length,'DUPLICATE_FIELD_ID');
  for(const f of rows){assert.equal(f.runId,runId,'FIELD_RUN');assert.equal(f.verdict,'PASS','FIELD_VERDICT');assert(typeof f.id==='string'&&f.id.length>0);assert(Object.hasOwn(f,'expected')&&Object.hasOwn(f,'actual'),'FIELD_VALUES');assert.deepEqual(f.actual,f.expected,'FIELD_VALUE');}
  return {runId,declaredCount,actualCount:rows.length,presence:'PRESENT',verdict:'PASS_INVENTORY'};
}
export function inventoryFields(root,declared){assert.equal(new Set(declared.map(d=>d.runId)).size,declared.length);return declared.map(d=>{const file=path.join(root,'output-evidence/security/day137',d.runId,'field-assertions.json'),exists=fs.existsSync(file);return {...classifyFieldArtifact({...d,exists,rows:exists?JSON.parse(fs.readFileSync(file,'utf8')):undefined}),basis:d.basis};});}
