import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {ROOT, read, ref} from '../day113/reconcile.mjs';

const root = 'output-evidence/ui-v033-v034-runtime/day-122';
const prior = `${root}/reconciliation-20261102`;
const r27 = `${root}/publication-20261110-r27-terminal`;
const output = `${root}/reconciliation-20261110-visual`;
const dest = path.join(ROOT, output);
const check = pin => assert.deepEqual(ref(pin.path), pin, `Changed input: ${pin.path}`);

// Manual visual dispositions after reviewing each retained original PNG pair.
// A normal scroll cut is not proof of clipping, nor evidence of reachability.
const stress = {
  Onboarding: ['CAPTURE_REQUIRED', 'Middle of form', 'Top shows hero/heading start; end shows native IME with both CTAs fully readable. Heading/body and the complete form are not covered by the two captures. Separate boot diagnostic coverage still unproven.'],
  PetEdit: ['FAIL', 'Correct dog fixture plus full form and keyboard stages', 'Image shows a cat while the Day91/Day120 QA input defines dog / Golden Retriever and supplies p1_05_mochi.png. CTA and name field clear the keyboard, but other fields are missing from evidence. R27 standard recapture did not exercise this stress case. TEST_DEFECT fixture, not a production avatar bug.'],
  VetMap: ['CAPTURE_REQUIRED', 'Inner permission panel scrolled to both CTAs; map-unavailable state', 'Bật ngay is partially visible and list fallback is absent at the retained checkpoint. Source has a separate bounded SingleChildScrollView inside vet-map-bottom-panel; historical harness scrolls the first vertical Scrollable, not the keyed panel. Permanent obstruction is not established. Deny is a fixture, not the system permission dialog.'],
  Notifications: ['FAIL', 'Full title and quiet-hours/empty content with chip reachability', 'Primary title reads Thông … at 320×568/font 2.0. Notification header explicitly sets maxLines: 1 and ellipsis. End actions wrap and remain visible; middle content and horizontal chips not fully captured. Product visual finding; native interaction/severity not inferred.'],
  RescueExpanded: ['CAPTURE_REQUIRED', 'Expanded header/map, collapse control and list with overlapping scroll stages', 'Top is prior to expand. End shows middle list cards under fixed bottom nav; it does not expose map and collapse control in expanded state. Harness locates Thu gọn but does not retain a visible checkpoint for it.'],
  RescueSelected: ['CAPTURE_REQUIRED', 'Selected card body, close and Xem chi tiết; scroll to end with fixed nav', 'Top is prior to selecting a marker. End shows selected marker and card heading but not close/detail actions or the whole card. Widget key proves card exists, not that controls remain reachable at this size.'],
  ShelterChat: ['FAIL', 'All quick replies, chat body and composer with keyboard open/closed', 'At font 2.0 the first quick reply cuts off glyph descenders in the chip (not merely the second chip extending horizontally). Production chip container is 36dp high; keyboard capture shows composer above real IME but does not clear the pre-IME clipping. Product visual finding; TalkBack and native Back not established.'],
  MyRequests: ['CAPTURE_REQUIRED', 'First-row status/actions, representative middle rows, empty/error checkpoints', 'Long title wraps at word boundaries. Last row status and both CTAs fit above system home inset. First and last captures do not show intervening row states or the empty/error fallbacks.'],
};

