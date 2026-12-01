import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import { validateAnchoredFields } from './validate-day137-completion-r5.mjs';
const root = path.resolve(import.meta.dirname, '../../..');
const prefix = 'output-evidence/security/day137/d137-local-persist-20261002-r6/';
const read = p => JSON.parse(fs.readFileSync(path.join(root,p),'utf8'));
const loadReference = ref => {
  const b = fs.readFileSync(path.join(root,ref.path));
  assert.equal(b.length,ref.bytes); assert.equal(crypto.createHash('sha256').update(b).digest('hex'),ref.sha256);
  return JSON.parse(b.toString('utf8'));
};
const refs = read(prefix+'preflight-references.json');
const contract = loadReference(refs.frozenContract);
const results = read(prefix+'cross-role-results.json');
const actual = validateAnchoredFields({results,contract,loadReference});
// Diagnostic-only counterfactual: preserve exact concrete URL in every proof.
// Only the route-template expression excludes query, as matchesRoute requires.
const normalized = structuredClone(contract);
normalized.requirements.forEach(r => { r.path = r.path.split('?')[0]; });
const comparison = validateAnchoredFields({results,contract:normalized,loadReference});
const output = {kind:'DIAGNOSTIC_NOT_ACCEPTANCE',actual,routeTemplateOnlyCounterfactual:comparison,rawResultsVerdict:results.verdict,requestCount:results.requestCount,recordedCases:results.cases.length,requirementUrlsWithQuery:contract.requirements.filter(r=>r.path.includes('?')).map(r=>r.id),note:'No frozen evidence changed; counterfactual contract is memory-only, not a new runtime PASS.'};
fs.writeFileSync(path.join(root,'output-evidence/security/day137/d137-persistence-20261002-r6/validator-diagnostic.json'),JSON.stringify(output,null,2),{flag:'wx'});
console.log(JSON.stringify(output));
