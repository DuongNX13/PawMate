import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {ROOT, read, ref} from '../day113/reconcile.mjs';

export const REQUIRED = [
  ...Array.from({length:10}, (_, i) => `ST-${15+i}`),
  ...Array.from({length:4}, (_, i) => `UX-${25+i}`),
  ...Array.from({length:8}, (_, i) => `FO-P2-0${1+i}`),
];
export function verifyArtifact(record) {
  assert(record && typeof record.path === 'string');
  const actual = ref(record.path);
  assert.equal(actual.bytes, record.bytes, record.path);
  assert.equal(actual.sha256, record.sha256, record.path);
}
export function validateAcceptance(manifest, verify = verifyArtifact) {
  assert.equal(manifest.day, 115);
  assert.match(manifest.source_fingerprint, /^[a-f0-9]{64}$/);
  assert.equal(manifest.rows.length, 22);
  assert.deepEqual(manifest.rows.map(r => r.id).sort(), [...REQUIRED].sort());
  for (const row of manifest.rows) {
    assert.equal(row.status, 'PASS', row.id);
    for (const key of ['owner', 'route', 'trigger', 'expected', 'test_name']) {
      assert.equal(typeof row[key], 'string', `${row.id}.${key}`);
      assert(row[key].trim(), `${row.id}.${key}`);
    }
    assert(row.cta.length && row.cta.every(a => typeof a.label === 'string' && typeof a.effect === 'string'));
    assert.equal(row.source_fingerprint, manifest.source_fingerprint);
    assert(row.evidence.length >= 3);
    for (const artifact of row.evidence) verify(artifact);
    assert.equal(row.capture_strategy, 'app-root-overlay-composite');
    assert.equal(row.review_mode, 'SELF_CHECK');
    assert(row.visual_review, `Visual review missing ${row.id}`);
  }
  return {decision:'PASS', required:22, passed:22};
}
export function validateProvenance(baseline, current, allowed) {
  const old = new Map(baseline.files.map(r => [r.path, r]));
  const now = new Map(current.map(r => [r.path, r]));
  const deltas = [];
  for (const p of new Set([...old.keys(), ...now.keys()])) {
    if (old.get(p)?.sha256 === now.get(p)?.sha256) continue;
    assert(allowed.includes(p), `Non-allowlisted change: ${p}`);
    assert(now.has(p), `Deletion not allowed: ${p}`);
    deltas.push({path:p, before:old.get(p) ?? null, after:now.get(p)});
    if (old.has(p)) {
      const backup = ref(`output-evidence/ui-v033-v034-runtime/day-115/run-20261013-r1/before/${p}`);
      assert.equal(backup.sha256, old.get(p).sha256, `Dirty preimage drift ${p}`);
    }
  }
  return {decision:'PASS', deltas, protected_inputs_unchanged:true};
}
export function verifyCapture(directory, id, wrapper) {
  const base = `${directory}/${id}`;
  const meta = read(`${base}.json`);
  assert.equal(meta.id, id);
  assert.equal(meta.capture_strategy, 'app-root-overlay-composite');
  const png = fs.readFileSync(path.join(ROOT, `${base}.png`));
  assert.equal(png.subarray(0,8).toString('hex'), '89504e470d0a1a0a');
  assert.equal(png.readUInt32BE(16), meta.width);
  assert.equal(png.readUInt32BE(20), meta.height);
  assert.equal(png.length, meta.bytes);
  const result = read(wrapper);
  assert.equal(result.exit_code, 0, wrapper);
  const log = fs.readFileSync(result.stdout, 'utf8');
  assert(log.includes(meta.test), `Test not present ${id}`);
  assert(log.includes('All tests passed!'), wrapper);
  return {meta, evidence:[ref(`${base}.png`), ref(`${base}.json`), ref(wrapper), ref(result.stdout), ref(result.stderr)]};
}
