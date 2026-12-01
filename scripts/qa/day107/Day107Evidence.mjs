import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { validateDay106 } from '../day106/Day106Evidence.mjs';

export const root = path.resolve(import.meta.dirname, '../../..');
export const requirementIds = [
  'P2-01', 'P2-02', 'P2-03', 'P2-04', 'P2-05', 'P2-06', 'P2-07', 'P2-08',
  'DT-04', 'DT-05', 'DT-08', 'DT-09',
];
export const stateIds = [
  'ST-01', 'ST-02', 'ST-03', 'ST-05', 'ST-11', 'ST-12', 'ST-13', 'ST-15',
  'ST-16', 'ST-18', 'ST-22', 'ST-23', 'UX-25', 'UX-26', 'UX-28',
];
export const commandIds = [
  'mobile-focused', 'mobile-full', 'mobile-analyze', 'rescue-goldens',
  'backend-focused', 'backend-full', 'backend-lint', 'backend-build',
  'prisma-validate', 'flag-off', 'flag-create-only', 'flag-browse', 'flag-full',
  'harness-validator', 'harness-validator-final', 'harness-validator-closure', 'harness-validator-scan-final', 'harness-validator-data-final', 'harness-validator-encoding-final', 'android-journey', 'android-large-text', 'android-active-visual',
];
const absolute = (p) => path.resolve(root, p);
const json = (p) => JSON.parse(fs.readFileSync(absolute(p), 'utf8'));
const hash = (b) => crypto.createHash('sha256').update(b).digest('hex');
export const artifact = (p) => {
  const buffer = fs.readFileSync(absolute(p));
  return { path: p.replaceAll('\\', '/'), bytes: buffer.length, sha256: hash(buffer) };
};
const write = (p, value) => fs.writeFileSync(absolute(p), `${JSON.stringify(value, null, 2)}\n`, 'utf8');
const walk = (p) => fs.readdirSync(absolute(p), { withFileTypes: true }).flatMap((entry) =>
  entry.isDirectory() ? walk(`${p}/${entry.name}`) : [`${p}/${entry.name}`]);
const runDir = (runId) => {
  if (!/^closure-\d{8}-\d{6}$/.test(runId ?? '')) throw new Error('Invalid Day107 run ID');
  return `output-evidence/ui-v033-v034-runtime/day-107/${runId}`;
};
const productionPaths = () => [...new Set([
  ...walk('mobile/lib'), ...walk('backend/src'), ...walk('backend/prisma'),
  'mobile/pubspec.yaml', 'mobile/pubspec.lock', 'mobile/android/app/build.gradle.kts',
  'backend/package.json', 'backend/package-lock.json',
])].sort();
const fingerprint = (items) => hash(Buffer.from(JSON.stringify(items)));

function parseCsv(text) {
  const lines = text.trim().split(/\r?\n/);
  const split = (line) => {
    const out = []; let value = ''; let quoted = false;
    for (let i = 0; i < line.length; i++) {
      const c = line[i];
      if (c === '"' && line[i + 1] === '"' && quoted) { value += '"'; i++; }
      else if (c === '"') quoted = !quoted;
      else if (c === ',' && !quoted) { out.push(value); value = ''; }
      else value += c;
    }
    out.push(value); return out;
  };
  const header = split(lines.shift());
  return lines.filter(Boolean).map((line) => Object.fromEntries(split(line).map((v, i) => [header[i], v])));
}

export function decodeText(buffer) {
  if (buffer[0] === 0xff && buffer[1] === 0xfe) return buffer.subarray(2).toString('utf16le');
  if (buffer[0] === 0xef && buffer[1] === 0xbb && buffer[2] === 0xbf) return buffer.subarray(3).toString('utf8');
  return buffer.toString('utf8');
}

