import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT, read, ref } from '../day113/reconcile.mjs';

const clean = 'PASS_CAPTURED_CASE_INTERVAL_SCAN_ONLY';
const empty = 'RECOVERED_EMPTY_QA_STORE_ONLY';
const frame = 'LATE_FRAME_METRICS_TIMEOUT_NO_FUNCTIONAL_STALL_IN_LINKED_TRANSITIONS';

function uniqueById(rows, label) {
  const map = new Map();
  for (const row of rows) {
    assert(!map.has(row.id), `Duplicate ${label} ID: ${row.id}`);
    map.set(row.id, row);
  }
  return map;
}

function requireInterval(id, { pid, owner, start, end, startLine, endLine }) {
  assert([pid, owner, startLine, endLine].every(x => Number.isSafeInteger(x) && x > 0) &&
    owner < startLine && startLine < endLine && Date.parse(start) < Date.parse(end),
  `Invalid device interval: ${id}`);
  return { pid, owner_line: owner, device_start: start, device_end: end,
    start_line: startLine, end_line: endLine };
}

export function makeHistoricalCoverage({ contract, inspection, triage, separate }) {
  const required = contract.required_responsive_ids;
  const requiredTalkBack = contract.required_talkback_ids;
  assert(required.length === 113 && new Set(required).size === required.length);
  assert(requiredTalkBack.length === 7 && new Set(requiredTalkBack).size === requiredTalkBack.length);
  const baselineById = uniqueById(inspection.results, 'baseline');
  const triageById = uniqueById(triage.results, 'triage');
  assert.deepEqual([...baselineById.keys()].sort(), [...required].sort(), 'Baseline ID set differs');
  const log = inspection.source_log;
  const usedTriage = new Set();
  let usedSeparate = false;
  const responsive = required.map(id => {
    const original = baselineById.get(id);
    if (original.decision === 'NOT_INSPECTED_SEPARATE_BOOT_REQUIRES_CLOCK_PROOF') {
      assert.equal(id, separate.case_id);
      assert.equal(separate.clock.independent_of_capture_packets, true, 'Independent clock missing');
      assert.equal(separate.interval.verdict, clean);
      usedSeparate = true;
      return { id, status: 'historical_separate_boot_interval', log: separate.inputs[0],
        ...requireInterval(id, { pid: Number(separate.owner.pid), owner: separate.owner.line,
          start: separate.interval.started_at, end: separate.interval.ended_at,
          startLine: separate.interval.start_line, endLine: separate.interval.end_line }) };
    }
    const interval = requireInterval(id, { pid: original.pid, owner: original.owner_line,
      start: original.device_start, end: original.device_end, startLine: original.start_line, endLine: original.end_line });
    if (original.decision === clean) {
      assert.deepEqual(original.failures, []);
      return { id, status: 'historical_clean_interval', log, ...interval };
    }
    assert.equal(original.decision, 'UNRESOLVED_DIAGNOSTICS');
    const disposition = triageById.get(id);
    assert(disposition, `Triage missing: ${id}`);
    assert.equal(disposition.pid, original.pid, `PID mismatch: ${id}`);
    assert([empty, frame].includes(disposition.disposition), `Unrecognized historical disposition: ${id}`);
    const warningLines = disposition.disposition === empty
      ? disposition.warning_lines : disposition.actions.map(action => action.timeout_line).filter(line => line !== null);
    assert(warningLines.length > 0);
    assert.deepEqual(warningLines, original.failures.map(failure => failure.line), `Exact warning lines: ${id}`);
    usedTriage.add(id);
    return { id, status: disposition.disposition === empty
      ? 'historical_empty_fixture_recovery_only' : 'historical_frame_warning_retained',
    log, ...interval, warning_lines: warningLines, limitation: disposition.limit };
  });
  assert(usedSeparate && usedTriage.size === triageById.size, 'Unmapped supplementary receipt');
  const counts = Object.fromEntries([...new Set(responsive.map(row => row.status))]
    .map(status => [status, responsive.filter(row => row.status === status).length]));
  return { counts, responsive, talkback: requiredTalkBack.map(id => ({
    id, status: 'REQUIRED_INTERVAL_NOT_PROVEN',
  })), final_diagnostics_complete: false };
}

const base = 'output-evidence/ui-v033-v034-runtime/day-122';
const sealed = {
  'closure-20261020-r4/contract.json': 'ed7940729154b628354eb3446c59e9f74a3b6626a92275d89a7cafaaf97cad22',
  'diagnostics-inspection-20261102/manifest.json': '59cdc2e5732ab7ba8acc6452d5a3ea06f7b25bcded634eddb2bac8c08cdf8c23',
  'historical-diagnostics-r67-20261118.json': 'bdd08098ccb8e3806d0d47b8b1ae6923110ff4c56187d623831bf2a1f9b1d5e3',
  'onboarding-diagnostics-clock-r69-20261118.json': '830f065f22ba9eed6ce00acf26711134fa6622b9c7a672ec26fb2c42c01b93f6',
};
const verify = entry => assert.deepEqual(ref(entry.path), entry, `Source receipt drift: ${entry.path}`);

function readVerifiedCoverage() {
  const sources = Object.keys(sealed).map(name => {
    const pin = ref(`${base}/${name}`);
    assert.equal(pin.sha256, sealed[name]);
    return pin;
  });
  const [contract, manifest, triage, separate] = sources.map(source => read(source.path));
  const inspectionRef = manifest.artifacts.find(source => source.path === `${base}/diagnostics-inspection-20261102/inspection.json`);
  assert(inspectionRef);
  const gate = ref('docs/management/gates/D122-EXIT-20261020.json');
  assert.equal(gate.sha256, '580b1e3b4a26f91f699f9e1f960883ea751ae44c9a318d12bc0329116571a776');
  assert.deepEqual(triage.original, inspectionRef);
  assert.deepEqual(triage.gate, gate);
  assert.deepEqual(separate.gate, gate);
  assert.deepEqual(separate.prior, sources[2]);
  const allPins = [...sources, gate, ...manifest.artifacts, ...manifest.inputs,
    ...manifest.sources, triage.visual, ...triage.inputs, separate.seal, ...separate.inputs];
  allPins.forEach(verify);
  const inspection = read(inspectionRef.path);
  const coverage = makeHistoricalCoverage({ contract, inspection, triage, separate });
  return { scope: 'HISTORICAL_CASE_INTERVAL_LINKAGE_ONLY', ...coverage, source_receipts: sources,
    verified_distinct_files: new Set(allPins.map(pin => pin.path)).size,
    gate, production_writes: 0, day122: 'BLOCKED', day123: 'NOT_STARTED',
    limits: ['No new Android execution', 'Not a claim of no fatal across final artifacts',
      'Changed case and fresh TalkBack intervals must be proven on corresponding final artifacts'] };
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  const mode = process.argv[2];
  assert(['--verify', '--publish'].includes(mode));
  const coverage = readVerifiedCoverage();
  const output = `${base}/diagnostic-coverage-r83-20261118.json`;
  if (mode === '--publish') {
    fs.writeFileSync(path.join(ROOT, output), JSON.stringify(coverage, null, 2) + '\n', { flag: 'wx' });
    assert.deepEqual(read(output), coverage);
  }
  console.log(JSON.stringify({ counts: coverage.counts, responsive: coverage.responsive.length,
    talkback_unproven: coverage.talkback.length, sources_verified: coverage.verified_distinct_files,
    final_diagnostics_complete: false, artifact: mode === '--publish' ? ref(output) : null }));
}
