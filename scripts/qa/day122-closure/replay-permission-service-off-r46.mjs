import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {ROOT, read, ref} from '../day113/reconcile.mjs';
import {parsePermissionServiceTrace} from './permission-service-recovery-proof.mjs';
import {classifyServiceOff} from './permission-service-off-observation.mjs';

const base = 'output-evidence/ui-v033-v034-runtime/day-122';
const run = `${base}/closure-20261118-r46`;
const manifestPath = `${base}/publication-20261118-r46-terminal/manifest.json`;
const manifestPin = ref(manifestPath);
assert.equal(manifestPin.sha256,'4c89bdad5c5439810c1d40597225d06addf027a30bd0de9edec69bce944e9a30');
const manifest = read(manifestPath);
assert.equal(manifest.verdict,'NOT_ACCEPTED');
assert.equal(manifest.case_id,'D122-PERM-05');
const pins = [];
function raw(name) {
  const file = `${run}/${name}`;
  const item = manifest.files.find(x => x.path === file);
  assert(item, `Unsealed input: ${file}`);
  const observed = ref(file);
  assert.equal(observed.sha256,item.sha256);
  assert.equal(observed.bytes,item.bytes);
  pins.push(observed);
  return fs.readFileSync(path.join(ROOT,file),'utf8');
}
function deviceMs(ts) {
  assert.match(ts,/^11-18 \d{2}:\d{2}:\d{2}\.\d{3}$/);
  return Date.parse(`2026-${ts.replace(' ','T')}Z`); // Same-clock deltas only, not actual UTC.
}
const {pid} = JSON.parse(raw('launcher-pid.json'));
const log = raw('case-logcat.log');
const [offAt] = [...log.matchAll(/^(11-18 \d{2}:\d{2}:\d{2}\.\d{3}).+Settings changed for uri: content:\/\/settings\/secure\/location_mode\r?$/gm)].map(m => m[1]);
const through = log.trimEnd().split(/\r?\n/).at(-1).slice(0,18);
const off = JSON.parse(raw('service-off.json'));
const location = raw('location-after.txt');
assert.equal(off.expected,'false');
assert.equal(off.observed,'false');
assert.match(location,/^\s+Location Setting: false\s*$/m);
assert.doesNotMatch(location,/^\s+enabled=true\s*$/m);
const trace = parsePermissionServiceTrace(log,pid);
assert.deepEqual(trace.map(e => e.event),['PHASE','PHASE']);
assert.match(raw('picker-service-off.xml'),/Đang xử lý, Dùng khu vực hiện tại/);
const analysis = classifyServiceOff({
  events:trace.map(e => ({...e,at:deviceMs(e.at)})),
  offAt:deviceMs(offAt), observedThrough:deviceMs(through), platformStillOff:true,
});
assert.equal(analysis.decision,'OFF_ACQUISITION_TRUNCATED');
const receipt = {kind:'READ_ONLY_DIAGNOSTIC_NO_NATIVE_ACCEPTANCE',run:'R46',case_id:manifest.case_id,
  acceptance_unchanged:manifest.verdict,manifest:manifestPin,inputs:pins,pid,
  device_off_setting_changed_at:offAt,device_log_through:through,trace,analysis,
  limitation:'Android OFF was sampled before the action and at the later dumpsys; no terminal outcome or direct GMS settings response was captured.'};
const out = `${base}/diagnostic-20261118-r46-perm05-observation.json`;
fs.writeFileSync(path.join(ROOT,out),JSON.stringify(receipt,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({analysis,evidence:ref(out)}));
