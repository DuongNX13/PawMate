import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {ROOT, OUT, ref, read, inventory, write} from './evidence.mjs';

const text = p => fs.readFileSync(path.resolve(ROOT,p),'utf8').replace(/^\uFEFF/,'');
const digest = value => crypto.createHash('sha256').update(JSON.stringify(value)).digest('hex');
const allowed = [
  'mobile/lib/features/auth/presentation/login_screen.dart',
  'mobile/lib/features/health/presentation/health_timeline_screen.dart',
  'mobile/lib/features/health_hub/presentation/health_hub_screen.dart',
  'mobile/lib/features/pets/presentation/pet_list_screen.dart',
  'mobile/lib/features/rescue/application/rescue_create_provider.dart',
  'mobile/lib/features/rescue/presentation/rescue_info_form_screen.dart',
  'mobile/lib/features/vets/presentation/vet_list_screen.dart',
  'mobile/test/features/adoption/day55_adoption_request_chat_widget_states_test.dart',
  'mobile/test/features/auth/login_screen_test.dart',
  'mobile/test/features/auth/otp_screen_test.dart',
  'mobile/test/features/auth/register_screen_test.dart',
  'mobile/test/features/day114_core_states_test.dart',
  'mobile/test/features/preferences/day60_health_preferences_screen_test.dart',
  'mobile/test/features/rescue/rescue_create_provider_test.dart',
  'mobile/test/features/rescue/rescue_create_screen_test.dart',
  'mobile/test/test_support/day114_capture.dart',
  ...['320x568','360x844','390x844','412x915','430x932'].map(v=>
    `mobile/test/visual/goldens/day13/p1-02-login-error-${v}.png`),
];
export function checkPin(pin) {assert.deepEqual(ref(pin.path),pin,`Artifact drift: ${pin.path}`);}
export function validate(manifest,{checkFiles=true}={}) {
  assert.equal(manifest.day,114);assert.equal(manifest.next_day_started,false);
  assert.match(manifest.source_fingerprint,/^[a-f0-9]{64}$/);
  assert.equal(manifest.rows.length,14);
  const expected=Array.from({length:14},(_,i)=>`ST-${String(i+1).padStart(2,'0')}`);
  assert.deepEqual(manifest.rows.map(r=>r.id).sort(),expected);
  assert.equal(manifest.quality.full_exit,0);assert.equal(manifest.quality.capture_exit,0);
  assert.equal(manifest.quality.analyze_exit,0);assert.equal(manifest.quality.build_exit,0);
  assert(manifest.quality.line_coverage>=80);
  assert.equal(manifest.quality.new_skips,0);
  assert.equal(manifest.quality.source_fingerprint,manifest.source_fingerprint);
  for(const row of manifest.rows) {
    assert.equal(row.verdict,'PASS');assert.equal(row.source_fingerprint,manifest.source_fingerprint);
    for(const key of ['owner','trigger','recovery','test_id','source','actual'])
      assert.equal(typeof row[key],'string'),assert(row[key].length>0,`Missing ${key}`);
    assert.equal(row.proof_kind,'WIDGET_WITH_DECLARED_DOUBLES');
    assert.equal(row.screenshot.viewport.width,390);assert.equal(row.screenshot.viewport.height,844);
    assert.equal(row.screenshot.metadata.id,row.id);
    assert.equal(row.screenshot.metadata.test,row.test_id);
    assert.equal(row.screenshot.metadata.kind,'production-owner-widget-with-declared-test-doubles');
    assert(row.screenshot.png.bytes>1000);
    assert.match(row.screenshot.png.sha256,/^[a-f0-9]{64}$/);
    assert.equal(row.visual_review.status,'PASS');assert.equal(row.visual_review.mode,'SELF_CHECK');
    if(checkFiles) {
      checkPin(row.screenshot.png);checkPin(row.screenshot.json);checkPin(row.source_pin);
      const png=fs.readFileSync(path.resolve(ROOT,row.screenshot.png.path));
      assert.equal(png.subarray(1,4).toString(),'PNG');
      assert.equal(png.readUInt32BE(16),390);assert.equal(png.readUInt32BE(20),844);
      assert(text(path.join(OUT,'capture-sealed4.stdout.log')).includes(row.test_id));
      assert(text(row.test_file).includes(row.test_source_anchor));
    }
  }
  if(checkFiles) manifest.artifacts.forEach(checkPin);
  return {decision:'PASS',required:14,passed:14,check_files:checkFiles};
}

