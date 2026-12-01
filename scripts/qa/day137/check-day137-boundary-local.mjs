// Local-only checks and protected-source readback before the bounded runtime.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
const root = path.resolve(import.meta.dirname, '../../..');
const folder = path.join(root, 'output-evidence/security/day137/d137-continuation-20261002-r1/local');
assert(!fs.existsSync(folder), 'FRESH_LOCAL_PROOF');
fs.mkdirSync(folder);
const hash = b => createHash('sha256').update(b).digest('hex');
const records = [];
const run = (id, args, cwd = root) => {
  const out = fs.openSync(path.join(folder, id + '.stdout.log'), 'wx');
  const err = fs.openSync(path.join(folder, id + '.stderr.log'), 'wx');
  const startedAt = new Date().toISOString();
  const r = spawnSync(process.execPath, args, { cwd, timeout: 120000, stdio: ['ignore', out, err] });
  fs.closeSync(out); fs.closeSync(err);
  records.push({id,args,cwd,startedAt,endedAt:new Date().toISOString(),exit:r.status,error:r.error?.message});
  fs.writeFileSync(path.join(folder, 'commands.json'), JSON.stringify(records,null,2));
  assert.equal(r.status, 0, id);
};
run('local-tests', ['--test', '--test-reporter=tap',
  'backend/scripts/day137-request-budget.test.mjs',
  'backend/scripts/day137-session-oracle.test.mjs',
  'scripts/qa/day137/build-day137-state-contract.test.mjs',
  'scripts/qa/day137/validate-day137-pack.test.mjs',
  'scripts/qa/day137/validate-day137-completion.test.mjs']);
run('typecheck', ['node_modules/typescript/bin/tsc', '--noEmit','--target','ES2022','--module','commonjs','--esModuleInterop','--skipLibCheck','scripts/day137-final-cross-role-proof.ts'], path.join(root,'backend'));
const source = JSON.parse(fs.readFileSync(path.join(root,'output-evidence/security/day137/d137-entry-20261001-r1/source-manifest.json')));
const drift = source.files.filter(f => { const b=fs.readFileSync(path.join(root,f.path)); return b.length!==f.bytes || hash(b)!==f.sha256; });
assert.equal(drift.length,0,'PROTECTED_SOURCE_DRIFT');
const files = ['backend/scripts/day137-final-cross-role-proof.ts','backend/scripts/day137-boundary-extension.ts',
 'backend/scripts/day137-request-budget.mjs','scripts/qa/day137/Invoke-Day137FinalMatrix.ps1'].map(p=>{
 const b=fs.readFileSync(path.join(root,p)); return {path:p,bytes:b.length,sha256:hash(b)};
});
const proof={localVerdict:'PASS',runtimeAcceptance:'NOT_RUN',protectedSourceCount:source.files.length,drift,files};
fs.writeFileSync(path.join(folder,'preflight.json'),JSON.stringify(proof,null,2));
console.log(JSON.stringify(proof));

