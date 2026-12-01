import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { validateStoppedPacket, validateOwnedCleanup, validateNoPromotion, findOwnedProcesses } from './close-day137-provider-partial-r24c.mjs';

const root = path.resolve(import.meta.dirname, '../../..');
const run = 'output-evidence/security/day137/d137-final-provider-20261006-r24/';
const control = 'output-evidence/security/day137/d137-final-provider-controls-20261006-r24-authorized/';
const read = file => JSON.parse(fs.readFileSync(path.join(root, file), 'utf8'));
const packet = read(run + 'state-results.json');
const budget = read(control + 'request-budget.json');
delete budget.closedAt; delete budget.closure; delete budget.newRequestsAllowed;
const runner = read(run + 'runner-result.json');
const now = Date.parse('2026-10-06T09:30:00Z');

test('actual raw seven-case packet yields15rows,6PASS/1FAIL/8NOT_RUN without promotion', () => {
  const rows = validateStoppedPacket(packet, budget, runner, now);
  assert.equal(rows.length, 15);
  assert.equal(rows.filter(r => r.rawVerdict === 'NOT_RUN').length, 8);
  assert(rows.every(r => r.canonicalPromoted === false));
});

const mutations = [
  ['raw failed case promoted', p => p.cases[6].verdict = 'PASS'],
  ['missing already executed case', p => p.cases.pop()],
  ['wrong run identity', p => p.runId = 'other-run'],
  ['wrong source identity', p => p.sourceFingerprint = 'stale'],
  ['duplicate case', p => p.cases[1].id = p.cases[0].id],
  ['changed owner response', p => p.cases[6].actions[0].status = 500],
];
for (const [name, mutate] of mutations) test('reject ' + name, () => {
  const changed = structuredClone(packet); mutate(changed);
  assert.throws(() => validateStoppedPacket(changed, budget, runner, now));
});

test('reject clock reset, late closure, closed run and changed tally', () => {
  const reset = { ...budget, startedAt: '2026-10-06T09:30:00Z' };
  assert.throws(() => validateStoppedPacket(packet, reset, runner, now));
  assert.throws(() => validateStoppedPacket(packet, budget, runner, budget.deadlineMs));
  assert.throws(() => validateStoppedPacket(packet, { ...budget, closedAt: 'already' }, runner, now));
  assert.throws(() => validateStoppedPacket(packet, { ...budget, cloud: 35 }, runner, now));
});

const cleanupArgs = () => [read(run + 'owned-provider-fixtures.json'), read(run + 'provider-cleanup.json'),
  read(run + 'provider-journal.json'), read(run + 'fixture-cleanup.json'), read(run + 'cleanup.json'),
  { ports: [], dataExists: false, ownedProcesses: [], activeWriters: [] }, packet];

test('reject internally consistent changed cleanup IDs contradicting original checkpoints', () => {
  const args = cleanupArgs();
  const original = args[0].authIds[0], replacement = '00000000-0000-4000-8000-000000000001';
  args[0].authIds[0] = replacement;
  args[1].auth.find(a => a.id === original).id = replacement;
  for (const call of args[2].filter(c => c.cleanup && c.path.endsWith('/' + original))) {
    call.path = call.path.replace(original, replacement);
  }
  assert.throws(() => validateOwnedCleanup(...args));
});

test('actual five-owned-Auth delete200/readback404 and zero object writes passes cleanup only', () => {
  assert.equal(validateOwnedCleanup(...cleanupArgs()).verdict, 'PASS_EXACT_OWNED_CLEANUP_ONLY');
});

const ownership = read(run + 'process-ownership.json');
const liveRedisFixture = { ProcessId: ownership.redis.pid, CreationDate: ownership.redis.startTime,
  ExecutablePath: ownership.redis.executable, CommandLine: ownership.redis.commandLine };

test('Windows native executable slash forms identify a still alive owned Redis', () => {
  const predicate = process.env.DAY137_OLD_WINDOWS_PROCESS_PREDICATE === '1'
    ? rows => rows.filter(p => p.CommandLine.includes('d137-final-provider-20261006-r24')
      || (p.ProcessId === ownership.redis.pid && p.ExecutablePath === ownership.redis.executable.replaceAll('\\', '/')))
    : rows => findOwnedProcesses(rows, ownership);
  assert.equal(predicate([liveRedisFixture]).length, 1);
  assert.equal(findOwnedProcesses([{ ...liveRedisFixture, ExecutablePath: ownership.redis.executable.replaceAll('\\', '/').toUpperCase() }], ownership).length, 1);
});

test('PID reuse requires independently observed different start time; unknown identity fails closed', () => {
  assert.deepEqual(findOwnedProcesses([{ ...liveRedisFixture, CreationDate: '2026-10-06T10:00:00.000Z' }], ownership), []);
  assert.throws(() => findOwnedProcesses([{ ...liveRedisFixture, CreationDate: 'unknown' }], ownership), /PROCESS_START_TIME_UNVERIFIED/);
  assert.throws(() => findOwnedProcesses([{ ...liveRedisFixture, ExecutablePath: 'D:/unrelated/redis-server.exe' }], ownership), /REDIS_EXECUTABLE_IDENTITY/);
  assert.throws(() => findOwnedProcesses([{ ...liveRedisFixture, CommandLine: 'redis-server --port 1111' }], ownership), /REDIS_COMMAND_IDENTITY/);
});

for (const [name, mutate] of [
  ['different owner', a => a[0].authIds[0] = 'outsider'],
  ['Auth still present', a => a[1].auth[0].remaining = 1],
  ['false readback', a => a[2].at(-1).status = 200],
  ['SQL row remains', a => a[3].sqlAfter.users.count = 1],
  ['owned process remains', a => a[5].ownedProcesses.push({ pid: 32144 })],
  ['port occupied', a => a[5].ports.push({ port: 55449 })],
  ['object write omitted from cleanup', a => a[0].objectPaths.push({ key: 'unremoved' })],
  ['lane writer remains', a => a[5].activeWriters.push({ pid: 1000 })],
]) test('cleanup rejects ' + name, () => {
  const args = cleanupArgs(); mutate(args); assert.throws(() => validateOwnedCleanup(...args));
});

test('disposition remains BLOCKED even with cleanup PASS; rejects acceptance shortcuts', () => {
  const disposition = { decision: 'BLOCKED', runStatus: 'STOPPED_TEST_DEFECT', canonicalAccepted: 305,
    canonicalBindingsAdded: 0, fullDay137Acceptance: false, newRequestsAllowed: false, nextDayStarted: false,
    counts: { passed: 6, failed: 1, notRun: 8, required: 15 } };
  assert.equal(validateNoPromotion(disposition), true);
  for (const update of [{ decision: 'PASS' }, { canonicalBindingsAdded: 6 }, { canonicalAccepted: 311 },
    { newRequestsAllowed: true }, { nextDayStarted: true }, { fullDay137Acceptance: true }]) {
    assert.throws(() => validateNoPromotion({ ...disposition, ...update }));
  }
});
