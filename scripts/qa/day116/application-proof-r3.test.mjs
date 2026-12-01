import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {spawnSync} from 'node:child_process';
import {ROOT,read} from '../day113/reconcile.mjs';
import {REL} from './evidence.mjs';
import {AUTH_TEST} from './application-proof.mjs';
import {checkAuth,checkExtra,EXTRA} from './application-proof-r3.mjs';
const source=fs.readFileSync(`${ROOT}/${AUTH_TEST}`,'utf8');
const result=read(`${REL}/auth-owner-expansion.result.json`);
const log=fs.readFileSync(result.stdout,'utf8');
test('importing a reusable publisher does not run its CLI command',()=>{
  const child=spawnSync(process.execPath,['--input-type=module','-e',
    'process.argv[2]="publish"; await import("./scripts/qa/day116/application-proof.mjs"); console.log("IMPORT_ONLY");'],
    {cwd:ROOT,encoding:'utf8'});
  assert.equal(child.status,0,child.stderr);assert.equal(child.stdout.trim(),'IMPORT_ONLY');
});
test('all28 families have actual guarded route and returnTo proof',()=>assert.equal(checkAuth(source,log,0).families,28));
test('removing HealthHub route rejects coverage',()=>assert.throws(()=>checkAuth(source.replace("      '/health/knowledge',",''),log,0)));
test('removing per-route returnTo assertion rejects coverage',()=>assert.throws(()=>checkAuth(source.replace(".queryParameters['returnTo']",''),log,0)));
test('nonzero or incomplete run rejected',()=>{assert.throws(()=>checkAuth(source,log,1));assert.throws(()=>checkAuth(source,'',0));});
for(const proof of EXTRA) {
  const raw=fs.readFileSync(`${ROOT}/${proof.file}`,'utf8'),fixture=`${proof.file.replace('mobile/','')}: ${proof.name}`;
  test(`positive exact owner assertions ${proof.family_id}`,()=>checkExtra(proof,raw,fixture));
  test(`missing persisted outcome rejected ${proof.family_id}`,()=>{
    // Repeated assertions in other cases must not consume the mutation.
    const start=raw.indexOf(`'${proof.name}'`),next=raw.indexOf('testWidgets(',start);
    const end=next<0?raw.length:next;
    const target=raw.slice(start,end);assert(target.includes(proof.anchors.at(-1)));
    const mutated=raw.slice(0,start)+target.replaceAll(proof.anchors.at(-1),'')+raw.slice(end);
    assert.throws(()=>checkExtra(proof,mutated,fixture));
  });
}
