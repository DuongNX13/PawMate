import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {ROOT,ref} from '../day113/reconcile.mjs';

// Reuse the reviewed isolated/offline build flow, with the same two approved
// production pre-/post-images and a new QA-only passive witness entrypoint.
const template=new URL('./build-back-r49.mjs',import.meta.url);
const raw=readFileSync(template);
assert.equal(createHash('sha256').update(raw).digest('hex'),
  'a481a00b306ab9a0f747bb876a9cf6a1ae6c939666310a42519b2f64663c1a19');
const previous='output-evidence/ui-v033-v034-runtime/day-122/c3-q3-witness-build-20261120/qa-build.json';
const c5=process.argv[2]==='--c5';
assert(process.argv.length===2||(process.argv.length===3&&c5));
assert.equal(ref(previous).sha256,'52c7d7b6fc72e3a7990a8b19289a1937b35a58350545fdc1a70badf7a2766696');
assert(readFileSync(ROOT+'/'+previous.replace('qa-build.json','qa-build.stderr.log'),'utf8').includes(
  "Error when reading 'test/features/adoption/adoption_ui_test_support.dart'"));
let source=raw.toString('utf8').replaceAll('\r\n','\n');
const replace=(a,b)=>{assert.equal(source.split(a).length,2,`Build boundary: ${a}`);source=source.replace(a,()=>b);};
replace("['--safe-area-retest', '--b2'].includes(process.argv[2])","['--safe-area-retest', '--b2', '--c5'].includes(process.argv[2])");
replace("const b2 = process.argv[2] === '--b2';",'const b2 = true;');
replace("'b2-build-20261120'",c5?"'c3-q3-witness-build-20261120-c5'":"'c3-q3-witness-build-20261120-c1'");
replace("'d122-b2-build'",c5?"'d122-c3-q3-witness-build-c5'":"'d122-c3-q3-witness-build-c1'");
replace("'integration_test/day122_b2_qa_app.dart'","'integration_test/day122_passive_home_native_test.dart'");
replace("'pubspec.yaml', 'pubspec.lock', target", "'pubspec.yaml', 'pubspec.lock', 'integration_test', 'test'");
replace("flutter('analyze', ['analyze', '--no-pub', target], 120000);", "flutter('analyze', ['analyze', '--no-pub', target, 'integration_test/day122_q3_action_witness.dart'], 120000);");
source=source.replace(/from\s*(['"])(\.[^'"]+)\1/g,(_,q,p)=>`from ${q}${new URL(p,template)}${q}`);
await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`)
  .catch(error=>{console.error(String(error.message));process.exitCode=1;});
