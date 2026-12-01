import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROOT, read, ref } from '../day113/reconcile.mjs';

const base = 'output-evidence/ui-v033-v034-runtime/day-122';
const r26 = `${base}/closure-20261110-r26`;
const pins = {
  [`${r26}/contract.json`]: '177ecb056b772399aead9226c998c2813c239ad929ecc7f62438e06625b3af12',
  [`${r26}/apk.json`]: '3ddcd52a7032ad7af2e8f30e9ee63dc2c51af943312b3253cd78c238fadb431f',
  [`${base}/publication-20261110-r26-terminal/manifest.json`]: 'fd0380d967d8051d1ec8a212c85bfe31421d84b317e5e1d80f255be3121978ac',
  'docs/management/gates/D122-EXIT-20261020.json': '580b1e3b4a26f91f699f9e1f960883ea751ae44c9a318d12bc0329116571a776',
};

export function requirePinnedFile(expected, getReceipt = ref) {
  assert.deepEqual(getReceipt(expected.path), expected, `Hash, size or identity drift: ${expected.path}`);
}

// The observer unmounts immediately after query 3. The still-running collector
// needs an app root for its final snapshot; never close the observer first.
export function requireFinalQueryWindow({ returned, collector, recorder, remainingMs }) {
  assert(returned === 'MATCHED_RETURN_FOCUS', 'Capture the returned focus XML before query 3');
  assert(collector === 'FINISHED_CLEAN', 'Collector must save its final snapshot before query 3');
  assert(recorder === 'CLOSED_WITH_VIDEO', 'Preserve bounded video before unmount');
  assert(Number.isFinite(remainingMs) && remainingMs >= 5000 && remainingMs <= 180000,
    'Insufficient or invalid observer time remaining');
}

// A run clock starts only after successful local preflight. Reserve the full
// bounded device work, not just the time the operator spends on gestures.
const phaseBudgetMs = Object.freeze({ boot: 130000, install: 120000, startObserver: 60000,
  collect: 180000, restore: 90000, deviceIo: 30000 });

export function requireHybridStartBudget({ nowMs, deadlineMs, stage }) {
  assert(Number.isSafeInteger(nowMs) && Number.isSafeInteger(deadlineMs), 'Explicit absolute run deadline required');
  assert(['beforeBoot', 'beforeInstall'].includes(stage), 'Unknown admission stage');
  const neededMs = Object.values(phaseBudgetMs).reduce((sum, ms) => sum + ms, 0) -
    (stage === 'beforeInstall' ? phaseBudgetMs.boot : 0);
  const remainingMs = deadlineMs - nowMs;
  assert(remainingMs >= neededMs, `R71 successor budget: ${remainingMs}ms remaining; ${neededMs}ms required`);
  return {stage, remainingMs, neededMs, phaseBudgetMs};
}

function verify() {
  const metadata = Object.entries(pins).map(([file, sha256]) => {
    const actual = ref(file);
    assert.equal(actual.sha256, sha256, `Pinned manifest drift: ${file}`);
    return actual;
  });
  const contract = read(`${r26}/contract.json`);
  const build = read(`${r26}/apk.json`);
  assert.equal(build.source_fingerprint, contract.source_fingerprint);
  assert.equal(build.apk.sha256, 'aee116d807280e3389a82c0acdcb880dcb1a73df8288f84bb5d873110b73563e');
  assert.equal(build.inputs.length, 1341);
  assert.equal(new Set(build.inputs.map(p => p.path)).size, build.inputs.length);
  for (const item of [build.apk, contract.collector, ...build.inputs, ...contract.inputs]) requirePinnedFile(item);
  return {at: new Date().toISOString(), case_id: 'TB-HOME-PET', decision: 'HOST_INPUTS_VERIFIED_ONLY',
    run_source: 'R26 artifact reuse only; expired R26 native authority is not reused', metadata,
    apk: build.apk, collector: contract.collector,
    source_fingerprint: build.source_fingerprint, input_count: build.inputs.length,
    input_path: 'OPERATOR_ON_VISIBLE_NATIVE_EMULATOR_WINDOW', native_capture: 'NOT_RUN',
    installed_apk: 'UNVERIFIED', talkback_acceptance: 'NOT_RUN', day122: 'BLOCKED', day123: 'NOT_STARTED'};
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const mode = process.argv[2];
  assert(['--verify', '--publish'].includes(mode), 'Choose --verify or --publish');
  const evidence = verify();
  if (mode === '--publish') {
    const output = `${base}/hybrid-home-host-preflight-r70-20261118.json`;
    fs.writeFileSync(path.join(ROOT, output), JSON.stringify(evidence, null, 2) + '\n', {flag: 'wx'});
    assert.deepEqual(read(output), evidence);
    console.log(JSON.stringify(ref(output)));
  } else console.log(JSON.stringify(evidence));
}