const rows = [
  ['ST-01','P1-07 Home / shared P1-05 Pet List','petBackendList request fails without HTTP status; no cache fixture','Thử lại → fresh request; navigation geometry unchanged','mobile/lib/features/pets/presentation/pet_list_screen.dart','Offline recovery request completed after explicitly restoring fixture connectivity'],
  ['ST-02','P1-07 Home / shared P1-05 Pet List','PetApiException statusCode503','Thử lại invalidates owning request; keep navigation','mobile/lib/features/pets/presentation/pet_list_screen.dart','HTTP server error rendered as error, not offline'],
  ['ST-03','P1-12 Health Timeline','First health request remains pending','Skeleton → existing empty timeline when request resolves; nav fixed','mobile/lib/features/health/presentation/health_timeline_screen.dart','Pending/complete assertion preserves bottom-nav rectangle'],
  ['ST-04','P1-12 Health Timeline / existing Pet Home','Loaded pet collection is empty','Thêm hồ sơ thú cưng → /pets/create?returnTo=%2Fhealth','mobile/lib/features/health/presentation/health_timeline_screen.dart','Actual CTA navigates to pet creation, not add-event without a pet'],
  ['ST-05','P2-01 Rescue Home target-enabled','Actual owning provider loads empty nearby collection','Báo mất → /rescue/create; refresh remains available','mobile/lib/features/rescue/presentation/rescue_home_screen.dart','Empty collection has reachable report CTA; default production flags remain false/false'],
  ['ST-06','P1-09 Vet List / shared finder session','Active query and 24/7 filter return empty API collection','Xóa bộ lọc → reset actual session/query and refetch','mobile/lib/features/vets/presentation/vet_list_screen.dart','Two requests; second keyword empty and only24h false'],
  ['ST-07','P1-02 Login → P1-07 Home','Successful login response and secure session save','Route /pets; actual Home renders empty first-pet CTA','mobile/lib/features/auth/presentation/login_screen.dart','Session persisted before actual PetHomeScreen appears'],
  ['ST-08','P1-02 Login','Wrong-credentials API response','Thử lại; preserve email/password; later successful response completes','mobile/lib/features/auth/presentation/login_screen.dart','Inline failure, preserved input, retry call count2 and session save'],
  ['ST-09','P1-03 Register → P1-04 OTP','Registration response creates verification window','OTP route/identity/deadlines; resend disabled until timer','mobile/lib/features/auth/presentation/otp_screen.dart','Paired register route/window test plus actual OTP screen/timer tests; screenshot is OTP checkpoint, not a single end-to-end registration journey'],
  ['ST-10','P1-03 Register','Backend rejects duplicate email field','Inline field error; preserve input, edit/retry without navigating','mobile/lib/features/auth/presentation/register_screen.dart','Duplicate-email response keeps entered email and stays on registration'],
  ['ST-11','P2-14 Notification Preferences','Actual save succeeds','Success toast; persisted data survives reopen','mobile/lib/features/profile/presentation/notification_preferences_screen.dart','Source updated and reloaded values equal submitted settings'],
  ['ST-12','P2-14 Preferences + P2-02/03 rescue private draft','Actual save rejects request','Keep draft; retry/cancel; selected rescue media retained','mobile/lib/features/profile/presentation/notification_preferences_screen.dart','Preferences draft/live-region retained; rescue same-session media and session-race guards tested'],
  ['ST-13','P2-03 Lost Info Form / P2-02 draft','Publish fails after native review confirmation','Đăng lại reopens review; Lưu nháp persists without uploading/publishing','mobile/lib/features/rescue/presentation/rescue_info_form_screen.dart','Standard/small-text2 forms keep media/draft; save-only increments update only'],
  ['ST-14','P2-11 Adoption Request Form','Valid request submission returns request/thread','Mở cuộc trò chuyện / Xem đơn của tôi','mobile/lib/features/adoption/presentation/adoption_request_form_screen.dart','Actual form submission confirmation; both CTA destinations and returned thread ID verified'],
];

