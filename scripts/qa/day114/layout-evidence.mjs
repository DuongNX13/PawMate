import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {ROOT,ref,read,inventory} from '../day113/reconcile.mjs';
export const OUT=path.join(ROOT,'output-evidence/ui-v033-v034-runtime/day-114/layout-20261013-nav-r1');
export const PREVIOUS='output-evidence/ui-v033-v034-runtime/day-114/run-20261013-111723';
export const write=(name,value)=>fs.writeFileSync(path.join(OUT,name),JSON.stringify(value,null,2)+'\n',{flag:'wx'});
export const digest=files=>crypto.createHash('sha256').update(JSON.stringify(files)).digest('hex');
if(process.argv[2]==='start') {
  assert(!fs.existsSync(OUT),'Fresh run required');
  const source=read(PREVIOUS+'/source-final.json');
  const originalInputs=inventory().filter(p=>p.path!=='mobile/test/core/widgets/day114_bottom_nav_layout_test.dart');
  assert.equal(digest(originalInputs),source.fingerprint,'Unexpected mobile/backend source drift');
  const gate=read('docs/management/gates/D114-PROGRESS-20261013.json');
  assert.equal(gate.decision,'BLOCKED');
  for(const pin of [gate.manifest,gate.acceptance,gate.cleanup,gate.visual,gate.report,gate.dependency])
    assert.deepEqual(ref(pin.path),pin);
  fs.mkdirSync(path.join(OUT,'rollback'),{recursive:true});
  for(const file of ['mobile/lib/core/widgets/pawmate_bottom_nav.dart','mobile/test/core/widgets/pawmate_bottom_nav_accessibility_test.dart'])
    fs.copyFileSync(path.join(ROOT,file),path.join(OUT,'rollback',path.basename(file)),fs.constants.COPYFILE_EXCL);
  write('baseline.json',{at:new Date().toISOString(),fingerprint:source.fingerprint,files:inventory(),
    historical_gate:ref('docs/management/gates/D114-PROGRESS-20261013.json'),
    original_state_manifest:gate.manifest,
    permitted_production:['mobile/lib/core/widgets/pawmate_bottom_nav.dart'],
    protected:source.protected.filter(p=>!p.path.endsWith('pawmate_bottom_nav.dart')),
    nav_before:ref('mobile/lib/core/widgets/pawmate_bottom_nav.dart'),
    next_day_started:false,external_writes:0});
  console.log(JSON.stringify({baseline:'PASS',files:source.files.length,out:OUT}));
}
if(process.argv[2]==='nav-lock') {
  const files=inventory();
  write('source-lock.json',{at:new Date().toISOString(),fingerprint:digest(files),files});
  console.log(JSON.stringify({locked:files.length,fingerprint:digest(files)}));
}
