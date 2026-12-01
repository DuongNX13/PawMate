// A newly approved bounded native canary; never reopen earlier runs.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {ROOT,read,ref,inventory} from '../day113/reconcile.mjs';
import {fingerprint} from '../day116/evidence.mjs';
const rel='output-evidence/ui-v033-v034-runtime/day-122/closure-20261021-r10',out=path.join(ROOT,rel);
assert(!fs.existsSync(out),'Fresh approved run required');
assert(!fs.existsSync(path.join(ROOT,'mobile/.day122-closure-flutter.lock')),'Shared Flutter lane occupied');
const baseline=read('output-evidence/ui-v033-v034-runtime/day-122/closure-20261020-r4/baseline.json');
const source=inventory().filter(pin=>baseline.source.some(old=>old.path===pin.path));
assert.equal(source.length,852);assert.equal(fingerprint(source),baseline.source_fingerprint);
const old=read('output-evidence/ui-v033-v034-runtime/day-122/diagnostic-20261021-command-monitor/verification.json');
old.inputs.forEach(pin=>assert.deepEqual(ref(pin.path),pin));
const history=[...old.historical,ref('output-evidence/ui-v033-v034-runtime/day-122/diagnostic-20261021-command-monitor/manifest.json')];
history.forEach(pin=>assert.deepEqual(ref(pin.path),pin));
const files=['scripts/qa/day122-closure/isolated-build.mjs','scripts/qa/day122-closure/DeviceCanary.ps1',
 'scripts/qa/day122-closure/native-journey.mjs','scripts/qa/day122-closure/CommandMonitor.ps1',
 'mobile/integration_test/day122_closure_journey_native_test.dart','mobile/integration_test/day122_closure_stages.dart'];
fs.mkdirSync(path.join(out,'rollback'),{recursive:true});
for(const file of files)fs.copyFileSync(path.join(ROOT,file),path.join(out,'rollback',path.basename(file)),fs.constants.COPYFILE_EXCL);
const write=(name,data)=>fs.writeFileSync(path.join(out,name),JSON.stringify(data,null,2)+'\n',{flag:'wx'});
const started='2026-10-21T08:32:19.034Z',deadline='2026-10-21T09:17:19.034Z';
assert(Date.now()<Date.parse(deadline)-15*60_000,'Do not begin near the hard deadline');
const config='C:/Users/duongnx/.android/avd/PawMate_API_35.avd/config.ini';
const authority={authorized:true,at:new Date().toISOString(),human_request:'tiếp tục',
 preceding_proposal:'45 minutes total, 1 QA build, 1 emulator boot, 1 Home/Pet 360x800 native entry, 0 native retry; no production or Supabase changes',
 started_at:started,deadline,max_total_minutes:45,max_builds:1,max_boots:1,max_native_entries:1,max_native_corrections:0,max_model_api_calls:0,
 journey:'TB-HOME-PET',viewport:[360,800],serial:'emulator-5556',production_changes:false,
 stop:'First build/boot/native failure or unsafe ownership/source drift; preserve failure; always attempt owned cleanup',
 scope:'NATIVE_RENDER_WIDGET_ACTION_REHEARSAL_NOT_TALKBACK',day122:'BLOCKED',day123:'NOT_STARTED'};
write('native-authority.json',authority);
const git=spawnSync('git',['rev-parse','HEAD'],{cwd:ROOT,encoding:'utf8',windowsHide:true,timeout:10000});assert.equal(git.status,0);
write('contract.json',{...authority,source_fingerprint:fingerprint(source),protected_files:852,
 source_preimages:files.map(ref),historical_manifests:history,avd_config:ref(config),git_head:git.stdout.trim(),
 rollback:'Restore only QA preimages if needed; original AVD read-only/no-snapshot, restore settings/readback and stop exact owned process; retain all evidence',
 outputs:['QA APK/source pins','3 frame-ID checkpoints + PNG/device/route metadata','diagnostics','cleanup readback','manifest/report'],
 non_goals:['Full Day122 PASS','TalkBack gesture proof','Day123','Production/cloud changes','Driver/toolchain replacement']});
console.log(JSON.stringify({prepared:rel,deadline,protected_files:852,source_fingerprint:fingerprint(source)}));
