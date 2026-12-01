import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { validateProgress } from './publish-day137-progress-r24c.mjs';

const root = path.resolve(import.meta.dirname, '../../..');
const folder = 'output-evidence/security/day137/d137-progress-20261006-r24c/';
const read = file => JSON.parse(fs.readFileSync(path.join(root, file), 'utf8'));
const ref = file => {
  const bytes = fs.readFileSync(path.join(root, file));
  return { path: file, bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') };
};
const verify = r => assert.deepEqual(ref(r.path), r, 'HANDOFF_ARTIFACT_DRIFT');
const files = new Map();
const add = file => files.set(file, ref(file));
const walk = directory => {
  for (const item of fs.readdirSync(path.join(root, directory), { withFileTypes: true })) {
    const file = directory + '/' + item.name;
    if (item.isDirectory()) walk(file); else add(file);
  }
};
const gatePath = 'docs/management/gates/D137-SECURITY-PROGRESS-20261006-R24C.json';
const gate = read(gatePath); validateProgress(gate);
verify(gate.previous_progress_gate); verify(gate.dependency_gate); verify(gate.report);
const source = read('output-evidence/security/day137/d137-completion-20261005-r13/source-manifest.json');
source.files.forEach(verify);
const control = 'output-evidence/security/day137/d137-final-provider-controls-20261006-r24-authorized/';
const closure = read(control + 'partial-freeze-validation.json'); verify(closure.manifest);
read(closure.manifest.path).files.forEach(verify);
const budget = read(control + 'request-budget.json');
assert(Date.now() < budget.deadlineMs, 'FINAL_HANDOFF_FREEZE_DEADLINE');
assert.equal(budget.newRequestsAllowed, false);
const local = read('output-evidence/security/day137/d137-local-corrections-20261006-r24c-final/validation.json');
local.prepared.forEach(verify); local.commands.forEach(c => { verify(c.stdout); verify(c.stderr); });
for (const directory of [
  'output-evidence/security/day137/d137-final-provider-timestamp-20261006-r24c',
  'output-evidence/security/day137/d137-local-corrections-20261006-r24c',
  'output-evidence/security/day137/d137-local-corrections-20261006-r24c-final',
  'output-evidence/security/day137/d137-partial-closure-review-20261006-r24c',
  'output-evidence/security/day137/d137-quality-measurement-20261006-r24c',
]) walk(directory);
for (const file of [gatePath, gate.report.path, folder + 'publication-validation.json',
  'docs/management/pawmate_security_day_by_day_roadmap_v1_0_2026-09-21.md',
  'docs/management/pawmate_execution_ledger_v1_1_2026-07-13.md',
  'Knowledge log/knowledge_16-53_06-10-2026.md',
  'scripts/qa/day137/publish-day137-progress-r24c.mjs',
  'scripts/qa/day137/freeze-day137-progress-r24c.mjs',
  'scripts/qa/day137/run-day137-partial-closure-correction-r24c.mjs',
]) add(file);
local.prepared.forEach(r => files.set(r.path, r));
for (const file of ['docs/management/pawmate_security_day_by_day_roadmap_v1_0_2026-09-21.md', gate.report.path]) {
  const text = fs.readFileSync(path.join(root, file), 'utf8');
  assert(text.includes('305/325') && text.includes('R24C') && text.includes('BLOCKED'));
}
const reportText = fs.readFileSync(path.join(root, gate.report.path), 'utf8');
const localLinks = [...reportText.matchAll(/\]\(<([A-Z]:\/[^>]+)>\)/g)].map(m => m[1]);
assert(localLinks.every(file => fs.existsSync(file)));
const ordered = [...files.values()].sort((a, b) => a.path.localeCompare(b.path));
ordered.forEach(verify);
const manifestPath = folder + 'handoff-manifest.json';
fs.writeFileSync(path.join(root, manifestPath), JSON.stringify({ schemaVersion: 1, files: ordered,
  fileCount: ordered.length, generatedAt: new Date().toISOString(), sourceFingerprint: source.sourceFingerprint,
  originalRuntimeManifest: closure.manifest, fullDay137Acceptance: false }, null, 2) + '\n', { flag: 'wx' });
ordered.forEach(verify);
assert(Date.now() < budget.deadlineMs);
fs.writeFileSync(path.join(root, folder + 'handoff-validation.json'), JSON.stringify({
  verdict: 'PASS_FROZEN_BLOCKED_HANDOFF_ONLY', generatedAt: new Date().toISOString(), manifest: ref(manifestPath),
  referencesCheckedTwice: ordered.length, sourceFilesUnchanged: source.files.length,
  canonicalAccepted: 305, fullDay137Acceptance: false, nextDayStarted: false,
  acceptanceVerdict: 'FAIL_INCOMPLETE_NATIVE_PROVIDER_PACKET', cleanupVerdict: 'PASS_EXACT_OWNED_CLEANUP_ONLY',
  productionComplexityVerdict: 'FAIL', originalDeadlineMs: budget.deadlineMs,
}, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify({ refs: ordered.length, canonical: 305, decision: 'BLOCKED', sourceUnchanged: source.files.length,
  fullDay137Acceptance: false, allDeliveryPathsExist: true }));
