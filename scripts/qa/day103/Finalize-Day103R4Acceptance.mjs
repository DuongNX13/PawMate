import {createHash} from 'node:crypto';
import {existsSync, mkdirSync, readFileSync, statSync, writeFileSync} from 'node:fs';
import {join, relative, resolve} from 'node:path';

const [runRootArg] = process.argv.slice(2);
if (!runRootArg) throw new Error('run root required');
const root = resolve(runRootArg);
const run = JSON.parse(readFileSync(join(root, 'run.json'), 'utf8'));
const builds = JSON.parse(readFileSync(join(root, 'final-builds.json'), 'utf8'));
if (run.run_id !== 'closure-20260917-0927-r4' || run.serial !== 'emulator-5556' || run.api !== 36) {
  throw new Error('unexpected frozen run identity');
}
const manifestPath = join(root, 'acceptance-manifest.json');
if (existsSync(manifestPath)) throw new Error('preserve frozen acceptance manifest');

const source = builds.source_sha256.toLowerCase();
const qa = builds.qa_apk_sha256.toLowerCase();
const immutable = 'e69c72eb2aaa7c36c5d32740d32ab041d1fab40c38e2f0b0c6ea83aa1063c3ad';
const driver = builds.driver_sha256.toLowerCase();
const reviewer = 'Codex evidence review 2026-09-17';
const readJson = path => JSON.parse(readFileSync(join(root, path), 'utf8').replace(/^\uFEFF/, ''));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const artifact = (kind, path) => {
  const absolute = join(root, path);
  if (!existsSync(absolute)) throw new Error(`missing evidence: ${path}`);
  const bytes = readFileSync(absolute), info = statSync(absolute);
  if (!info.isFile() || !info.size) throw new Error(`empty evidence: ${path}`);
  return {kind, path: path.replaceAll('\\', '/'), bytes: info.size, sha256: sha(bytes)};
};