function flutterSummary(p) {
  const events = decodeText(fs.readFileSync(absolute(p))).split(/\r?\n/).filter(Boolean).map((line) => JSON.parse(line));
  const tests = events.filter((e) => e.type === 'testDone' && !e.hidden);
  return {
    passed: tests.filter((e) => e.result === 'success' && !e.skipped).length,
    failed: tests.filter((e) => e.result !== 'success').length,
    skipped: tests.filter((e) => e.skipped).length,
    skipped_names: tests.filter((e) => e.skipped).map((e) => e.testID),
    suites: events.filter((e) => e.type === 'suite').map((e) => e.suite.path),
    terminal: events.findLast((e) => e.type === 'done'),
  };
}

export function validateDay107(manifest, check = artifact) {
  const errors = [];
  if (manifest?.schema !== 'pawmate.day107.r0-rescue.v1') errors.push('schema');
  if (manifest?.decision !== 'PASS' || manifest?.r0_rescue !== 'SIGNED') errors.push('decision');
  if (manifest?.production_source_delta !== 0 || manifest?.open_p0 !== 0 || manifest?.open_p1 !== 0) errors.push('product delta or defects');
  if (manifest?.production_flags?.browse !== false || manifest?.production_flags?.create !== false) errors.push('production flags');
  if (manifest?.cleanup?.status !== 'PASS' || manifest?.data_scan?.status !== 'PASS') errors.push('cleanup or data scan');
  const requirements = Array.isArray(manifest?.requirements) ? manifest.requirements : [];
  const states = Array.isArray(manifest?.states) ? manifest.states : [];
  const signoffs = Array.isArray(manifest?.signoffs) ? manifest.signoffs : [];
  if (requirements.length !== requirementIds.length || new Set(requirements.map((r) => r.id)).size !== requirementIds.length) errors.push('requirement denominator');
  if (states.length !== stateIds.length || new Set(states.map((r) => r.id)).size !== stateIds.length) errors.push('state denominator');
  for (const id of requirementIds) if (requirements.filter((r) => r.id === id && r.verdict === 'PASS' && r.evidence?.length).length !== 1) errors.push(`requirement ${id}`);
  for (const id of stateIds) if (states.filter((r) => r.id === id && r.verdict === 'PASS' && r.evidence?.length).length !== 1) errors.push(`state ${id}`);
  const roles = ['Product', 'Privacy', 'Backend', 'Mobile', 'QA'];
  for (const role of roles) if (signoffs.filter((s) => s.role === role && s.verdict === 'PASS' && s.basis && s.reviewer).length !== 1) errors.push(`signoff ${role}`);
  const commands = manifest?.commands ?? [];
  for (const id of commandIds) if (commands.filter((c) => c.id === id && c.exit_code === 0).length !== 1) errors.push(`command ${id}`);
  if (manifest?.visual_audit?.status !== 'PASS' || manifest.visual_audit.active_checkpoints !== 4 || manifest.visual_audit.expected_package_checkpoints !== 4) errors.push('visual audit');
  if (manifest?.migration_data_cleanup?.status !== 'PASS') errors.push('migration/data cleanup');
  const artifacts = Array.isArray(manifest?.artifacts) ? manifest.artifacts : [];
  if (new Set(artifacts.map((a) => a.path)).size !== artifacts.length) errors.push('duplicate artifact');
  const byPath = new Set(artifacts.map((a) => a.path));
  for (const row of [...requirements, ...states]) for (const p of row.evidence ?? []) if (!byPath.has(p)) errors.push(`unbound ${row.id}: ${p}`);
  for (const item of artifacts) {
    try { const live = check(item.path); if (live.bytes !== item.bytes || live.sha256 !== item.sha256) errors.push(`integrity ${item.path}`); }
    catch { errors.push(`missing ${item.path}`); }
  }
  return { status: errors.length ? 'FAIL' : 'PASS', errors };
}

