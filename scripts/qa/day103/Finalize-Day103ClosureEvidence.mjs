import { createHash } from 'node:crypto';
import { readFile, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';

const repo = path.resolve(process.argv[2] ?? process.cwd());
const runRoot = path.resolve(process.argv[3] ?? '');
if (!process.argv[3]) {
  throw new Error('Usage: node Finalize-Day103ClosureEvidence.mjs <repo> <runRoot>');
}

const readJson = async (file) => JSON.parse(await readFile(file, 'utf8'));
const sha256 = async (file) => {
  const bytes = await readFile(file);
  return createHash('sha256').update(bytes).digest('hex');
};
const artifact = async (file, kind) => {
  const info = await stat(file);
  return {
    kind,
    path: path.relative(repo, file).replaceAll('\\', '/'),
    bytes: info.size,
    sha256: await sha256(file),
  };
};
const writeJson = async (file, value) => {
  await writeFile(file, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
};

const acceptancePath = path.join(runRoot, 'acceptance-manifest.json');
const validationPath = path.join(runRoot, 'final-validation.json');
const cleanupPath = path.join(runRoot, 'final-device-cleanup.json');
const smokeResultPath = path.join(runRoot, 'production-final-smoke', 'result.json');
const finalBuildsPath = path.join(runRoot, 'final-builds.json');
const acceptance = await readJson(acceptancePath);
const validation = await readJson(validationPath);
const cleanup = await readJson(cleanupPath);
const smoke = await readJson(smokeResultPath);
const builds = await readJson(finalBuildsPath);

const expectedCases = [
  'AER-01', 'AER-02', 'AER-03a', 'AER-03b', 'AER-04', 'AER-05',
  'AER-06', 'AER-07', 'AER-08', 'AER-TB-01', 'AER-TB-02',
  'AER-TB-03', 'AER-TB-04', 'AER-TB-05', 'AER-TB-06',
];
const actualCases = acceptance.cases?.map((item) => item.id) ?? [];
const uniqueCases = new Set(actualCases);
const caseContractPass =
  actualCases.length === expectedCases.length &&
  uniqueCases.size === expectedCases.length &&
  expectedCases.every((id) => uniqueCases.has(id)) &&
  acceptance.cases.every((item) => item.verdict === 'PASS');

const finalSourceChecks = [];
for (const item of builds.source_files ?? []) {
  const absolute = path.join(repo, item.path.replaceAll('/', path.sep));
  const actual = await sha256(absolute);
  finalSourceChecks.push({
    path: item.path,
    expected_sha256: item.sha256.toLowerCase(),
    actual_sha256: actual,
    matches: actual === item.sha256.toLowerCase(),
  });
}

const regressionRoot = path.join(
  repo,
  'output-evidence',
  'ui-v033-v034-runtime',
  'day-103',
  'android-emulator',
  'closure-20260907-r2',
);
const windowsRoot = path.join(
  repo,
  'output-evidence',
  'ui-v033-v034-runtime',
  'day-103',
  'windows',
);
const regressionInputs = [
  ['counterfactual_red', path.join(regressionRoot, 'boundary-red-mutant9.exitcode'), 1],
  ['counterfactual_green', path.join(regressionRoot, 'boundary-green-correction.exitcode'), 0],
  ['focused_28', path.join(regressionRoot, 'focused-green.exitcode'), 0],
  ['full_838_plus_existing_skip', path.join(regressionRoot, 'full.exitcode'), 0],
  ['analyze_r2', path.join(regressionRoot, 'analyze.exitcode'), 0],
  ['full_final_872_plus_existing_skip', path.join(windowsRoot, 'completion-20260910-full-final.result.json'), 0],
  ['analyze_final', path.join(windowsRoot, 'completion-20260910-analyze-final.result.json'), 0],
  ['qa_build_final', path.join(windowsRoot, 'closure-final-qa-build-corrected.result.json'), 0],
  ['production_build_final', path.join(windowsRoot, 'closure-final-production-build.result.json'), 0],
];
const regressionChecks = [];
for (const [id, file, expectedExit] of regressionInputs) {
  const raw = (await readFile(file, 'utf8')).trim();
  const parsed = file.endsWith('.json') ? JSON.parse(raw).exit_code : Number(raw);
  regressionChecks.push({
    id,
    expected_exit_code: expectedExit,
    actual_exit_code: parsed,
    pass: parsed === expectedExit,
    evidence: await artifact(file, 'regression'),
  });
}

const logFiles = new Set([
  path.join(runRoot, 'final-device-logcat.txt'),
  path.join(runRoot, 'production-final-smoke', 'logcat.txt'),
]);
for (const testCase of acceptance.cases ?? []) {
  for (const evidence of testCase.evidence ?? []) {
    if (evidence.kind === 'logcat') {
      logFiles.add(path.join(runRoot, evidence.path.replaceAll('/', path.sep)));
    }
  }
}
const fatalPatterns = [
  /FATAL EXCEPTION/i,
  /ANR in com\.pawmate\.pawmate_mobile/i,
  /\bE\/flutter\b/i,
  /Unhandled Exception/i,
  /MissingPluginException/i,
  /PlatformException/i,
];
const crashFiles = [];
for (const file of logFiles) {
  const content = await readFile(file, 'utf8');
  const matches = [];
  for (const [index, line] of content.split(/\r?\n/).entries()) {
    if (fatalPatterns.some((pattern) => pattern.test(line))) {
      matches.push({ line: index + 1, text: line.slice(0, 400) });
    }
  }
  crashFiles.push({ evidence: await artifact(file, 'logcat'), matches });
}
const crashScan = {
  schema: 'pawmate.day103.crash-scan.v1',
  run_id: acceptance.run_id,
  patterns: fatalPatterns.map((pattern) => pattern.source),
  files: crashFiles,
  match_count: crashFiles.reduce((sum, item) => sum + item.matches.length, 0),
  status: crashFiles.every((item) => item.matches.length === 0) ? 'PASS' : 'FAIL',
  note: 'Scoped to final-run logs and production smoke; historical failed attempts remain preserved but are not acceptance evidence.',
};
await writeJson(path.join(runRoot, 'crash-scan.json'), crashScan);

const privacyFiles = [acceptancePath, validationPath, cleanupPath, smokeResultPath, finalBuildsPath];
for (const testCase of acceptance.cases ?? []) {
  for (const evidence of testCase.evidence ?? []) {
    if (/\.(json|jsonl|xml|txt|log)$/i.test(evidence.path)) {
      privacyFiles.push(path.join(runRoot, evidence.path.replaceAll('/', path.sep)));
    }
  }
}
const secretPatterns = [
  ['bearer_token', /Bearer\s+[A-Za-z0-9._~+\/-]{20,}/gi],
  ['openai_style_key', /\bsk-[A-Za-z0-9_-]{20,}\b/g],
  ['private_key', /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/g],
  ['jwt', /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/g],
];
const privacyFindings = [];
for (const file of [...new Set(privacyFiles)]) {
  const content = await readFile(file, 'utf8');
  for (const [kind, pattern] of secretPatterns) {
    const matches = [...content.matchAll(pattern)];
    if (matches.length > 0) {
      privacyFindings.push({
        path: path.relative(repo, file).replaceAll('\\', '/'),
        kind,
        count: matches.length,
      });
    }
  }
}
const privacyScan = {
  schema: 'pawmate.day103.secret-scan.v1',
  run_id: acceptance.run_id,
  scanned_file_count: new Set(privacyFiles).size,
  secret_pattern_findings: privacyFindings,
  fixture_declarations: [
    'Coordinates 10.7769,106.7009 are the approved public test fixture.',
    'Android emulator package, UID, synthetic SIM and device identifiers are local test-system data, not user data.',
  ],
  distribution: 'Raw logs remain local. Only the curated report, gate, validators and hashes are intended for handoff.',
  status: privacyFindings.length === 0 ? 'PASS' : 'FAIL',
};
await writeJson(path.join(runRoot, 'privacy-scan.json'), privacyScan);

const closure = {
  schema: 'pawmate.day103.closure-evidence.v1',
  run_id: acceptance.run_id,
  generated_at: new Date().toISOString(),
  case_contract: {
    expected: expectedCases,
    actual: actualCases,
    unique_count: uniqueCases.size,
    pass: caseContractPass,
  },
  validators: {
    acceptance: validation.acceptance,
    cleanup: validation.cleanup,
    overall: validation.status,
  },
  cleanup_observed: {
    status: cleanup.status,
    serial_stopped: cleanup.serial_stopped,
    protected_unchanged: cleanup.protected_unchanged,
    original_avd_unchanged: cleanup.original_avd_unchanged,
    settings_restored: cleanup.settings_restored,
    network_restored: cleanup.network_restored,
    permissions_restored: cleanup.permissions_restored,
    collector_removed: cleanup.collector_removed,
  },
  production_smoke: smoke,
  final_source_checks: finalSourceChecks,
  regression_checks: regressionChecks,
  crash_scan: await artifact(path.join(runRoot, 'crash-scan.json'), 'crash_scan'),
  privacy_scan: await artifact(path.join(runRoot, 'privacy-scan.json'), 'privacy_scan'),
  critical_artifacts: await Promise.all([
    artifact(acceptancePath, 'acceptance_manifest'),
    artifact(validationPath, 'combined_validation'),
    artifact(cleanupPath, 'cleanup_validation'),
    artifact(smokeResultPath, 'production_smoke'),
    artifact(finalBuildsPath, 'build_identity'),
  ]),
};
const allChecksPass =
  caseContractPass &&
  validation.status === 'PASS' &&
  validation.acceptance?.status === 'PASS' &&
  validation.cleanup?.status === 'PASS' &&
  cleanup.status === 'PASS' &&
  smoke.status === 'PASS' &&
  finalSourceChecks.every((item) => item.matches) &&
  regressionChecks.every((item) => item.pass) &&
  crashScan.status === 'PASS' &&
  privacyScan.status === 'PASS';
closure.status = allChecksPass ? 'PASS' : 'FAIL';
closure.errors = [
  ...(!caseContractPass ? ['15-case contract failed'] : []),
  ...(validation.status !== 'PASS' ? ['acceptance/cleanup validation failed'] : []),
  ...(cleanup.status !== 'PASS' ? ['cleanup failed'] : []),
  ...(smoke.status !== 'PASS' ? ['production smoke failed'] : []),
  ...finalSourceChecks.filter((item) => !item.matches).map((item) => `source hash mismatch: ${item.path}`),
  ...regressionChecks.filter((item) => !item.pass).map((item) => `regression evidence failed: ${item.id}`),
  ...(crashScan.status !== 'PASS' ? ['crash scan failed'] : []),
  ...(privacyScan.status !== 'PASS' ? ['privacy scan failed'] : []),
];
await writeJson(path.join(runRoot, 'closure-evidence.json'), closure);

const closureArtifacts = [
  ['acceptance_manifest', acceptancePath],
  ['combined_validation', validationPath],
  ['cleanup_validation', cleanupPath],
  ['closure_evidence', path.join(runRoot, 'closure-evidence.json')],
  ['crash_scan', path.join(runRoot, 'crash-scan.json')],
  ['privacy_scan', path.join(runRoot, 'privacy-scan.json')],
  ['production_smoke', smokeResultPath],
  ['build_identity', finalBuildsPath],
  ['report', path.join(repo, 'docs', 'qa', 'day103', 'DAY103_ANDROID_EMULATOR_REVALIDATION_REPORT.md')],
  ['gate', path.join(repo, 'docs', 'management', 'gates', 'D103-ANDROID-REVALIDATION-20260917.json')],
  [
    'ledger_snapshot',
    path.join(runRoot, 'day103-ledger-closure-snapshot.md'),
  ],
  ['knowledge_checkpoint', path.join(repo, 'Knowledge log', 'knowledge_12-18_17-09-2026.md')],
  ['closure_finalizer', path.join(repo, 'scripts', 'qa', 'day103', 'Finalize-Day103ClosureEvidence.mjs')],
];
const integrityManifest = {
  schema: 'pawmate.day103.closure-integrity.v1',
  run_id: acceptance.run_id,
  generated_at: new Date().toISOString(),
  writer_state: 'frozen',
  artifacts: await Promise.all(
    closureArtifacts.map(([kind, file]) => artifact(file, kind)),
  ),
};
await writeJson(path.join(runRoot, 'closure-integrity-manifest.json'), integrityManifest);

if (!allChecksPass) {
  console.error(JSON.stringify(closure, null, 2));
  process.exitCode = 1;
} else {
  console.log(JSON.stringify({
    status: closure.status,
    cases: uniqueCases.size,
    errors: closure.errors,
    integrity_artifacts: integrityManifest.artifacts.length,
  }, null, 2));
}
