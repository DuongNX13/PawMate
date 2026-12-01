import {test} from 'node:test';
import assert from 'node:assert/strict';
import {reconcileGaps} from './acceptance-gap-map.mjs';
function fixture() {
  const contract = {required_responsive_ids: Array.from({length:113}, (_,i) => `R${i}`), required_talkback_ids: Array.from({length:7}, (_,i) => `TB${i}`), supplemental_permission_ids: Array.from({length:5}, (_,i) => `S${i}`)};
  const baseline = {rows: [...contract.required_responsive_ids, ...contract.required_talkback_ids].map(id => ({id, runtime:'PASS', verdict:'PASS', diagnostics:{status:'INTERVAL_COVERAGE_UNPROVEN'}}))};
  const visual = {rows: contract.required_responsive_ids.slice(0,88).map(id => ({id, visual:'PASS', evidence:[]}))};
  return [contract,baseline,visual];
}
test('positive full identity map retains visual and unproven diagnostics separately', () => {
  const [c,b,v] = fixture(); b.rows[90].visual = 'PASS';
  const map = reconcileGaps(c,b,v);
  assert.equal(map.rows.length,125);assert.equal(map.counts.static_visual.PASS,89);
  assert.equal(map.counts.responsive_diagnostics_unproven,113);
  assert.equal(map.counts.new_acceptance,0);assert.equal(map.day122,'BLOCKED');
});
test('runtime/verdict PASS never substitutes static visual or genuine TalkBack proof', () => {
  const map = reconcileGaps(...fixture());
  assert.equal(map.rows[90].static_visual,'REVIEW_REQUIRED');
  assert.equal(map.rows[113].acceptance,'NOT_ESTABLISHED');
  assert.equal(map.rows[120].inherited_runtime,'NOT_RUN');
});
test('new render-only status cannot become TalkBack acceptance', () => {
  const [c,b,v] = fixture(); b.rows[113].verdict='PASS_NATIVE_RENDER_TRANSPORT_ONLY';
  assert.equal(reconcileGaps(c,b,v).counts.talkback_accepted,0);
});
test('preserve FAIL and missing capture, do not average them into PASS', () => {
  const [c,b,v] = fixture();v.rows[0].visual='FAIL';v.rows[1].visual='CAPTURE_REQUIRED';v.rows[1].missing_capture=['middle'];
  const map=reconcileGaps(c,b,v);assert.equal(map.counts.static_visual.FAIL,1);
  assert.deepEqual(map.rows[1].missing_capture,['middle']);
});
for (const [name,mutate] of [
  ['duplicate contract', ([c]) => c.required_responsive_ids[1]=c.required_responsive_ids[0]],
  ['missing baseline', ([,b]) => b.rows.pop()],
  ['unknown review', ([,,v]) => v.rows[0].id='UNKNOWN'],
  ['duplicate review', ([,,v]) => v.rows[1].id=v.rows[0].id],
]) test(`reject ${name}`, () => {const f=fixture();mutate(f);assert.throws(()=>reconcileGaps(...f));});