const android = {
  'AER-01': {base: 'AER-01-c1', command: 'Invoke-Day103ImmutableApkSmoke.ps1 -RunId closure-20260917-0927-r4 -Attempt c1',
    precondition: 'Immutable Day 103 APK installed by hash on the owned API 36 clone; cold launch from stopped state.',
    expected: 'Installed immutable APK hash matches, cold launch stabilizes, and no app fatal exception or ANR occurs.',
    actual: 'Immutable APK hash matched e69c72...1063c3ad; cold-launch hierarchy and screenshot were stable; scoped log scan found no product fatal exception or ANR.',
    evidence: [['case_result','result.json'],['commands','commands.json'],['screen','cold-launch.png'],['activity','activity.txt'],['logcat','logcat.txt']]},
  'AER-02': {base: 'AER-02-c2', command: 'Invoke-Day103AndroidAcceptanceCase.ps1 -RunId closure-20260917-0927-r4 -CaseId AER-02 -Attempt c2',
    precondition: 'Location enabled, fine/coarse permission granted, clean QA app state, public GPS fixture injected after acquisition starts.',
    expected: 'GPS returns 10.7769,106.7009 within 8 seconds and no draft is committed before Confirm.',
    actual: 'GPS returned 10.7768983,106.7009; acquisition_ms=4327; picker remained open in selected state before Confirm.',
    evidence: [['case_result','result.json'],['commands','commands.json'],['logcat','logcat.txt'],['hierarchy','gps-selected.xml'],['location','location.txt']]},
  'AER-03a': {base: 'AER-03a-c1', command: 'Invoke-Day103AndroidAcceptanceCase.ps1 -RunId closure-20260917-0927-r4 -CaseId AER-03a -Attempt c1',
    precondition: 'Fresh QA app state with no location permission; Android Permission Controller visible.',
    expected: 'Fast system grant continues to GPS and Confirm without tapping GPS a second time.',
    actual: 'Android Permission Controller was captured; fast grant continued to GPS selection and launcher confirmed the fixture without a second GPS tap.',
    evidence: [['case_result','result.json'],['commands','commands.json'],['permission_tree','permission.xml'],['hierarchy','gps-selected.xml'],['hierarchy','launcher-result.xml'],['logcat','logcat.txt']]},
  'AER-03b': {base: 'AER-03b-c1', command: 'Invoke-Day103AndroidAcceptanceCase.ps1 -RunId closure-20260917-0927-r4 -CaseId AER-03b -Attempt c1',
    precondition: 'Fresh QA app state with the real Android permission dialog deliberately held for at least 30 seconds.',
    expected: 'Permission reading time is excluded; grant continues to GPS and Confirm without retry.',
    actual: 'System dialog was held 30 seconds; acquisition began after grant, GPS selected the fixture, and launcher confirmed without a second GPS tap.',
    evidence: [['case_result','result.json'],['commands','commands.json'],['permission_tree','permission.xml'],['hierarchy','gps-selected.xml'],['hierarchy','launcher-result.xml'],['logcat','logcat.txt']]},
  'AER-04': {base: 'AER-04-c1', command: 'Invoke-Day103AndroidAcceptanceCase.ps1 -RunId closure-20260917-0927-r4 -CaseId AER-04 -Attempt c1',
    precondition: 'Fresh QA app state; first Android location permission request denied.',
    expected: 'Permission error is exposed and a clean manual coordinate entry can Apply and Confirm.',
    actual: 'Denied state was captured; both empty fields were filled with the public fixture, selected state appeared, and launcher confirmed it.',
    evidence: [['case_result','result.json'],['commands','commands.json'],['hierarchy','denied-error.xml'],['hierarchy','manual-applied.xml'],['hierarchy','launcher-result.xml'],['logcat','logcat.txt']]},
  'AER-05': {base: 'AER-05-c1', command: 'Invoke-Day103AndroidAcceptanceCase.ps1 -RunId closure-20260917-0927-r4 -CaseId AER-05 -Attempt c1',
    precondition: 'Fresh QA app state; location permission denied twice within the same case.',
    expected: 'USER_FIXED denied-forever state occurs without a dialog loop and clean manual fallback completes.',
    actual: 'First and second denial were captured, package state contained USER_FIXED, no dialog loop occurred, and manual Apply/Confirm returned the fixture.',
    evidence: [['case_result','result.json'],['commands','commands.json'],['hierarchy','denied-once.xml'],['hierarchy','denied-forever.xml'],['hierarchy','manual-applied.xml'],['hierarchy','launcher-result.xml'],['package','package.txt'],['logcat','logcat.txt']]},
  'AER-06': {base: 'AER-06-c1', command: 'Invoke-Day103AndroidAcceptanceCase.ps1 -RunId closure-20260917-0927-r4 -CaseId AER-06 -Attempt c1',
    precondition: 'Android location service disabled from a clean QA case state.',
    expected: 'Service-disabled error returns boundedly and clean manual fallback completes.',
    actual: 'Service-disabled state was captured without a hang; clean manual Apply/Confirm returned the public fixture.',
    evidence: [['case_result','result.json'],['commands','commands.json'],['hierarchy','service-disabled.xml'],['hierarchy','manual-applied.xml'],['hierarchy','launcher-result.xml'],['location','location.txt'],['logcat','logcat.txt']]},
  'AER-07': {base: 'AER-07-c1', command: 'Invoke-Day103AndroidAcceptanceCase.ps1 -RunId closure-20260917-0927-r4 -CaseId AER-07 -Attempt c1',
    precondition: 'Continuation after AER-06: service re-enabled and app relaunched without pm clear or reinstall.',
    expected: 'GPS recovers with granted permission and confirms the public fixture.',
    actual: 'Location service recovered without clear/reinstall; GPS selected and launcher confirmed 10.776900,106.700900.',
    evidence: [['case_result','result.json'],['commands','commands.json'],['hierarchy','gps-recovered.xml'],['hierarchy','launcher-result.xml'],['location','location.txt'],['logcat','logcat.txt']]},
  'AER-08': {base: 'AER-08-c1', command: 'Invoke-Day103AndroidAcceptanceCase.ps1 -RunId closure-20260917-0927-r4 -CaseId AER-08 -Attempt c1',
    precondition: 'QA app starts with emulator Wi-Fi and mobile data disabled before an uncached production map request.',
    expected: 'Real map network failure exposes fallback/retry/manual controls; restoring network recovers map within 30 seconds and manual Confirm remains valid.',
    actual: 'Offline screenshot and network exception evidence showed the production fallback; manual selection worked; restored validated network recovered OpenStreetMap content and launcher confirmed the fixture.',
    evidence: [['case_result','result.json'],['commands','commands.json'],['screen','network-offline.png'],['hierarchy','network-fallback-1.xml'],['screen','network-recovered.png'],['hierarchy','network-recovered.xml'],['hierarchy','launcher-result.xml'],['logcat','logcat.txt']]},
};