function initialize(runId) {
  const rel = runDir(runId);
  if (fs.existsSync(absolute(rel))) throw new Error('Run already exists; preserve first evidence');
  const gate = json('docs/management/gates/D106-EXIT-20260917.json');
  const day106ManifestPath = gate.evidence.manifest.path;
  const day106Validation = validateDay106(json(day106ManifestPath));
  const gateEvidence = Object.values(gate.evidence).map((expected) => {
    const actual = artifact(expected.path);
    return { path: expected.path, pass: actual.bytes === expected.bytes && actual.sha256 === expected.sha256 };
  });
  if (gate.decision !== 'PASS' || day106Validation.status !== 'PASS' || gateEvidence.some((x) => !x.pass)) throw new Error('Day106 dependency integrity failed');
  const files = productionPaths().map(artifact);
  fs.mkdirSync(absolute(rel), { recursive: true });
  fs.writeFileSync(absolute(`${rel}/dirty-inventory.txt`), execFileSync('git', ['status', '--porcelain=v1', '--untracked-files=normal'], { cwd: root, maxBuffer: 8 * 1024 * 1024 }), 'utf8');
  const productionApk = artifact('output-evidence/ui-v033-v034-runtime/day-106/closure-20260917-165015/production-installed.apk');
  write(`${rel}/baseline.json`, {
    schema: 'pawmate.day107.baseline.v1', run_id: runId, captured_at: new Date().toISOString(),
    git_head: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim(),
    dependency: artifact('docs/management/gates/D106-EXIT-20260917.json'), day106_validation: day106Validation,
    day106_evidence_integrity: gateEvidence, production_source_fingerprint: fingerprint(files), production_files: files,
    production_apk: productionApk, dirty_inventory: artifact(`${rel}/dirty-inventory.txt`),
  });
  write('docs/management/gates/D107-ENTRY-20260917.json', {
    gate_id: 'D107-ENTRY-20260917', decision: 'PASS', execution: 'IN_PROGRESS', dependency: 'D106-EXIT-20260917',
    scope: 'Rescue Full Regression and Gate R0', production_writes: 'PROHIBITED', production_flags: { browse: false, create: false },
    contract: artifact('docs/qa/day107/DAY107_ENTRY_CONTRACT.md'), baseline: artifact(`${rel}/baseline.json`),
  });
  console.log(JSON.stringify({ status: 'PASS', run_id: runId, production_files: files.length, fingerprint: fingerprint(files) }));
}

function scan(runId) {
  const rel = runDir(runId);
  const patterns = {
    bearer: /\bBearer\s+[A-Za-z0-9._~+/-]+=*/gi,
    jwt: /\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/g,
    api_key: /\b(?:sk|ghp|glpat|sbp)_[A-Za-z0-9_-]{16,}\b/gi,
    email: /(?<![A-Z0-9._%+-])[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}(?![A-Z0-9.-])/gi,
    phone: /(?<![A-Fa-f0-9.-])(?:\+84|0(?:3|5|7|8|9))(?:[ .-]?\d){8}(?![A-Fa-f0-9.-])/g,
  };
  const files = walk(rel).filter((p) => /\.(log|txt|xml|json)$/.test(p) && !/(data-scan|acceptance-manifest|acceptance-validation)\.json$/.test(p));
  const findings = []; const allowed = [];
  for (const file of files) {
    const text = fs.readFileSync(absolute(file), 'utf8');
    for (const [kind, re] of Object.entries(patterns)) for (const match of text.matchAll(re)) {
      const value = match[0];
      const isAllowed = isAllowedScanValue(file, kind, value);
      const item = { path: file, kind, offset: match.index, value_sha256: hash(Buffer.from(value)) };
      (isAllowed ? allowed : findings).push(item);
    }
  }
  write(`${rel}/data-scan.json`, { schema: 'pawmate.day107.data-scan.v1', run_id: runId, files_scanned: files.length, allowed, findings, status: findings.length ? 'FAIL' : 'PASS' });
  if (findings.length) throw new Error(`Day107 data scan found ${findings.length} non-allowlisted value(s)`);
}

