import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {validateClosure} from './validate-day136-closure.mjs';
const root=path.resolve(import.meta.dirname,'../../..');
const closure='output-evidence/security/day136/cloud-closure-20261001-r1';
const hash=value=>crypto.createHash('sha256').update(value).digest('hex');
const write=(relative,value)=>fs.writeFileSync(path.join(root,relative),JSON.stringify(value,null,2)+'\n');
const load=relative=>JSON.parse(fs.readFileSync(path.join(root,relative),'utf8'));
const pack=relative=>{const file=path.join(root,relative);const before=fs.statSync(file);const bytes=fs.readFileSync(file);
  const after=fs.statSync(file);if(before.size!==after.size||before.mtimeMs!==after.mtimeMs)throw new Error('Active writer: '+relative);
  return {path:relative.replaceAll('\\','/'),bytes:bytes.length,sha256:hash(bytes)};};
const list=relative=>fs.readdirSync(path.join(root,relative),{withFileTypes:true}).flatMap(entry=>{
  const child=relative+'/'+entry.name;return entry.isDirectory()?list(child):[child];});
const outputNames=new Set(['evidence-manifest.json','freeze-validation.json']);
const proofRoots=[closure,
  'output-evidence/security/day136/d136-future-defaults-20261001-r20',
  'output-evidence/security/day136/d136-future-defaults-20261001-r22',
  'output-evidence/security/day136/d136-db4-20260930-r2',
  'output-evidence/security/day136/d136-redis-20260930-r1',
  'output-evidence/security/day136/cloud-final-20260930-r1',
  'output-evidence/security/day136/cloud-execution-20260930-r1'];
const validator=validateClosure(root);
write(closure+'/acceptance-validation.json',validator.acceptance);
write(closure+'/cleanup-validation.json',validator.cleanup);
const files=[...proofRoots.flatMap(list).filter(file=>!outputNames.has(path.basename(file))),
  ...list('scripts/qa/day136'),
  'backend/prisma/sql/day136_least_privilege_patch.sql',
  'backend/prisma/sql/day136_least_privilege_postflight.sql',
  'backend/prisma/sql/day136_future_function_default_patch.sql',
  'backend/prisma/sql/day136_future_function_default_rollback.sql',
  'docs/qa/security/day136/DAY136_CONTINUATION_20261001.md',
  'docs/management/gates/D135-SECURITY-EXIT-20260928.json'];
const artifacts=[...new Set(files)].sort().map(pack);
const secretMatches=[];
for(const row of artifacts.filter(r=>/\.(json|txt|log|sql|md|mjs|ps1)$/.test(r.path))){
  const text=fs.readFileSync(path.join(root,row.path),'utf8');
  if(/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|sb_secret_[A-Za-z0-9_-]{15,}|eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{15,}/.test(text))secretMatches.push(row.path);
}
const manifest={schemaVersion:1,runId:'cloud-closure-20261001-r1',capturedAt:new Date().toISOString(),
  syntheticFixtureOnly:true,rawUploadPerformed:false,secretPatternMatches:secretMatches,
  fileCount:artifacts.length,files:artifacts};
write(closure+'/evidence-manifest.json',manifest);
const rechecked=artifacts.every(row=>{const actual=pack(row.path);return actual.bytes===row.bytes&&actual.sha256===row.sha256;});
const regression=load(closure+'/regression-result.json');
const coverage=load(closure+'/coverage-result.json');
const freeze={schemaVersion:1,verdict:rechecked&&secretMatches.length===0?'PASS':'FAIL',
  fileCount:artifacts.length,stableHashes:rechecked,secretMatches,
  manifest:pack(closure+'/evidence-manifest.json')};
write(closure+'/freeze-validation.json',freeze);
const gate={schema_version:1,gate_id:'D136-CONTINUATION-20261001',day:136,
  decision:validator.acceptance.verdict==='PASS'&&validator.cleanup.verdict==='PASS'&&freeze.verdict==='PASS'?'PASS':'BLOCKED',
  execution_status:'IN_PROGRESS',target:'qeoowayxfqyhfcgnrfnv',updated_at:new Date().toISOString(),
  denominator:{tables:28,effective_roles:6,dml_controls:672,representative_controls:9},
  dependency:pack('docs/management/gates/D135-SECURITY-EXIT-20260928.json'),
  acceptance:pack(closure+'/acceptance-validation.json'),cleanup:pack(closure+'/cleanup-validation.json'),
  freeze:pack(closure+'/freeze-validation.json'),report:pack('docs/qa/security/day136/DAY136_CONTINUATION_20261001.md'),
  proposed_patch:pack('backend/prisma/sql/day136_future_function_default_patch.sql'),
  rollback:pack('backend/prisma/sql/day136_future_function_default_rollback.sql'),
  regression,coverage_exit:coverage.exitCode,
  blocker:'GLOBAL_PUBLIC_EXECUTE_ON_FUTURE_FUNCTIONS',
  required_authority:'Global future-function default privileges for app owner postgres; applies beyond public schema.',
  cloud_delta_executed:false,day137_open:false,
  limitations:['No deployed backend/worker credential claim; actual runtime proof belongs to D143.',
    'Conditional DB skips in full Jest are not PASS; separate DB4 run executed all ten tests.',
    'TypeScript/Biome LSP unavailable; CLI build/lint/parser/test proof retained.']};
write('docs/management/gates/D136-CONTINUATION-20261001.json',gate);
console.log(JSON.stringify({decision:gate.decision,acceptance:validator.acceptance.verdict,cleanup:validator.cleanup.verdict,
  freeze:freeze.verdict,files:artifacts.length,day137Open:false}));
// Integrity PASS is not acceptance PASS; a blocked continuation stays nonzero.
process.exitCode=gate.decision==='PASS'?0:1;
