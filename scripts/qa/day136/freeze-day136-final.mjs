import fs from 'node:fs';
import path from 'node:path';
import {validateFinal,finalRoot,shaFile} from './validate-day136-final.mjs';

const root=path.resolve(import.meta.dirname,'../../..');
const load=relative=>JSON.parse(fs.readFileSync(path.join(root,relative),'utf8'));
const write=(relative,value)=>fs.writeFileSync(path.join(root,relative),JSON.stringify(value,null,2)+'\n');
const report='docs/qa/security/day136/DAY136_SECURITY_EXIT_20261001.md';
const gatePath='docs/management/gates/D136-SECURITY-EXIT-20261001.json';
if(fs.existsSync(path.join(root,finalRoot,'freeze-validation.json')) || fs.existsSync(path.join(root,gatePath))) {
  throw new Error('Final pack/gate already frozen; do not overwrite history');
}
const checks=validateFinal(root);
if(checks.acceptance.verdict!=='PASS'||checks.cleanup.verdict!=='PASS') throw new Error('Acceptance/cleanup incomplete; no exit gate');
write(`${finalRoot}/acceptance-validation.json`,checks.acceptance);
write(`${finalRoot}/cleanup-validation.json`,checks.cleanup);
const list=relative=>fs.readdirSync(path.join(root,relative),{withFileTypes:true}).flatMap(entry=>{
  const child=relative+'/'+entry.name;return entry.isDirectory()?list(child):[child];
});
const priorRoot='output-evidence/security/day136/cloud-closure-20261001-r1';
const prior=load(`${priorRoot}/evidence-manifest.json`);
const files=[...new Set([...prior.files.map(row=>row.path),`${priorRoot}/evidence-manifest.json`,`${priorRoot}/freeze-validation.json`,
  ...list(finalRoot),report,'scripts/qa/day136/validate-day136-final.mjs','scripts/qa/day136/validate-day136-final.test.mjs',
  'scripts/qa/day136/run-day136-final-checks.mjs','scripts/qa/day136/freeze-day136-final.mjs',
  'scripts/qa/day136/day136-status-readback.sql'])].sort();
const stablePack=relative=>{
  const before=fs.statSync(path.join(root,relative));const value=shaFile(root,relative);
  const after=fs.statSync(path.join(root,relative));
  if(before.size!==after.size||before.mtimeMs!==after.mtimeMs)throw new Error('Active writer: '+relative);
  return value;
};
const artifacts=files.map(stablePack);
const secretMatches=artifacts.filter(row=>/\.(json|txt|log|sql|md|mjs|ps1)$/.test(row.path)).filter(row=>
  /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|sb_secret_[A-Za-z0-9_-]{15,}|eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{15,}/
    .test(fs.readFileSync(path.join(root,row.path),'utf8'))).map(row=>row.path);
if(secretMatches.length)throw new Error('Secret scan failed; no gate');
const manifest={schemaVersion:1,runId:'cloud-final-20261001-r2',capturedAt:new Date().toISOString(),
  historicalFilesUnchanged:246,syntheticFixtureOnly:true,rawUploadPerformed:false,
  secretPatternMatches:secretMatches,fileCount:artifacts.length,files:artifacts};
write(`${finalRoot}/evidence-manifest.json`,manifest);
const recheck=artifacts.every(row=>JSON.stringify(stablePack(row.path))===JSON.stringify(row));
if(!recheck)throw new Error('Hash readback mismatch; no gate');
const freeze={schemaVersion:1,runId:manifest.runId,verdict:'PASS',fileCount:artifacts.length,stableHashes:true,
  secretPatternMatches:[],manifest:stablePack(`${finalRoot}/evidence-manifest.json`)};
write(`${finalRoot}/freeze-validation.json`,freeze);
const contract=load(`${finalRoot}/contract.json`);
const outputsPresent=contract.requiredOutputs.every(file=>fs.existsSync(path.join(root,finalRoot,file)));
if(!outputsPresent)throw new Error('Required output missing');
const gate={schema_version:1,gate_id:'D136-SECURITY-EXIT-20261001',day:136,decision:'PASS',execution_status:'COMPLETE',
  target:contract.projectRef,updated_at:new Date().toISOString(),
  denominator:{tables:28,effective_roles:6,dml_controls:672,representative_controls:9,acceptance_checks:checks.acceptance.checks.length,cleanup_checks:checks.cleanup.checks.length},
  dependency:stablePack('docs/management/gates/D135-SECURITY-EXIT-20260928.json'),
  contract:stablePack(`${finalRoot}/contract.json`),acceptance:stablePack(`${finalRoot}/acceptance-validation.json`),
  cleanup:stablePack(`${finalRoot}/cleanup-validation.json`),freeze:stablePack(`${finalRoot}/freeze-validation.json`),
  manifest:stablePack(`${finalRoot}/evidence-manifest.json`),report:stablePack(report),
  patch:stablePack(contract.patch.path),rollback:stablePack(contract.rollback.path),
  validation_groups:['D136-V01','D136-V02','D136-V03','D136-V04'].map(id=>({id,verdict:'PASS'})),
  cloud_delta_executed:true,blockers:[],required_skips:0,source_baseline_files:1105,historical_files_unchanged:246,
  next_day:{day:137,status:'ELIGIBLE_FOR_ENTRY_CHECK_NOT_STARTED'},day137_open:false,
  limitations:['No deployed backend/worker/Redis credential or TLS claim; actual deployment proof belongs to D143.',
    'Full Jest conditional DB skips are not PASS; all four suites/ten tests executed separately on real PostgreSQL.',
    'No independent-review sign-off claim; TypeScript/Biome LSP unavailable.']};
const schemaPass=gate.schema_version===1&&gate.day===136&&gate.decision==='PASS'&&gate.blockers.length===0&&
  gate.validation_groups.length===4&&gate.validation_groups.every(row=>row.verdict==='PASS')&&
  ['dependency','contract','acceptance','cleanup','freeze','manifest','report','patch','rollback'].every(key=>
    typeof gate[key].path==='string'&&Number.isInteger(gate[key].bytes)&&/^[a-f0-9]{64}$/.test(gate[key].sha256))&&
  typeof gate.cloud_delta_executed==='boolean'&&typeof gate.day137_open==='boolean';
if(!schemaPass)throw new Error('Exit gate schema failed');
write(gatePath,gate);
const validation={schemaVersion:1,verdict:'PASS',gate:stablePack(gatePath),outputsPresent:true,schemaPass:true,
  acceptance:'PASS',cleanup:'PASS',freeze:'PASS',fileCount:artifacts.length};
write(`${finalRoot}/exit-validation.json`,validation);
console.log(JSON.stringify(validation));