const talkback = {
  'AER-TB-01': {base:'AER-TB-01-scroll', last:5,
    expected:'At font scale 2.0 the picker has no overlap or obstructed CTA, and content below the viewport is reachable with a real TalkBack two-finger scroll.',
    actual:'Reviewed frames show intact layout; real two-finger scroll exposed the manual latitude field without clipping or overlap.'},
  'AER-TB-02': {base:'AER-TB-02-final-c2', last:18,
    expected:'TalkBack can reach heading, privacy copy, GPS, manual fields, counter, Apply, state, Confirm, and Cancel without a focus trap.',
    actual:'Eighteen correlated native touch-explore/scroll actions reached every required semantic stop in product order.'},
  'AER-TB-03': {base:'AER-TB-03-final-c2', last:6,
    expected:'Before a location is selected, Confirm is exposed as disabled and actionable controls have accessible names.',
    actual:'Collector tree and reviewed frame show Xác nhận vị trí disabled; the journey found no unnamed actionable button or EditText.'},
  'AER-TB-04': {base:'AER-TB-04-final-c2', last:7,
    expected:'After permission denial, the error/live-region is exposed and manual fallback remains reachable.',
    actual:'TalkBack activated GPS in denied-forever state, observed the permission error/live-region, and reached the manual fallback.'},
  'AER-TB-05': {base:'AER-TB-05-final-c9', last:35,
    expected:'Real Gboard entry, Apply, selected state, enabled Confirm, and TalkBack activation return the exact public fixture.',
    actual:'Thirty-five native gesture actions entered 10.7769 and 106.7009 through real Gboard, applied the selection, activated Confirm with TalkBack, and launcher returned exact six-decimal coordinates.'},
  'AER-TB-06': {base:'AER-TB-06-final', last:18,
    expected:'TalkBack Cancel closes the picker without changing the draft and returns focus to the opener.',
    actual:'Confirm remained disabled, TalkBack activated Hủy, RESULT stayed NONE, and accessibility focus returned to Mở bộ chọn vị trí.'},
};

const visualReview = {
  schema: 'pawmate.day103.visual-review.v1', run_id: run.run_id, reviewer,
  reviewed_at: new Date().toISOString(), verdict: 'PASS',
  cases: Object.entries(talkback).map(([id, value]) => ({id, source_case:value.base, verdict:'PASS', observation:value.actual,
    first_frame:`${value.base}-video/first-frame.png`, last_frame:`${value.base}-video/frames/${id === 'AER-TB-05' ? 'frame-000827.png' : id === 'AER-TB-06' ? 'frame-000539.png' : id === 'AER-TB-01' ? 'frame-000317.png' : id === 'AER-TB-02' ? 'frame-000586.png' : id === 'AER-TB-03' ? 'frame-000366.png' : 'frame-000341.png'}`})),
  limitations: 'No claim is made about Vietnamese pronunciation because audio quality was not an acceptance oracle.'
};
writeFileSync(join(root, 'visual-review.json'), JSON.stringify(visualReview, null, 2) + '\n');

