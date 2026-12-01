import assert from 'node:assert/strict';
import test from 'node:test';
import { read } from '../day113/reconcile.mjs';
import { makeHistoricalCoverage } from './diagnostic-coverage-r83.mjs';

const base = 'output-evidence/ui-v033-v034-runtime/day-122';
function sources() {
  return {
    contract: read(`${base}/closure-20261020-r4/contract.json`),
    inspection: read(`${base}/diagnostics-inspection-20261102/inspection.json`),
    triage: read(`${base}/historical-diagnostics-r67-20261118.json`),
    separate: read(`${base}/onboarding-diagnostics-clock-r69-20261118.json`),
  };
}

test('joins all 113 exact historical IDs and leaves 7 TalkBack intervals open', () => {
  const coverage = makeHistoricalCoverage(sources());
  assert.deepEqual(coverage.counts, {
    historical_clean_interval: 104,
    historical_empty_fixture_recovery_only: 5,
    historical_frame_warning_retained: 3,
    historical_separate_boot_interval: 1,
  });
  assert.equal(coverage.responsive.length, 113);
  assert.equal(new Set(coverage.responsive.map(row => row.id)).size, 113);
  assert.equal(coverage.talkback.length, 7);
  assert(coverage.talkback.every(row => row.status === 'REQUIRED_INTERVAL_NOT_PROVEN'));
  assert.equal(coverage.final_diagnostics_complete, false);
});

test('rejects missing and duplicate baseline evidence even when total row count remains 113', () => {
  const input = sources();
  input.inspection.results[0] = input.inspection.results[1];
  assert.throws(() => makeHistoricalCoverage(input), /Duplicate baseline ID/u);
});

test('rejects an unclassified warning or one matched to a different process or raw line', () => {
  const missing = sources();
  missing.triage.results.pop();
  assert.throws(() => makeHistoricalCoverage(missing), /Triage missing/u);
  const mismatched = sources();
  mismatched.triage.results[0].pid++;
  assert.throws(() => makeHistoricalCoverage(mismatched), /PID mismatch/u);
  const lineMismatch = sources();
  lineMismatch.triage.results[0].warning_lines[0]++;
  assert.throws(() => makeHistoricalCoverage(lineMismatch), /Exact warning lines/u);
});

test('does not replace separate boot clock evidence with a coincident label', () => {
  const input = sources();
  input.separate.clock.independent_of_capture_packets = false;
  assert.throws(() => makeHistoricalCoverage(input), /Independent clock/u);
});
