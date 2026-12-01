import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {ROOT, read, ref, inventory} from '../day113/reconcile.mjs';
import {fingerprint} from '../day116/evidence.mjs';

const rel='output-evidence/ui-v033-v034-runtime/day-122/onboarding-20261020-r3';
const save=(name,value)=>fs.writeFileSync(path.join(ROOT,rel,name),JSON.stringify(value,null,2)+'\n',{flag:'wx'});
const manifest=read(`${rel}/acceptance-manifest.json`);
assert.equal(fingerprint(inventory()),manifest.source_fingerprint,'Source must remain unchanged');
const notes={
 'P1-07':'Header, greeting, centered pet portraits and status labels, reminder, emergency banner and two bottom cards are readable across the original top/end images. Fixed five-tab navigation and original shield remain above OS home indicator. At360 the Add-pet circle is partially offscreen: source _HomePetCarousel is explicitly horizontal SingleChildScrollView, not a broken vertical layout. This does not prove the horizontal swipe action.',
 'P1-12':'Reminder wraps naturally; timeline title/status and all three event cards fit by the end checkpoint. Narrow title/status rearrangement and wider FAB label are adaptive, not clipped CTA. Bottom navigation remains fixed. Horizontal filter-chip scrolling is not interaction-tested by these images.',
 'P1-16':'Profile image, name/email/verified label, centered pet circles and status pills fit. All five settings rows including destructive logout are readable in end capture above fixed navigation; no visible important text or button clipping in this fixture.',
 'P2-01':'Default collapsed Rescue: header/security banner, map stage, two nearest-case rows and full Xem thêm button are visible across top/end originals. Bottom navigation stays at physical bottom with original shield. Map is a raster test fixture, not live GPS/network. Does not prove expanded/selected interactions.',
 'P1-08':'Clinic photograph, title, Google4.8, hours/address, info affordance and both call/direction CTAs fit in the original390 captures. Native bottom navigation remains fixed with original Rescue shield. Fixture map does not prove live tiles, GPS or business CTA actions.'
};
const reviews=[];
for(const [screen,widths] of Object.entries({'P1-07':[360,390,430],'P1-12':[360,390,430],'P1-16':[360,390,430],'P2-01':[360,390,430],'P1-08':[390]})){
 for(const width of widths){
  const height={360:800,390:844,430:932}[width];
  reviews.push({id:`ANDROID-${screen}-${width}x${height}`,visual:'PASS',notes:notes[screen],scope:'Visual layout of retained fixture top/end checkpoints only; not feature, horizontal-swipe or accessibility acceptance'});
 }
}
const stress={
 PetEdit:'Top avatar/camera badge aligned; end has real IME and full CTA above keyboard with natural two-line label. Middle fields not covered: capture middle form before accepting full composition.',
 VetMap:'Location banner wraps naturally and bottom nav is fixed. End image clips lower permission-panel CTA. Source panel has its own SingleChildScrollView; old harness scrolls first vertical scrollable rather than that panel. Need targeted panel-end capture/hit-test; current image does not establish a product defect.',
 Notifications:'Top title is ellipsized and quiet-hours card spans viewports; end empty-state text and both recovery CTAs fit above fixed nav. Need middle-card coverage and accessible full heading before complete acceptance; no confirmed defect from ellipsis alone.',
 RescueExpanded:'Header/security wrapping and fixed original-shield navigation observed. End list shows later cases, but collapse CTA and complete middle list are not captured. Need exact collapse target and final-card visibility rather than assuming first-scrollable endpoint covers it.',
 RescueSelected:'Selected long name wraps, map and fixed nav remain. Retained end does not show complete selected card, close and detail CTA together. Need selected-card bounds and scroll-to-detail checkpoint; absence in capture is not itself a product defect.',
 ShelterChat:'Real IME visible at end and composer sits above keyboard. Top has shelter/status and horizontal quick replies. Need middle message/status content, horizontal-chip end and nonempty composer action; no action or TalkBack PASS from these images.',
 MyRequests:'First and last dynamic long-name request cards wrap naturally; last accepted status and both CTAs fit above home indicator. Twelve-item middle content not reviewed; capture middle before full visual acceptance.'
};
for(const [family,note] of Object.entries(stress))reviews.push({id:`ANDROID-STRESS-${family}`,visual:'REVIEW_REQUIRED',notes:note,scope:'Partial visual observation; missing coverage retained as pending, not FAIL or PASS'});
assert.equal(reviews.length,20);assert.equal(new Set(reviews.map(r=>r.id)).size,20);
for(const review of reviews){
 const row=manifest.rows.find(r=>r.id===review.id);assert(row,review.id);
 review.evidence=row.evidence.filter(r=>r.path.endsWith('.png'));assert.equal(review.evidence.length,2);
 for(const pin of review.evidence)assert.deepEqual(ref(pin.path),pin,'Pinned screenshot changed');
}
save('visual-observations-supplement.json',{at:new Date().toISOString(),review_mode:'SELF_CHECK',reviewer:'current agent',original_resolution:true,images_viewed:40,rows:reviews,limits:'Manual review of raw native PNGs, not an independent review. No full live API, GPS, TalkBack or hidden-scroll action claim.',source_notes:[ref('mobile/lib/features/pets/presentation/pet_list_screen.dart'),ref('mobile/lib/features/vets/presentation/vet_map_screen.dart')]});
const rows=manifest.rows.map(original=>{
 const row={...original};const review=reviews.find(r=>r.id===row.id);
 if(review){row.visual=review.visual;row.visual_observation=ref(`${rel}/visual-observations-supplement.json`);row.verdict=review.visual==='PASS'?'PASS':'REVIEW_REQUIRED';}
 return row;
});
const responsive=rows.filter(r=>r.id.startsWith('ANDROID-')),tb=rows.filter(r=>r.id.startsWith('TB-'));
const counts={...manifest.counts,visual_pass:responsive.filter(r=>r.visual==='PASS').length,visual_fail:responsive.filter(r=>r.visual==='FAIL').length,visual_pending:responsive.filter(r=>!['PASS','FAIL'].includes(r.visual)).length};
assert.equal(rows.length,120);assert.equal(new Set(rows.map(r=>r.id)).size,120);assert.equal(responsive.length,113);assert.equal(tb.length,7);
assert.equal(counts.visual_pass,16);assert.equal(counts.visual_fail,1);assert.equal(counts.visual_pending,96);
assert.equal(responsive.filter(r=>r.runtime==='PASS').length,113);assert.equal(tb.filter(r=>r.verdict==='PASS').length,0);
save('acceptance-manifest-visual.json',{...manifest,at:new Date().toISOString(),supersedes:ref(`${rel}/acceptance-manifest.json`),rows,counts,acceptance:'BLOCKED',meaning_of_row_pass:'Bounded responsive fixture runtime+visual; never equivalent to complete Day122 native feature/accessibility acceptance'});
save('acceptance-validation-visual.json',{decision:'BLOCKED',structural_validation:'PASS',rows:120,responsive_runtime:'113/113',visual:'16 PASS / 1 FAIL / 96 pending',talkback:'0/7',confirmed_product_defects:['D122-VIS-001'],blockers:['96 rows pending complete visual acceptance, including eight stress rows with missing middle/inner-scroll coverage','Register Back target/status-bar overlap recorded for Day124 FIX/RETEST, production not modified','Seven actual TalkBack service/focus/action/video journeys','Actual Android Permission Controller grant/deny/recovery','Required remaining per-journey diagnostics'],day123:'NOT_STARTED'});
console.log(JSON.stringify({structural:'PASS',runtime:113,visual_pass:16,visual_fail:1,visual_pending:96,talkback:0,acceptance:'BLOCKED'}));
