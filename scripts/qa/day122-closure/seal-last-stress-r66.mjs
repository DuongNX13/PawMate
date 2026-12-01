import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ref } from '../day113/reconcile.mjs';

const base = ref('scripts/qa/day122-closure/seal-last-stress-r65.mjs');
assert.equal(base.sha256,'257c7e61278745d3fe9dc1008327f5e1cb4b7064b134341fd4bec69a14488c2a');
let code=fs.readFileSync(new URL('./seal-last-stress-r65.mjs',import.meta.url),'utf8');
for(const [old,next] of [
  ['../day113/reconcile.mjs',new URL('../day113/reconcile.mjs',import.meta.url).href],
  ['closure-20261118-r65','closure-20261118-r66'],
  ['request-recovery-r64-20261118.json','last-stress-r65-20261118.json'],
  ['992bb17c789fa558739610fcdeaa001b4b63713cd7ca751434dcc9ca438bde16',
    '0844d7bb5a1456248a59f5ec7cc8357e6f775e0bc4c67537338f5a6c0e11833d'],
  ['Invoke-LastStressR65.ps1','Invoke-LastStressR66.ps1'],
  ['D122_R65: ','D122_R66: '],
  ["const out=`${day}/last-stress-r65-20261118.json`;",
   "const out=`${day}/last-stress-r66-20261118.json`;"],
]){
  assert.equal(code.split(old).length,2,`R65 publisher anchor drift: ${old}`);
  code=code.replace(old,next);
}
await import(`data:text/javascript;base64,${Buffer.from(code,'utf8').toString('base64')}`);
