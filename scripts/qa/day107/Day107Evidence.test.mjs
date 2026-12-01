import assert from 'node:assert/strict';
import test from 'node:test';
import { requirementIds, stateIds, commandIds, decodeText, isAllowedScanValue, validateDay107 } from './Day107Evidence.mjs';

const artifact = (path) => ({ path, bytes: 1, sha256: 'x' });
const valid = () => {
  const paths = new Set(['visual.json', ...requirementIds.map((id) => `req/${id}`), ...stateIds.map((id) => `state/${id}`)]);
  return {
    schema: 'pawmate.day107.r0-rescue.v1', decision: 'PASS', r0_rescue: 'SIGNED', production_source_delta: 0,
    open_p0: 0, open_p1: 0, production_flags: { browse: false, create: false },
    cleanup: { status: 'PASS' }, data_scan: { status: 'PASS' }, migration_data_cleanup: { status: 'PASS' },
    visual_audit: { status: 'PASS', active_checkpoints: 4, expected_package_checkpoints: 4 },
    requirements: requirementIds.map((id) => ({ id, verdict: 'PASS', evidence: [`req/${id}`] })),
    states: stateIds.map((id) => ({ id, verdict: 'PASS', evidence: [`state/${id}`] })),
    signoffs: ['Product','Privacy','Backend','Mobile','QA'].map((role) => ({ role, verdict: 'PASS', basis: 'proof', reviewer: 'reviewer' })),
    commands: commandIds.map((id) => ({ id, exit_code: 0 })), artifacts: [...paths].map(artifact),
  };
};
const check = (p) => artifact(p);
test('accepts complete R0 manifest', () => assert.equal(validateDay107(valid(), check).status, 'PASS'));
for (const [name, mutate] of [
  ['missing requirement', (m) => m.requirements.pop()],
  ['duplicate state', (m) => m.states[1] = m.states[0]],
  ['missing signoff', (m) => m.signoffs.pop()],
  ['nonzero command', (m) => { m.commands[0].exit_code = 1; }],
  ['flags enabled', (m) => { m.production_flags.browse = true; }],
  ['visual launcher capture', (m) => { m.visual_audit.expected_package_checkpoints = 3; }],
  ['source drift', (m) => { m.production_source_delta = 1; }],
  ['cleanup fail', (m) => { m.cleanup.status = 'FAIL'; }],
  ['unbound evidence', (m) => { m.requirements[0].evidence = ['missing']; }],
]) test(`rejects ${name}`, () => { const m = valid(); mutate(m); assert.equal(validateDay107(m, check).status, 'FAIL'); });

test('allows only known Jest title false-positive authorization strings', () => assert.equal(isAllowedScanValue('run/backend-focused.json', 'bearer', 'bearer anonymous'), true));
test('allows the public location-privacy phone fixture', () => assert.equal(isAllowedScanValue('run/backend-full.json', 'phone', '0901234567'), true));
test('allows Android emulator HAL identifiers that resemble email', () => assert.equal(isAllowedScanValue('run/device.logcat.txt', 'email', 'android.hardware.audio@7.1-impl.ranchu'), true));
test('rejects a real-looking authorization token outside fixture output', () => assert.equal(isAllowedScanValue('run/device.logcat.txt', 'bearer', 'Bearer live-token-value'), false));
test('allows historical validator test-title false positives only in validator logs', () => assert.equal(isAllowedScanValue('run/harness-validator-closure.stdout.log', 'bearer', 'bearer strings'), true));
test('decodes Windows PowerShell UTF-16LE logs with BOM', () => assert.equal(decodeText(Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from('{"ok":true}', 'utf16le')])), '{"ok":true}'));
