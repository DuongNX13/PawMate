import test from 'node:test';
import assert from 'node:assert/strict';
import {Writable} from 'node:stream';
import {collectCheckpoints, stopOwnedProcess, finishWritable} from './process-lifecycle.mjs';

test('three ACKs stop polling before Flutter uninstalls QA app', async () => {
  let reads = 0;
  const implementation = process.env.D122_MUTATE_POST_ACK === '1' ? async options => {
    // Restore the r5 defect: driver still alive but package already removed.
    while (!options.closed()) await options.read();
  } : collectCheckpoints;
  const count = await implementation({expected:3, closed:() => false, deadline:100,
    now:() => 0, read:() => {
      if (++reads > 3) throw Error('run-as: app removed after successful final ACK');
      return {sequence:reads};
    }, accept:() => true});
  assert.equal(count, 3); assert.equal(reads, 3);
});
test('missing checkpoint is not a complete run', async () => {
  const count = await collectCheckpoints({expected:3, closed:() => true,
    deadline:100, now:() => 0, read:() => {throw Error('must not read');}, accept:() => true});
  assert.equal(count, 0);
});
test('checkpoint failure before completion is preserved', async () => {
  await assert.rejects(() => collectCheckpoints({expected:3, closed:() => false,
    deadline:100, now:() => 0, read:() => {throw Error('real ADB failure');}, accept:() => true}), /real ADB failure/);
});
test('duplicate packet does not satisfy checkpoint count', async () => {
  let reads = 0;
  const count = await collectCheckpoints({expected:3, closed:() => reads === 4,
    deadline:100, now:() => 0, read:() => ++reads, accept:value => value !== 2, sleep:async () => {}});
  assert.equal(count, 3); assert.equal(reads, 4);
});
const owner = {pid:10580, started:'fixture', executable:'cmd.exe', command:'owned QA'};
test('taskkill race is resolved only by fresh PID absence', () => {
  let lookups = 0;
  const implementation = process.env.D122_MUTATE_EXIT_RACE === '1' ? options => options.terminate() : stopOwnedProcess;
  const result = implementation({owner, closed:() => false,
    lookup:() => ++lookups === 1 ? owner : null,
    terminate:() => {throw Error('taskkill: process 10580 not found');}});
  assert.equal(result.exited_during_termination, true); assert.equal(lookups, 2);
});
test('live process termination error must fail cleanup', () => {
  assert.throws(() => stopOwnedProcess({owner, closed:() => false, lookup:() => owner,
    terminate:() => {throw Error('access denied');}}), /access denied/);
});
test('reused PID is never terminated', () => {
  let killed = false;
  assert.throws(() => stopOwnedProcess({owner, closed:() => false,
    lookup:() => ({...owner, started:'different'}), terminate:() => {killed = true;}}), /identity changed/);
  assert.equal(killed, false);
});
test('missing ownership cannot be converted to cleanup PASS', () => {
  assert.throws(() => stopOwnedProcess({owner:null, closed:() => true}), /ownership/);
});
test('already finished stream is not ended twice', async () => {
  const stream = new Writable({write(chunk, encoding, callback) {callback();}});
  await finishWritable(stream);
  assert.deepEqual(await finishWritable(stream), {already_finished:true});
});
test('stream write error cannot be returned as a successful flush', async () => {
  const stream = new Writable({write(chunk, encoding, callback) {callback();},
    final(callback) {callback(Error('disk full'));}});
  await assert.rejects(() => finishWritable(stream), /disk full/);
});
