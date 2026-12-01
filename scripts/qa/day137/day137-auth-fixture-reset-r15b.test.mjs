import test from 'node:test';
import assert from 'node:assert/strict';
import { restoreSessionFixture } from './day137-auth-fixture-reset-r15b.mjs';
const fixture = { key: 'auth:session:owned', value: JSON.stringify({ id: 'owned', userId: 'caller', createdAt: '2026-10-05T04:00:00Z', expiresAt: '2026-10-05T05:00:00Z' }) };
const now = Date.parse('2026-10-05T04:20:00Z');
const fake = () => { const calls = []; return { calls, set: async (...args) => calls.push(['set', ...args]), zadd: async (...args) => calls.push(['zadd', ...args]), pexpire: async (...args) => calls.push(['pexpire', ...args]) }; };
const check = r => { assert.equal(r.calls.length, 3); assert.deepEqual(r.calls[1], ['zadd', 'auth:user-sessions:caller', Date.parse('2026-10-05T04:00:00Z'), 'owned']); assert.deepEqual(r.calls[2], ['pexpire', 'auth:user-sessions:caller', 2400000]); };
test('old record-only reset is RED, complete session+user index reset GREEN', async () => {
  const old = fake(); await old.set(fixture.key, fixture.value, 'EX', 30 * 86400); assert.throws(() => check(old));
  const next = fake(); await restoreSessionFixture(next, fixture, now); check(next); assert.equal(next.calls[0][3], 'PX'); assert.equal(next.calls[0][4], 2400000);
});
test('reject stale expiry or incorrect session key before writing', async () => {
  const r = fake(); await assert.rejects(restoreSessionFixture(r, fixture, now + 86400000)); await assert.rejects(restoreSessionFixture(r, { ...fixture, key: 'foreign' }, now)); assert.equal(r.calls.length, 0);
});