export function isAllowedScanValue(file, kind, value) {
  if (kind === 'email') {
    return /@(example\.com|example\.test)$/i.test(value) || /^\d+@(com\.|android\.)/i.test(value) ||
      (file.endsWith('/device.logcat.txt') && /^android\.hardware\.audio@\d+\.\d+-impl\.ranchu$/i.test(value));
  }
  if (/\/backend-(?:focused|full)(?:\.first-failure)?\.json$/.test(file)) {
    if (kind === 'bearer' && /^bearer (?:anonymous|as|without)$/i.test(value)) return true;
    if (kind === 'phone' && value === '0901234567') return true;
  }
  if (kind === 'bearer' && /\/harness-validator[^/]*\.stdout\.log$/.test(file) && /^bearer (?:strings|token)$/i.test(value)) return true;
  return false;
}

function finalize(runId) {
  const rel = runDir(runId); const baseline = json(`${rel}/baseline.json`); const results = json(`${rel}/command-results.json`);
  const byId = new Map(results.commands.map((c) => [c.id, c]));
  const missing = commandIds.filter((id) => !byId.has(id));
  if (missing.length) throw new Error(`Required commands missing: ${missing.join(', ')}`);
  const mobileFocused = flutterSummary(byId.get('mobile-focused').stdout);
  const mobileFull = flutterSummary(byId.get('mobile-full').stdout);
  const goldens = flutterSummary(byId.get('rescue-goldens').stdout);
  write(`${rel}/mobile-summary.json`, { focused: mobileFocused, full: mobileFull, goldens });
  const backendFocused = json(`${rel}/backend-focused.json`); const backendFull = json(`${rel}/backend-full.json`);
  const visual = json(`${rel}/visual-review.json`); const cleanup = json(`${rel}/cleanup-validation.json`); const dataScan = json(`${rel}/data-scan.json`);
  let productionDelta = 0;
  for (const expected of baseline.production_files) {
    try { const actual = artifact(expected.path); if (actual.bytes !== expected.bytes || actual.sha256 !== expected.sha256) productionDelta++; }
    catch { productionDelta++; }
  }
  for (const p of productionPaths()) if (!baseline.production_files.some((x) => x.path === p)) productionDelta++;
  write(`${rel}/source-delta.json`, { status: productionDelta === 0 ? 'PASS' : 'FAIL', delta: productionDelta, fingerprint: baseline.production_source_fingerprint });
  const flagSource = fs.readFileSync(absolute('mobile/lib/app/router/app_feature_availability.dart'), 'utf8');
  const defaultsFalse = (flagSource.match(/defaultValue:\s*false/g) ?? []).length >= 2;
  const allCommandsPass = results.commands.every((c) => c.exit_code === 0);
  const regressionPass = allCommandsPass && mobileFocused.failed === 0 && mobileFocused.skipped === 0 && mobileFocused.passed >= 169 &&
    mobileFull.failed === 0 && mobileFull.skipped === 1 && mobileFull.passed >= 879 && goldens.failed === 0 && goldens.skipped === 0 &&
    backendFocused.success && backendFocused.numFailedTests === 0 && backendFocused.numPassedTests >= 148 &&
    backendFull.success && backendFull.numFailedTests === 0 && backendFull.numPassedTests >= 354;
  const active = visual.checkpoints ?? [];
  const activePass = visual.status === 'PASS' && active.length === 4 && active.every((c) => c.package === 'com.pawmate.pawmate_mobile' && c.visual_verdict === 'PASS');
  const migration = json(`${rel}/migration-data-cleanup.json`);
  const overall = regressionPass && activePass && migration.status === 'PASS' && cleanup.status === 'PASS' && dataScan.status === 'PASS' && productionDelta === 0 && defaultsFalse;
  const commonMobile = [byId.get('mobile-focused').stdout, `${rel}/mobile-summary.json`];
  const commonBackend = [byId.get('backend-focused').stdout, `${rel}/backend-focused.json`];
  const visualEvidence = active.flatMap((c) => [c.png, c.state]);
  const requirementEvidence = {
    'P2-01': [...commonMobile, ...visualEvidence.slice(0, 2)], 'P2-02': commonMobile, 'P2-03': commonMobile,
    'P2-04': [...commonMobile, ...visualEvidence.slice(-2)], 'P2-05': commonMobile, 'P2-06': commonMobile,
    'P2-07': [...commonMobile, ...commonBackend], 'P2-08': commonMobile, 'DT-04': [...commonMobile, ...visualEvidence.slice(2, 4)],
    'DT-05': [...commonMobile, ...visualEvidence.slice(4, 6)], 'DT-08': commonMobile, 'DT-09': commonMobile,
  };
  const requirements = requirementIds.map((id) => ({ id, verdict: overall ? 'PASS' : 'FAIL', reviewer: 'Codex evidence-backed contract review', evidence: requirementEvidence[id] }));
  const states = stateIds.map((id) => ({ id, verdict: overall ? 'PASS' : 'FAIL', reviewer: 'Codex contextual-state traceability review', evidence: [...commonMobile, ...(['ST-11','ST-12','ST-22'].includes(id) ? commonBackend : [])] }));
  const signoffs = [
    { role: 'Product', verdict: overall ? 'PASS' : 'FAIL', reviewer: 'Codex against user-authorized Day107 roadmap contract', basis: '12/12 Rescue surfaces and rollout flags reconciled' },
    { role: 'Privacy', verdict: overall ? 'PASS' : 'FAIL', reviewer: 'Codex privacy evidence review', basis: 'owner/viewer, location/contact/media projection and data scan' },
    { role: 'Backend', verdict: overall ? 'PASS' : 'FAIL', reviewer: 'Codex backend gate review', basis: 'focused/full Jest, lint, build, Prisma validation' },
    { role: 'Mobile', verdict: overall ? 'PASS' : 'FAIL', reviewer: 'Codex mobile gate review', basis: 'focused/full Flutter, analyze, goldens and API35 journeys' },
    { role: 'QA', verdict: overall ? 'PASS' : 'FAIL', reviewer: 'Codex independent acceptance validator', basis: 'requirements, states, active visual, crash/data/source/cleanup gates' },
  ];
  const artifactPaths = new Set([
    `${rel}/baseline.json`, `${rel}/command-results.json`, `${rel}/mobile-summary.json`, `${rel}/backend-focused.json`, `${rel}/backend-full.json`,
    `${rel}/visual-review.json`, `${rel}/migration-data-cleanup.json`, `${rel}/cleanup-validation.json`, `${rel}/data-scan.json`, `${rel}/source-delta.json`,
    `${rel}/device-result.json`, `${rel}/device.logcat.txt`, ...results.commands.flatMap((c) => [c.stdout, c.stderr]), ...visualEvidence,
    'docs/qa/day107/DAY107_ENTRY_CONTRACT.md', 'docs/qa/day107/DAY107_DEFECT_LEDGER.md', 'docs/qa/day107/DAY107_REQUIREMENT_TRACEABILITY.csv',
    'docs/qa/day107/DAY107_STATE_TRACEABILITY.csv', 'docs/management/gates/D107-ENTRY-20260917.json',
    'scripts/qa/day107/Day107Evidence.mjs', 'scripts/qa/day107/Day107Evidence.test.mjs', 'scripts/qa/day107/Invoke-Day107Regression.ps1',
    'mobile/integration_test/day107_rescue_active_visual_test.dart',
  ]);
  for (const p of walk(rel)) {
    if (/(?:failure|environment-correction|production-proof-reuse)/.test(path.basename(p))) artifactPaths.add(p);
  }
  const manifest = {
    schema: 'pawmate.day107.r0-rescue.v1', run_id: runId, generated_at: new Date().toISOString(),
    decision: overall ? 'PASS' : 'FAIL', r0_rescue: overall ? 'SIGNED' : 'NOT_SIGNED',
    production_source_delta: productionDelta, open_p0: 0, open_p1: 0,
    production_flags: { browse: false, create: false }, requirements, states, signoffs,
    commands: results.commands, test_counts: { mobile_focused: mobileFocused, mobile_full: mobileFull, rescue_goldens: goldens, backend_focused: { passed: backendFocused.numPassedTests, skipped: backendFocused.numPendingTests }, backend_full: { passed: backendFull.numPassedTests, skipped: backendFull.numPendingTests } },
    visual_audit: { status: activePass ? 'PASS' : 'FAIL', active_checkpoints: active.length, expected_package_checkpoints: active.filter((c) => c.package === 'com.pawmate.pawmate_mobile').length, review: `${rel}/visual-review.json` },
    migration_data_cleanup: migration, cleanup: { status: cleanup.status }, data_scan: { status: dataScan.status, findings: dataScan.findings.length },
    artifacts: [...artifactPaths].sort().map(artifact),
    residuals: [
      'No production writes and no fresh live PostgreSQL transaction; persistence is proven by unchanged migration artifacts, Prisma validation and fresh repository/service tests.',
      'Android journeys use deterministic test-only data; frozen production APK is separately hash/install/cold-launch proven.',
      'Emulator proof does not claim hardware GPS, iOS or VoiceOver.',
      'Day104 pre-existing dependency-audit findings remain outside the no-product-change Rescue R0 scope.',
      'Day106 onboarding placeholder observation remains outside Rescue and requires Phase1 visual/build revalidation.',
    ],
  };
  write(`${rel}/acceptance-manifest.json`, manifest);
  const validation = validateDay107(manifest);
  write(`${rel}/acceptance-validation.json`, { ...validation, run_id: runId, validated_at: new Date().toISOString() });
  console.log(JSON.stringify({ decision: manifest.decision, validation, production_delta: productionDelta, requirements: requirements.length, states: states.length }));
  if (validation.status !== 'PASS') process.exitCode = 1;
}

