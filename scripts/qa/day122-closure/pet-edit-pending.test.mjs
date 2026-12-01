import assert from 'node:assert/strict';
import test from 'node:test';
import {collectCheckpoints} from './process-lifecycle.mjs';
import {pendingPath, readPetEditPending} from './pet-edit-pending.mjs';

const read = process.env.D122_PET_PENDING_LEGACY === '1' ? fn => JSON.parse(fn()) : readPetEditPending;
const error = (stderr, status = 1, stdout = '') => Object.assign(new Error(stderr), {stderr, status, stdout});

test('an absent request between ACK and next atomic publication is not fatal', async () => {
  const queue = [JSON.stringify({sequence: 1}), error(`cat: ${pendingPath}: No such file or directory`),
    JSON.stringify({sequence: 2})];
  const seen = [];
  const count = await collectCheckpoints({expected: 2, closed: () => false, deadline: 100,
    now: () => 0, sleep: async () => {},
    read: () => read(() => {const item = queue.shift(); if (item instanceof Error) throw item; return item;}),
    accept: packet => {seen.push(packet.sequence); return true;}});
  assert.equal(count, 2);
  assert.deepEqual(seen, [1, 2]);
});

test('do not swallow permission, unknown package, wrong path, transport or malformed payloads', () => {
  for (const failure of [error(`cat: ${pendingPath}: Permission denied`), error('run-as: unknown package'),
    error('cat: other.json: No such file or directory'), error('error: device offline'),
    error(`cat: ${pendingPath}: No such file or directory`, 2),
    error(`cat: ${pendingPath}: No such file or directory`, 1, 'partial')]) {
    assert.throws(() => read(() => {throw failure;}), candidate => candidate === failure);
  }
  assert.throws(() => readPetEditPending(() => '{'));
  assert.throws(() => readPetEditPending(() => 'null'));
});
