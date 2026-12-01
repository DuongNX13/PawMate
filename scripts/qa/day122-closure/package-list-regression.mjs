import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {ROOT, read, ref} from '../day113/reconcile.mjs';
const rel='output-evidence/ui-v033-v034-runtime/day-122/package-list-local-20261110';
const out=path.join(ROOT,rel);assert(!fs.existsSync(out));fs.mkdirSync(out);
const old='output-evidence/ui-v033-v034-runtime/day-122/closure-20261102-r22/native/runtime-result.json';
assert.match(read(old).failure,/talkbackoverlay/);assert.equal(read(old).actions,0);
const raw='package:com.google.android.marvin.talkbackoverlay\r\npackage:com.google.android.marvin.talkback';
fs.writeFileSync(path.join(out,'r22-observed-output.txt'),raw,{flag:'wx'});
const mutant=`import assert from 'node:assert/strict'; assert.equal(${JSON.stringify(raw)},'package:com.google.android.marvin.talkback');`;
for(const [name,args] of [['red',['--input-type=module','-e',mutant]],['green',['--test','--experimental-test-coverage','scripts/qa/day122-closure/android-package-list.test.mjs']]]) {
 const r=spawnSync(process.execPath,args,{cwd:ROOT,windowsHide:true,encoding:'utf8',timeout:10000});
 for(const s of ['stdout','stderr'])fs.writeFileSync(path.join(out,name+'.'+s+'.log'),r[s]??'',{flag:'wx'});
 fs.writeFileSync(path.join(out,name+'.json'),JSON.stringify({exit_code:r.status,command:[process.execPath,...args]}));
 assert.equal(r.status,name==='red'?1:0);
}
const validation={at:new Date().toISOString(),decision:'PASS_LOCAL_PACKAGE_LIST_RED_GREEN_ONLY',first_failure:ref(old),inputs:['android-package-list.mjs','android-package-list.test.mjs','package-list-regression.mjs'].map(n=>ref('scripts/qa/day122-closure/'+n)),native_acceptance:false};
fs.writeFileSync(path.join(out,'validation.json'),JSON.stringify(validation,null,2));
const artifacts=fs.readdirSync(out).sort().map(n=>ref(`${rel}/${n}`));
fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify({at:new Date().toISOString(),artifacts},null,2));
console.log(JSON.stringify(validation));
