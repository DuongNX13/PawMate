import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
const root = path.resolve(import.meta.dirname, '../../..');
const out = path.join(root, 'output-evidence/security/day137/d137-recipe-regression-20261005-r22');
assert(!fs.existsSync(out), 'IMMUTABLE_RUN'); fs.mkdirSync(out, {recursive:true});
const commands = [];
for (const red of [true, false]) {
  const id = red ? 'red' : 'green';
  const args = ['--test', '--test-reporter=tap', 'scripts/qa/day137/day137-pending-state-recipes-r22.test.mjs'];
  const startedAt = new Date().toISOString();
  const result = spawnSync(process.execPath, args, {cwd:root, encoding:'utf8', timeout:60000,
    env:{...process.env, DAY137_MARK_READ_COUNTERFACTUAL:red?'1':'0'}});
  fs.writeFileSync(path.join(out,id+'.stdout.log'),result.stdout??'',{flag:'wx'});
  fs.writeFileSync(path.join(out,id+'.stderr.log'),result.stderr??'',{flag:'wx'});
  commands.push({id, command:[process.execPath,...args], startedAt, endedAt:new Date().toISOString(), exitCode:result.status});
  assert.equal(result.status,red?1:0, id+':unexpected exit');
}
const refs = ['scripts/qa/day137/day137-pending-state-recipes-r21.mjs', 'scripts/qa/day137/day137-pending-state-recipes-r22.mjs', 'scripts/qa/day137/day137-pending-state-recipes-r22.test.mjs', 'backend/src/services/adoption/adoption-chat-service.ts'].map(p=>{const b=fs.readFileSync(path.join(root,p));return{path:p,bytes:b.length,sha256:createHash('sha256').update(b).digest('hex')};});
const proof={verdict:'PASS_RECIPE_RED_GREEN_NOT_PRODUCT_ACCEPTANCE',redExit:1,greenExit:0,commands,refs,fullDay137Acceptance:false};
fs.writeFileSync(path.join(out,'validation.json'),JSON.stringify(proof,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({verdict:proof.verdict,redExit:1,greenExit:0}));