assert(!fs.existsSync(dest), 'Do not overwrite a visual reconciliation');
const priorManifest = ref(`${prior}/manifest.json`);
assert.equal(priorManifest.sha256, 'f2aaeaada106ec359b25cd12227e5dbae18b33ae08a8836ebf00eaf1acbb48e5');
const r27Manifest = ref(`${r27}/manifest.json`);
assert.equal(r27Manifest.sha256, 'd58c71fca352b32c604c8bdc9233da4cf2d5eacc56aa64e230f66d8075102e67');
read(priorManifest.path).artifacts.forEach(check);
const r27Pins = read(r27Manifest.path).artifacts;
for (const name of ['acceptance-validation.json', 'cleanup-provenance-validation.json']) {
  const pin = r27Pins.find(p => p.path === `${r27}/${name}`);
  assert(pin, `Missing sealed R27 receipt: ${name}`);
  check(pin);
}
const old = read(`${prior}/gap-map.json`);
const newer = read(`${r27}/acceptance-validation.json`);
assert.equal(newer.decision, 'PASS_SEVEN_FIXTURE_VISUAL_ONLY');
assert.equal(newer.full_day122, false);
assert.equal(newer.talkback_delta + newer.system_delta, 0);
const replacements = new Map(newer.rows.map(row => [row.id, row]));
assert.equal(newer.rows.length, 7);
assert.equal(replacements.size, 7);
const stressIds = new Set(Object.keys(stress).map(name => `ANDROID-STRESS-${name}`));
const rows = old.rows.map(row => {
  assert.equal(row.acceptance, 'NOT_ESTABLISHED');
  if (replacements.has(row.id)) {
    const replacement = replacements.get(row.id);
    assert.equal(row.static_visual, 'FAIL');
    assert.equal(replacement.visual, 'PASS');
    replacement.screenshots.forEach(check);
    replacements.delete(row.id);
    return {...row, previous_visual: row.static_visual, previous_evidence: row.evidence,
      static_visual: 'PASS', visual_source: `${r27}/acceptance-validation.json`,
      observation: replacement.observation, evidence: replacement.screenshots, missing_capture: []};
  }
  if (!stressIds.has(row.id)) return row;
  assert.equal(row.static_visual, 'REVIEW_REQUIRED');
  const [verdict, missing, observation] = stress[row.id.slice('ANDROID-STRESS-'.length)];
  row.evidence.forEach(check);
  assert.equal(row.evidence.filter(pin => pin.path.endsWith('.png')).length, 2);
  stressIds.delete(row.id);
  return {...row, previous_visual: row.static_visual, static_visual: verdict,
    visual_source: 'Original retained PNGs; PM self-check, not independent',
    observation, missing_capture: [missing]};
});
assert.equal(replacements.size + stressIds.size, 0);
assert.equal(rows.length, 125);
assert.equal(new Set(rows.map(row => row.id)).size, 125);
const responsive = rows.filter(row => row.kind === 'responsive');
assert.equal(responsive.length, 113);
const counts = Object.fromEntries(['PASS', 'FAIL', 'CAPTURE_REQUIRED', 'REVIEW_REQUIRED']
  .map(verdict => [verdict, responsive.filter(row => row.static_visual === verdict).length]));
assert.deepEqual(counts, {PASS: 78, FAIL: 7, CAPTURE_REQUIRED: 28, REVIEW_REQUIRED: 0});
const gate = ref('docs/management/gates/D122-EXIT-20261020.json');
assert.equal(gate.sha256, '580b1e3b4a26f91f699f9e1f960883ea751ae44c9a318d12bc0329116571a776');
const at = new Date().toISOString();
const status = {at, day122: 'BLOCKED', day123: 'NOT_STARTED', full_day122: false,
  static_visual_only: counts, talkback_accepted: 0, system_accepted: 0,
  originals_reviewed: 16, first_failures_preserved: true, original_gate: gate};
fs.mkdirSync(dest);
const write = (name, value) => fs.writeFileSync(path.join(dest, `${name}.json`), `${JSON.stringify(value, null, 2)}\n`, {flag: 'wx'});
write('gap-map', {...status, rows});
write('next-queue', {failed: responsive.filter(r => r.static_visual === 'FAIL'),
  capture_required: responsive.filter(r => r.static_visual === 'CAPTURE_REQUIRED'),
  other_required: rows.filter(r => r.kind !== 'responsive').map(r => r.id)});
const artifacts = ['gap-map', 'next-queue'].map(name => ref(`${output}/${name}.json`));
const sources = [priorManifest, r27Manifest, ref('scripts/qa/day122-closure/reconcile-visual-20261110.mjs')];
write('manifest', {at, artifacts, sources});
[...artifacts, ...sources, gate].forEach(check);
write('validation', {...status, decision: 'PASS_VISUAL_RECONCILIATION_ONLY',
  manifest: ref(`${output}/manifest.json`)});
console.log(JSON.stringify(status));