function quality() {
  const commands=['capture-sealed4','full-mobile-sealed3','analyze-sealed3','build-debug-sealed3'];
  const records=commands.map(n=>read(path.join(OUT,n+'.result.json')));
  records.forEach(r=>assert.equal(r.exit_code,0,`${r.name} must pass`));
  const full=text(records[1].stdout), capture=text(records[0].stdout);
  assert(full.includes('All tests passed!'));assert(capture.includes('All tests passed!'));
  assert(!capture.includes('would not hit test'),'Contextual capture has an invalid interaction');
  const count=log=>Number(log.match(/\+(\d+)(?: ~\d+)?: All tests passed!/)[1]);
  const skips=[...full.matchAll(/Skip: (.+)/g)].map(m=>m[1].trim());
  assert.deepEqual(skips,['Requires the local PawMate backend and seeded mobile E2E account.']);
  const lines=text('mobile/coverage/lcov.info').split(/\r?\n/);
  const total=lines.filter(l=>l.startsWith('LF:')).reduce((a,l)=>a+Number(l.slice(3)),0);
  const hit=lines.filter(l=>l.startsWith('LH:')).reduce((a,l)=>a+Number(l.slice(3)),0);
  return {full_exit:0,capture_exit:0,analyze_exit:0,build_exit:0,
    full_passed:count(full),focused_passed:count(capture),declared_skips:skips,new_skips:0,
    line_coverage:Number((100*hit/total).toFixed(2)),line_hit:hit,line_total:total};
}

