import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import {ROOT,read,ref} from '../day113/reconcile.mjs';
const rel='output-evidence/ui-v033-v034-runtime/day-122/onboarding-20261020-r3',out=path.join(ROOT,rel);
const parent='output-evidence/ui-v033-v034-runtime/day-122/host-20261020-r2';
const save=(p,v)=>fs.writeFileSync(path.join(out,p),JSON.stringify(v,null,2)+'\n',{flag:'wx'});
if(process.argv[2]==='reconcile'){
 const old=read(`${parent}/acceptance-manifest.json`),result=read(`${rel}/runtime-result.json`),response=read(`${rel}/response.json`);
 assert.equal(result.exit_code,0);assert.equal(result.capture_error,null);assert.equal(result.checkpoints,2);
 assert.equal(response.run,'onboarding-r3');assert.equal(response.rows.length,1);assert.equal(response.rows[0].id,'ANDROID-STRESS-Onboarding');assert.equal(response.rows[0].runtime,'PASS');
 const reviewed=[
  {id:'ANDROID-P1-08-360x800',visual:'PASS',notes:'Both original-resolution checkpoints: five tabs at physical bottom above home indicator; white labels/icons on active Vet; shield Rescue; photo/card, info affordance, rating, hours/address and two CTAs fit. Two-line location banner wraps between words; map fixture is not live GPS.'},
  {id:'ANDROID-P1-08-430x932',visual:'PASS',notes:'Both originals: adaptive larger map area, clinic card and two CTAs fully above unchanged bottom nav; address wraps to two natural lines; location banner one line; top header clear of status bar. No live map/network claim.'},
  {id:'ANDROID-P2-10-360x800',visual:'PASS',notes:'Top/end originals: hero photo with separate Back/share targets below status bar; name/status and trait chips fit; health/verified cards and description fully visible at end; fixed favorite/adoption CTA above home indicator. No backend action claim.'},
  {id:'ANDROID-P1-03-360x800',visual:'FAIL',defect:'D122-VIS-001',notes:'Top original places part of Back circle inside status bar; end scroll moves it further upward. Source has SafeArea(top:false) and Positioned(top:16). Independent local rendering probe (not an independent reviewer) receives MediaQuery top32 and measures target top16. Product not modified.'},
  {id:'ANDROID-STRESS-Onboarding',visual:'REVIEW_REQUIRED',notes:'New originals match Onboarding, not PetEdit. Native IME present; continue CTA fully visible at y51..121dp above IME y285dp. Header is long and scrollable at font2. Need middle-form checkpoint before accepting all content layout; two endpoints alone do not cover the three inputs.'},
 ];
 for(const r of reviewed){
  const source=old.rows.find(x=>x.id===r.id);assert(source);
  r.evidence=r.id==='ANDROID-STRESS-Onboarding'?['1-top.png','2-end.png','2-end.json','response.json'].map(f=>ref(`${rel}/${f}`)):source.evidence.filter(x=>x.path.endsWith('.png'));
 }
 save('visual-observations.json',{at:new Date().toISOString(),mode:'SELF_CHECK',original_resolution:true,reviewer:'current agent',rows:reviewed,limits:'Only these five rows evaluated in this tranche; no independent review and no wholesale visual PASS'});
 const rows=old.rows.map(original=>{
  const r={...original,evidence:[...original.evidence],inherited_from:ref(`${parent}/acceptance-manifest.json`)};
  if(r.id==='ANDROID-STRESS-Onboarding'){
   r.runtime='PASS';r.verdict='REVIEW_REQUIRED';r.batch='onboarding-r3';
   r.evidence=['runtime-result.json','response.json','1-top.png','2-end.png','1-top.json','2-end.json'].map(f=>ref(`${rel}/${f}`));
  }
  const review=reviewed.find(x=>x.id===r.id);
  if(review){r.visual=review.visual;r.visual_observation=ref(`${rel}/visual-observations.json`);if(review.visual==='FAIL'){r.verdict='PRODUCT_DEFECT';r.defect=review.defect;}}
  return r;
 });
 assert.equal(rows.length,120);assert.equal(new Set(rows.map(x=>x.id)).size,120);
 const responsive=rows.filter(r=>r.id.startsWith('ANDROID-')),tb=rows.filter(r=>r.id.startsWith('TB-'));
 assert.equal(responsive.length,113);assert.equal(responsive.filter(r=>r.runtime==='PASS').length,113);assert.equal(tb.length,7);
 save('acceptance-manifest.json',{at:new Date().toISOString(),source_fingerprint:read(`${rel}/baseline.json`).source_fingerprint,rows,counts:{responsive_required:113,runtime_pass:113,new_runtime_this_run:1,reused_verified_runtime:112,visual_pass:3,visual_fail:1,visual_pending:109,talkback_required:7,talkback_pass:0,captures_reused:224,captures_new:2},day123:'NOT_STARTED',review_mode:'SELF_CHECK',not_a_closed_parent_campaign:true});
 save('defect-ledger.json',{day:122,production_modified:false,rows:[{id:'D122-VIS-001',family:'P1-03 Register',classification:'PRODUCT_DEFECT',priority:'P2_PROVISIONAL',oracle:'Day122 native insets/edge-to-edge: interactive control must not overlap system status-bar region',expected:'Back touch target top >= top system inset at initial scroll',actual:'target top16dp; MediaQuery top32dp; upper16dp overlaps OS area',evidence:[...reviewed.find(r=>r.defect)?.evidence??[],ref(`${rel}/register-insets.stdout.log`),ref(`${rel}/register-insets.result.json`),ref('mobile/test_driver/day122_register_insets_probe_test.dart'),ref('mobile/lib/features/auth/presentation/register_screen.dart')],source_lines:[283,284,319,321],probe:'1 focused Flutter widget test intentionally FAIL exit1; local simulated inset, corroborating actual native screenshot. No fix/green claim.',routing:'Day124 FIX/RETEST per frozen Day122 contract; not started',fix_suggestion:'Inset the interactive Back overlay independently of edge-to-edge decorative hero; retain minimum48dp target and recheck native insets/scroll/IME.'}]});
 assert.equal(read(`${rel}/cleanup.json`).decision,'PASS');assert.equal(read(`${rel}/provenance-validation.json`).decision,'PASS');
 save('acceptance-validation.json',{decision:'BLOCKED',structural_validation:'PASS',responsive_runtime:'113/113',visual:'3 PASS / 1 FAIL / 109 pending',talkback:'0/7',blockers:['Remaining per-row visual review','D122-VIS-001 Back/status-bar overlap recorded for Day124','Seven actual TalkBack service/focus/action/video journeys','Native Permission Controller grant/deny/recovery'],scope_limit:'No promotion of runtime, identity guards, mocks or local probe to full native acceptance',day123:'NOT_STARTED'});
 const textFiles=['drive.stdout.log','drive.stderr.log','logcat.txt','response.json'];
 const hits=[];for(const file of textFiles){const text=fs.readFileSync(path.join(out,file),'utf8');for(const pattern of [/\beyJ[A-Za-z0-9_-]{16,}\.[A-Za-z0-9_-]{16,}\.[A-Za-z0-9_-]{16,}\b/g,/\b(?:sb_secret_|sk_live_)[A-Za-z0-9_-]{10,}\b/g])if(pattern.test(text))hits.push(file);}
 save('privacy-check.json',{local_only:true,uploaded:false,reviewed_text_files:textFiles,credential_pattern_hits:hits,media_scope:'Two new Onboarding captures manually viewed; synthetic imagery/empty form only. Historical224 media not fully privacy-reviewed; no raw upload authorized by this record.',not_full_pii_certification:true});assert.equal(hits.length,0);
 console.log('120-row successor reconciled: 113 runtime; visual3 pass/1 fail; TalkBack0; acceptance BLOCKED');
}
if(process.argv[2]==='seal'){
 const walk=p=>fs.readdirSync(p,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(p,e.name)):[path.join(p,e.name)]);
 const targets=[...walk(out),...walk(path.join(ROOT,'scripts/qa/day122-r3')),...['mobile/integration_test/day122_onboarding_host_r3_test.dart','mobile/test_driver/day122_register_insets_probe_test.dart','docs/qa/day122/DAY122_ONBOARDING_R3_REPORT_20261020.md','docs/management/gates/D122-ONBOARDING-20261020-R3.json'].map(p=>path.join(ROOT,p))];
 const pins=[];
 for(const p of targets){const before=fs.statSync(p),hash=crypto.createHash('sha256');for await(const b of fs.createReadStream(p))hash.update(b);const after=fs.statSync(p);assert.equal(before.size,after.size);assert.equal(before.mtimeMs,after.mtimeMs);pins.push({path:path.relative(ROOT,p).replaceAll('\\','/'),bytes:after.size,sha256:hash.digest('hex')});}
 save('publication-seal.json',{at:new Date().toISOString(),scope:'Stable bytes after owned emulator/logcat/Flutter writers stopped; integrity is not acceptance',files:pins});
 for(const pin of pins){assert.equal(ref(pin.path).sha256,pin.sha256);assert.equal(ref(pin.path).bytes,pin.bytes);}
 save('publication-validation.json',{integrity:'PASS',acceptance:'BLOCKED',pins:pins.length,cleanup:read(`${rel}/cleanup.json`).decision,source:read(`${rel}/provenance-validation.json`).decision,day123:'NOT_STARTED'});console.log(JSON.stringify({integrity:'PASS',pins:pins.length,acceptance:'BLOCKED'}));
}
