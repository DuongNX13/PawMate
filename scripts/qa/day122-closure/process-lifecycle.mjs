import assert from 'node:assert/strict';

// Flutter drive may remove the app immediately after the final ACK. Once the
// expected packets are accepted, wait for the driver's terminal result instead
// of reading run-as from an app which is legitimately being uninstalled.
export async function collectCheckpoints({expected, closed, deadline, read, accept,
  now = Date.now, sleep = ms => new Promise(resolve => setTimeout(resolve, ms))}) {
  let accepted = 0;
  while (!closed() && now() < deadline && accepted < expected) {
    const packet = await read();
    if (packet && await accept(packet, accepted)) accepted++;
    else await sleep(100);
  }
  return accepted;
}

// A successful identity check followed by taskkill can race natural process
// exit. Only a fresh absence observation may resolve that race. PID reuse or a
// still-live process remains an error, and no unrelated process is terminated.
export function stopOwnedProcess({owner, closed, lookup, terminate}) {
  assert(owner, 'Missing original process ownership');
  if (closed()) return {already_closed:true};
  const current = lookup();
  if (!current) return {already_absent:true, pid:owner.pid};
  assert.deepEqual(current, owner, 'PID identity changed; do not terminate');
  try {
    terminate();
    return {termination_requested:true, pid:owner.pid, ownership_verified:true};
  } catch (error) {
    const after = lookup();
    if (!after) return {exited_during_termination:true, pid:owner.pid,
      ownership_verified:true, termination_error:String(error.message ?? error)};
    throw error;
  }
}

export async function finishWritable(stream) {
  if (stream.errored) throw stream.errored;
  if (stream.writableFinished) return {already_finished:true};
  await new Promise((resolve, reject) => {
    stream.once('error', reject);
    stream.end(error => {
      stream.removeListener('error', reject);
      if (error) reject(error); else resolve();
    });
  });
  return {flushed:true};
}
