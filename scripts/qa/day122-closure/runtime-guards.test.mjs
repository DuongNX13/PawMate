import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {deflateRawSync} from 'node:zlib';
import {inspectApk, requiredRepoAssets, finalizeRuntime} from './runtime-guards.mjs';
import {ROOT} from '../day113/reconcile.mjs';

// Small deterministic ZIP fixture, never installed or counted as APK acceptance.
function zip(files, method = 0) {
  const locals = [], central = []; let offset = 0;
  for (const [name, value] of files) {
    const n = Buffer.from(name), raw = Buffer.from(value), data = method === 8 ? deflateRawSync(raw) : raw;
    const l = Buffer.alloc(30); l.writeUInt32LE(0x04034b50); l.writeUInt16LE(method, 8);
    l.writeUInt32LE(data.length, 18); l.writeUInt32LE(raw.length, 22); l.writeUInt16LE(n.length, 26);
    const c = Buffer.alloc(46); c.writeUInt32LE(0x02014b50); c.writeUInt16LE(method, 10);
    c.writeUInt32LE(data.length, 20); c.writeUInt32LE(raw.length, 24); c.writeUInt16LE(n.length, 28); c.writeUInt32LE(offset, 42);
    locals.push(l, n, data); central.push(c, n); offset += l.length + n.length + data.length;
  }
  const directory = Buffer.concat(central), end = Buffer.alloc(22); end.writeUInt32LE(0x06054b50);
  end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10); end.writeUInt32LE(directory.length, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, directory, end]);
}
const key = 'assets/flutter_assets/AssetManifest.bin';
test('real first-failure APK must be rejected even when build exit was zero', () => {
  const bytes = fs.readFileSync(`${ROOT}/output-evidence/ui-v033-v034-runtime/day-122/closure-20261020-r4/device-canary/instrumented.apk`);
  const guard = process.env.D122_MUTATE_APK_GUARD === '1' ? () => ({build_exit:0}) : inspectApk;
  assert.throws(() => guard(bytes, requiredRepoAssets(ROOT)), /Missing APK asset/, 'Missing assets must block before install');
});
for (const method of [0, 8]) test(`positive stored/deflated ZIP asset ${method}`, () => {
  const result = inspectApk(zip([[key, 'native manifest fixture']], method), [{name:key}]);
  assert.equal(result.verified.length, 1); assert.equal(result.verified[0].bytes, 23);
});
for (const [name, files] of Object.entries({missing:[['AndroidManifest.xml', 'manifest']], empty:[[key, '']],
  duplicate:[[key, 'one'], [key, 'two']], traversal:[['../unsafe', 'one']]})) {
  test(`APK rejects ${name}`, () => assert.throws(() => inspectApk(zip(files), [{name:key}])));
}
test('APK rejects source hash mismatch', () => assert.throws(() => inspectApk(zip([[key, 'one']]), [{name:key, sha256:'a'.repeat(64)}])));
test('APK rejects truncated directory', () => assert.throws(() => inspectApk(zip([[key, 'one']]).subarray(0, 50))));
test('APK rejects forged local asset name', () => {
  const bytes = zip([[key, 'one']]); bytes[30] = 88;
  assert.throws(() => inspectApk(bytes, [{name:key}]), /name mismatch/);
});
test('cleanup taskkill failure cannot suppress subsequent steps or final receipt', async () => {
  const called = []; let receipt;
  const steps = [['stop-driver', () => {called.push('stop-driver'); throw Error('taskkill exit128');}],
    ['flush-streams', () => called.push('flush-streams')], ['stop-logcat', () => called.push('stop-logcat')]];
  const implementation = process.env.D122_MUTATE_FINALIZER === '1' ? async options => {
    // Controlled restoration of the previous throwing-finally sequence.
    for (const [, step] of options.steps) await step(); await options.save({});
  } : finalizeRuntime;
  await assert.doesNotReject(() => implementation({primaryFailure:'App missing AssetManifest.bin', steps,
    save:value => {receipt = value; called.push('receipt');}}));
  assert.deepEqual(called, ['stop-driver', 'flush-streams', 'stop-logcat', 'receipt']);
  assert.equal(receipt.primary_failure, 'App missing AssetManifest.bin');
  assert.equal(receipt.cleanup_status, 'INCOMPLETE'); assert.equal(receipt.execution_status, 'FAIL');
});
test('all cleanup success does not turn a failed execution into PASS', async () => {
  const receipt = await finalizeRuntime({primaryFailure:'Product failure', steps:[['flush', () => {}]], save:() => {}});
  assert.equal(receipt.cleanup_status, 'PASS'); assert.equal(receipt.execution_status, 'FAIL');
});
test('cleanup timeout is bounded, saved and does not claim process stopped', async () => {
  let saved = false;
  const result = await finalizeRuntime({steps:[['hung', () => new Promise(() => {})], ['next', () => 'ran']], timeoutMs:5,
    save:() => {saved = true;}});
  assert.equal(saved, true); assert.equal(result.cleanup_steps[0].status, 'FAIL'); assert.equal(result.cleanup_steps[1].result, 'ran');
  assert.equal(result.cleanup_status, 'INCOMPLETE');
});
test('final receipt write failure propagates; never claim evidence saved', async () => {
  await assert.rejects(() => finalizeRuntime({steps:[], save:() => {throw Error('disk full');}}), /disk full/);
});
test('no execution oracle supplied cannot return execution PASS', async () => {
  assert.equal((await finalizeRuntime({steps:[], save:() => {}})).execution_status, 'REQUIRES_EXECUTION_ORACLE');
});