function generate() {
  const baseline=read(path.join(OUT,'baseline.json')), current=inventory();
  const before=new Map(baseline.files.map(r=>[r.path,r]));
  const now=new Map(current.map(r=>[r.path,r]));
  const delta=current.filter(r=>before.get(r.path)?.sha256!==r.sha256);
  assert(delta.every(r=>allowed.includes(r.path)),'Out-of-scope source delta');
  assert(baseline.files.every(r=>now.has(r.path)),'Source deletion');
  baseline.protected.forEach(checkPin);checkPin(baseline.dependency);
  assert(delta.every(r=>!r.path.startsWith('backend/')));
  const fingerprint=digest(current), q={...quality(),source_fingerprint:fingerprint};
  const lock=read(path.join(OUT,'source-lock-final-r3.json'));
  assert.equal(lock.fingerprint,fingerprint,'Source changed after acceptance lock');
  for(const name of ['capture-sealed4','full-mobile-sealed3','analyze-sealed3','build-debug-sealed3'])
    assert(Date.parse(read(path.join(OUT,name+'.result.json')).started_at)>=Date.parse(lock.at),'Command precedes source lock');
  const directory=path.join(OUT,'screenshots-sealed4');
  const result=rows.map(([id,owner,trigger,recovery,source,actual])=>{
    const metadata=read(path.join(directory,id+'.json'));
    const testFiles=allowed.filter(p=>p.endsWith('_test.dart'));
    const sourceAnchor=id==='ST-13'?'D114-ST13 contextual capture':metadata.test;
    const testFile=testFiles.find(p=>text(p).includes(sourceAnchor));
    assert(testFile,`No actual owning testcase for ${id}`);
    return {id,owner,trigger,recovery,source,source_pin:ref(source),actual,
      test_id:metadata.test,test_file:testFile,test_source_anchor:sourceAnchor,verdict:'PASS',proof_kind:'WIDGET_WITH_DECLARED_DOUBLES',
      source_fingerprint:fingerprint,
      screenshot:{png:ref(path.join(directory,id+'.png')),json:ref(path.join(directory,id+'.json')),
        viewport:metadata.viewport,metadata},
      visual_review:{mode:'SELF_CHECK',status:'PASS',reviewer:'/root',
        limit:'Native service, cloud, screen-reader speech and every owning-screen runtime combination are not claimed'}};
  });
  const files=fs.readdirSync(directory).filter(n=>n.endsWith('.png')||n.endsWith('.json')).map(n=>ref(path.join(directory,n)));
  const artifactNames=['baseline.json','source-lock-final-r3.json','srs-core-states.json','format-final.result.json',
    ...['capture-sealed4','full-mobile-sealed3','analyze-sealed3','build-debug-sealed3',
      'core-red','core-green','rescue-red-r2','rescue-green','auth-retry-red','auth-retry-green',
      'rescue-guard-red-r2','rescue-guard-green-r2','health-hub-empty-red','health-hub-empty-green',
      'validator-tests-final'].flatMap(n=>[n+'.result.json',n+'.stdout.log',n+'.stderr.log'])];
  fs.mkdirSync(path.join(OUT,'build'),{recursive:true});
  fs.mkdirSync(path.join(OUT,'coverage'),{recursive:true});
  for(const [source,target] of [['mobile/build/app/outputs/flutter-apk/app-debug.apk','build/app-debug.apk'],['mobile/coverage/lcov.info','coverage/lcov.info']]) {
    const dest=path.join(OUT,target);
    if(fs.existsSync(dest)) {
      const current=ref(source), existing=ref(dest);
      assert.equal(existing.sha256,current.sha256,'Existing immutable copy differs');assert.equal(existing.bytes,current.bytes);
    } else fs.copyFileSync(path.join(ROOT,source),dest,fs.constants.COPYFILE_EXCL);
  }
  const manifest={schema_version:1,day:114,run_id:path.basename(OUT),created_at:new Date().toISOString(),
    source_fingerprint:fingerprint,next_day_started:false,rows:result,quality:q,
    artifacts:[...artifactNames.map(n=>ref(path.join(OUT,n))),ref(path.join(OUT,'build/app-debug.apk')),ref(path.join(OUT,'coverage/lcov.info')),...files],
    final_day_gate:'BLOCKED_PENDING_PROTECTED_BOTTOM_NAV_STRESS_LAYOUT',
    stress_visual_review:{status:'FAIL',screen:'Health Hub',viewport:'320x568',text_scale:2,
      evidence:ref(path.join(directory,'ST-04-hub-small-text2.png')),
      finding:'Protected shared bottom-navigation labels wrap/ellipsis and are visually cut at large text scale. Source unchanged from baseline; core behavior tests do not prove visual fitness.',
      correction_requires:'Separate bounded deviation for protected shared bottom-nav; keep normal-scale anchor geometry/icons/colors unchanged'},
    applicability_exceptions:[
      'P1-01 is a local onboarding flow: do not manufacture a network dependency.',
      'P2-13 knowledge content is bundled editorial; pet collection uses its existing local projection, not a new remote knowledge API.',
      'P1-06 first-pet creation is the recovery destination, not an empty collection overlay.',
      'P1-16 update states belong to actual profile/control mutation forms rather than the read-only dashboard.',
      'Full cross-owner 36-state runtime matrix remains Day116; this is Day114 implementation/state-owner evidence.',
    ]};
  const validation=validate(manifest);
  write('source-final.json',{captured_at:new Date().toISOString(),fingerprint,files:current,
    baseline:ref(path.join(OUT,'baseline.json')),delta,protected:baseline.protected,
    backend_and_lockfile_equivalent:true,external_writes:0});
  write('acceptance-manifest.json',manifest);
  write('acceptance-validation.json',{...validation,manifest:ref(path.join(OUT,'acceptance-manifest.json'))});
  console.log(JSON.stringify({validation,quality:q,delta:delta.length,source:fingerprint}));
}
if(process.argv[2]==='generate') generate();
if(process.argv[2]==='validate') console.log(JSON.stringify(validate(read(path.join(OUT,'acceptance-manifest.json')))));
if(['lock','lock-final','lock-final-r3'].includes(process.argv[2])) {
  const name={lock:'source-lock.json','lock-final':'source-lock-final.json','lock-final-r3':'source-lock-final-r3.json'}[process.argv[2]];
  const files=inventory();write(name,{at:new Date().toISOString(),fingerprint:digest(files),files});
  console.log(JSON.stringify({files:files.length,fingerprint:digest(files)}));
}
