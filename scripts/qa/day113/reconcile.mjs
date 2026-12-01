import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';

export const ROOT = path.resolve(import.meta.dirname, '../../..');
export const OUT = path.join(ROOT, 'output-evidence/ui-v033-v034-runtime/day-113/run-20261013-105020-r2');
const oldRun = 'output-evidence/ui-v033-v034-runtime/day-112/run-20260918-121737';
const security = 'output-evidence/security/day137/d137-full-closure-20261007/final-campaign-preflight-20261009/product-missing-object-20261012';
export const read = p => JSON.parse(fs.readFileSync(path.resolve(ROOT, p), 'utf8').replace(/^\uFEFF/, ''));
export const ref = p => {
  const absolute = path.resolve(ROOT, p), bytes = fs.readFileSync(absolute);
  return {path:path.relative(ROOT, absolute).replaceAll('\\', '/'), bytes:bytes.length,
    sha256:crypto.createHash('sha256').update(bytes).digest('hex')};
};
const write = (name, value) => fs.writeFileSync(path.join(OUT, name), JSON.stringify(value,null,2)+'\n', {flag:'wx'});
function checkRef(r, base=ROOT) {
  const actual=ref(path.resolve(base,r.path));
  assert.equal(actual.sha256,r.sha256,`Hash drift: ${r.path}`);
  if(r.bytes!==undefined) assert.equal(actual.bytes,r.bytes,`Byte drift: ${r.path}`);
  return actual;
}
function walk(p) {
  if(!fs.existsSync(path.join(ROOT,p))) return [];
  return fs.readdirSync(path.join(ROOT,p),{withFileTypes:true}).flatMap(e =>
    e.isDirectory()?walk(`${p}/${e.name}`):[ref(`${p}/${e.name}`)]);
}
export const inventory = () => [
  ...walk('backend/src'), ...walk('backend/prisma'), ...walk('mobile/lib'),
  ...walk('mobile/assets'), ...walk('backend/tests'), ...walk('mobile/test'),
  ...['backend/package.json','backend/package-lock.json','backend/jest.config.cjs',
    'backend/tsconfig.json','backend/tsconfig.test.json','mobile/pubspec.yaml',
    'mobile/pubspec.lock','mobile/integration_test/day112_adoption_chat_preferences_device_test.dart',
    'docs/management/gates/D112-EXIT-20260921.json','docs/management/gates/D137-SECURITY-EXIT-20261012-R34.json'] .map(ref)
].filter(r=>!r.path.includes('/visual/failures/')).sort((a,b)=>a.path.localeCompare(b.path));

if(process.argv[2]==='baseline') {
  assert(!fs.existsSync(OUT),'Fresh run required');
  fs.mkdirSync(OUT,{recursive:true});
  const d112=read('docs/management/gates/D112-EXIT-20260921.json');
  const d137=read('docs/management/gates/D137-SECURITY-EXIT-20261012-R34.json');
  assert.equal(d112.decision,'PASS'); assert.equal(d137.decision,'PASS');
  const deps=Object.values(d112.artifacts).map(r=>checkRef(r));
  checkRef(d112.dependency);
  const manifest=read(oldRun+'/acceptance-manifest.json');
  manifest.artifacts.forEach(r=>checkRef(r,r.resolved_from_repo_root?ROOT:path.join(ROOT,oldRun)));
  for(const key of ['acceptance','cleanup']) checkRef(d137[key]);
  checkRef(d137.review.report); checkRef(d137.quality.disposition);
  const candidate=read(security+'/source-candidate-9.json');
  const sourceDrift=candidate.files.filter(r=>!r.path.startsWith('docs/')).filter(r=>
    !fs.existsSync(path.join(ROOT,r.path)) || ref(r.path).sha256!==r.sha256);
  assert.equal(sourceDrift.length,0,'Post-D137 source/build input drift');
  const prior=read(oldRun+'/production-source-baseline.json');
  const historicalDrift=prior.filter(r=>!fs.existsSync(path.join(ROOT,r.path))||ref(r.path).sha256!==r.sha256)
    .map(r=>({path:r.path,before:r.sha256,now:fs.existsSync(path.join(ROOT,r.path))?ref(r.path).sha256:null}));
  const files=inventory();
  write('baseline.json',{day:113,run_id:path.basename(OUT),captured_at:new Date().toISOString(),
    git_head:execFileSync('git',['rev-parse','HEAD'],{cwd:ROOT,encoding:'utf8'}).trim(),
    dirty_tracked_status_sha256:crypto.createHash('sha256').update(execFileSync('git',['status','--porcelain=v1','-uno'],{cwd:ROOT})).digest('hex'),
    dirty_content_inventory_includes_untracked:true,
    dependencies:deps,gate112:ref('docs/management/gates/D112-EXIT-20260921.json'),
    gate137:ref('docs/management/gates/D137-SECURITY-EXIT-20261012-R34.json'),
    source9:ref(security+'/source-candidate-9.json'),source9_non_document_drift:sourceDrift,
    day112_to_current_drift:historicalDrift,files,
    production_change_authority:'NONE: Day112 has zero product defects; reconciliation branch',
    external_writes:0,next_day_started:false});
  console.log(JSON.stringify({files:files.length,dependencies:'PASS',post137Drift:0,
    historicalDrift:historicalDrift.map(r=>r.path),output:OUT}));
}