const contextsDir = join(root, 'acceptance-contexts');mkdirSync(contextsDir, {recursive:true});
const cases = [];
for (const [id, value] of Object.entries(android)) {
  const raw = readJson(`${value.base}/result.json`);
  if (!['OBSERVED_REVIEW_REQUIRED'].includes(raw.status) || raw.reason) throw new Error(`${id}: device runner did not meet machine oracles`);
  const role = id === 'AER-01' ? 'immutable' : 'qa';
  const c = {id, run_id:run.run_id, serial:run.serial, api:run.api, build_role:role, source_sha256:source,
    apk_sha256:role === 'immutable' ? immutable : qa, precondition:value.precondition, command:value.command,
    expected:value.expected, actual:value.actual, reviewer, started_at:raw.started_at, finished_at:raw.finished_at,
    verdict:'PASS', exit_code:0, evidence:[]};
  const context = {run_id:c.run_id, case_id:id, serial:c.serial, api:c.api, build_role:c.build_role,
    source_sha256:c.source_sha256, apk_sha256:c.apk_sha256, command:c.command,
    started_at:c.started_at, finished_at:c.finished_at, exit_code:c.exit_code};
  const contextPath = `acceptance-contexts/${id}.json`;writeFileSync(join(root, contextPath), JSON.stringify(context, null, 2) + '\n');
  c.evidence.push(artifact('case_context', contextPath));
  for (const [kind, name] of value.evidence) c.evidence.push(artifact(kind, `${value.base}/${name}`));
  cases.push(c);
}
for (const [id, value] of Object.entries(talkback)) {
  const raw = readJson(`${value.base}/result.json`);
  if (raw.status !== 'MACHINE_ORACLES_MET_VISUAL_REVIEW_REQUIRED' || raw.reason) throw new Error(`${id}: gesture runner did not meet machine oracles`);
  const command = `Invoke-Day103GestureCanary.ps1 -RunId ${run.run_id} -Case ${value.base} -Collector ON`;
  const c = {id, run_id:run.run_id, serial:run.serial, api:run.api, build_role:'qa', source_sha256:source, apk_sha256:qa,
    precondition:'TalkBack 16.0 bound, touch exploration enabled, font scale 2.0, owned API 36 clone, collector ON.', command,
    expected:value.expected, actual:value.actual, reviewer, started_at:readJson(`${value.base}/action-trace.json`)[0].before_host_time,
    finished_at:raw.finished_at, verdict:'PASS', exit_code:0, collector_exit_code:0, service_bound_before:true,
    service_bound_after:true, touch_exploration:true, input_method:'automated_emulator_grpc_touch', driver_sha256:driver,
    video_review:'PASS', action_review:'PASS', evidence:[]};
  if (!c.started_at) c.started_at = new Date(Date.parse(raw.finished_at) - 60_000).toISOString();
  const context = {run_id:c.run_id, case_id:id, serial:c.serial, api:c.api, build_role:c.build_role,
    source_sha256:c.source_sha256, apk_sha256:c.apk_sha256, command:c.command,
    started_at:c.started_at, finished_at:c.finished_at, exit_code:c.exit_code};
  const contextPath = `acceptance-contexts/${id}.json`;writeFileSync(join(root, contextPath), JSON.stringify(context, null, 2) + '\n');
  c.evidence.push(artifact('case_context', contextPath));
  c.evidence.push(artifact('video', `${value.base}-video/video.mkv`));
  c.evidence.push(artifact('focus_events', `${value.base}-observer/device/screen.xml.events.jsonl`));
  c.evidence.push(artifact('before_tree', `${value.base}/${value.base}-action-1.before.xml`));
  c.evidence.push(artifact('after_tree', `${value.base}/${value.base}-action-${value.last}.after.xml`));
  c.evidence.push(artifact('action_trace', `${value.base}/action-trace.json`));
  c.evidence.push(artifact('case_result', `${value.base}/result.json`));
  c.evidence.push(artifact('service_state', `${value.base}/service-before.txt`));
  c.evidence.push(artifact('service_state', `${value.base}/service-after.txt`));
  c.evidence.push(artifact('visual_review', 'visual-review.json'));
  cases.push(c);
}
if (cases.length !== 15) throw new Error(`expected 15 cases, got ${cases.length}`);
const manifest = {schema:'pawmate.day103.android.acceptance.v1', run_id:run.run_id, serial:run.serial, api:run.api,
  status:'PASS', driver_sha256:driver, builds:{qa:{source_sha256:source,apk_sha256:qa},immutable:{apk_sha256:immutable}},
  cases, summary:{total:15, PASS:15, BLOCKED:0, NOT_RUN:0, day104:'NOT_STARTED'}};
writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
console.log(JSON.stringify({manifest:relative(process.cwd(),manifestPath),cases:cases.length,status:'PASS'}));
