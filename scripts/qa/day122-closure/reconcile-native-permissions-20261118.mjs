import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {ROOT, read, ref} from '../day113/reconcile.mjs';

const base = 'output-evidence/ui-v033-v034-runtime/day-122';
const pass = 'PASS_NATIVE_PERMISSION_CASE_ONLY';
const inventory = [
  ['20261111-r41','1d255982eab86799a6acbed4a0b798590c19433f4f26a839110730e2ad7f8af9'],
  ['20261111-r37','a34b9ce55de1079680ce7e41954a05129c4624b5adef15197eee0c40763636d9'],
  ['20261111-r44','4bce5adf8421e51250537f20a377b58c7db1efd1abc28e1ec98d8918d4a1389c'],
  ['20261118-r47','785f1f3175935eb61af08eb00ee14857981568bfc61bad00b22b8cc07478ca9e'],
  ['20261118-r48','f90dc8c0cc18957dbccbbe78620f3a5f98fbe1c915df180202a35408e42fcd8e'],
];
const gate = ref('docs/management/gates/D122-EXIT-20261020.json');
assert.equal(gate.sha256,'580b1e3b4a26f91f699f9e1f960883ea751ae44c9a318d12bc0329116571a776');
assert.equal(read(gate.path).decision,'BLOCKED');
const cases = inventory.map(([run,hash],index) => {
  const dir = `${base}/publication-${run}-terminal`;
  const manifest = ref(`${dir}/manifest.json`);
  assert.equal(manifest.sha256,hash);
  const sealed = read(manifest.path);
  const id = `D122-PERM-0${index+1}`;
  assert.equal(sealed.case_id,id);
  assert.equal(sealed.verdict ?? sealed.decision,pass);
  assert.equal(new Set(sealed.files.map(f => f.path)).size,sealed.files.length,`${id}: duplicate files`);
  for (const expected of sealed.files) {
    const actual = ref(expected.path);
    assert.equal(actual.sha256,expected.sha256,expected.path);
    assert.equal(actual.bytes,expected.bytes,expected.path);
  }
  const acceptance = `${dir}/acceptance-validation.json`;
  const cleanup = `${dir}/cleanup-provenance-validation.json`;
  for (const p of [acceptance,cleanup]) assert(sealed.files.some(f => f.path === p), `Unsealed result: ${p}`);
  assert.equal(read(acceptance).case_id,id);
  assert.equal(read(acceptance).verdict,pass);
  assert.equal(read(cleanup).verdict,'PASS');
  return {id,run,verdict:pass,cleanup:'PASS',manifest,verified_files:sealed.files.length};
});
const total = cases.reduce((sum,entry) => sum+entry.verified_files,0);
const result = {scope:'ANDROID_NATIVE_LOCATION_PERMISSION_ONLY',required:5,accepted:cases.length,
  verified_file_references:total,cases,gate,full_day122:false,talkback_proven:false,day123:'NOT_STARTED'};
const out = `${base}/native-permission-reconciliation-20261118.json`;
fs.writeFileSync(path.resolve(ROOT,out),JSON.stringify(result,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({accepted:cases.length,verified_file_references:total,receipt:ref(out)}));