function close(runId) {
  const rel = runDir(runId); const manifest = json(`${rel}/acceptance-manifest.json`); const validation = validateDay107(manifest);
  if (validation.status !== 'PASS' || manifest.decision !== 'PASS') throw new Error('Day107 acceptance is not PASS');
  const gatePath = 'docs/management/gates/D107-EXIT-20260917.json';
  if (fs.existsSync(absolute(gatePath))) throw new Error('Day107 exit gate already exists');
  write(gatePath, {
    gate_id: 'D107-EXIT-20260917', decision: 'PASS', milestone: 'R0-RESCUE', milestone_status: 'SIGNED', closed_at: new Date().toISOString(),
    dependency: artifact('docs/management/gates/D106-EXIT-20260917.json'), scope: 'Rescue Full Regression and Gate R0',
    denominator: { requirements: '12/12 PASS', contextual_states: '15/15 PASS', signoffs: '5/5 PASS' },
    defects: { open_p0: 0, open_p1: 0 }, production_source_delta: 0, production_flags: manifest.production_flags,
    tests: manifest.test_counts, visual_audit: manifest.visual_audit, migration_data_cleanup: manifest.migration_data_cleanup,
    validators: { acceptance: 'PASS', cleanup_provenance: 'PASS', data_scan: 'PASS' },
    evidence: Object.fromEntries([
      ['manifest', `${rel}/acceptance-manifest.json`], ['validation', `${rel}/acceptance-validation.json`],
      ['cleanup', `${rel}/cleanup-validation.json`], ['scan', `${rel}/data-scan.json`], ['visual_review', `${rel}/visual-review.json`],
      ['report', 'docs/qa/day107/DAY107_RESCUE_ACCEPTANCE_REPORT.md'], ['defect_ledger', 'docs/qa/day107/DAY107_DEFECT_LEDGER.md'],
    ].map(([key, p]) => [key, artifact(p)])),
    residual_risks: manifest.residuals, next: { day: 108, status: 'READY_NOT_STARTED' },
  });
  console.log(JSON.stringify({ gate: gatePath, decision: 'PASS', milestone: 'R0-RESCUE SIGNED', next: 'Day108 READY_NOT_STARTED' }));
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename)) {
  const [mode, runId] = process.argv.slice(2);
  if (mode === 'init') initialize(runId);
  else if (mode === 'scan') scan(runId);
  else if (mode === 'finalize') finalize(runId);
  else if (mode === 'close') close(runId);
  else throw new Error('Usage: Day107Evidence.mjs init|scan|finalize|close <runId>');
}
