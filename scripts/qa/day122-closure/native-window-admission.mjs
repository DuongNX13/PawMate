import assert from 'node:assert/strict';
import fs from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const validId = n => Number.isSafeInteger(n) && n > 0;
const denied = reason => ({ status:'HOST_WINDOW_NOT_PROVEN', reason,
  operator_contact_proven:false, talkback_acceptance:false });

export function classifyNativeWindow(evidence) {
  if (!validId(evidence.host_session) ||
      !evidence.explorer_sessions.includes(evidence.host_session)) return denied('Host has no matching desktop shell session');
  const [candidate] = evidence.qemu;
  if (evidence.qemu.length !== 1 || !validId(candidate?.pid) || !validId(evidence.launcher_pid) ||
      candidate.parent_pid !== evidence.launcher_pid || candidate.command_bound !== true) {
    return denied('No unique owned emulator child');
  }
  const ports = evidence.port_owners;
  if (ports.length < 2 || new Set(ports.map(row => row.LocalPort)).size !== 2 ||
      !ports.every(row => [5556,5557].includes(row.LocalPort) && row.OwningProcess === candidate.pid)) {
    return denied('Both listeners must belong to the emulator child');
  }
  if (candidate.session !== evidence.host_session || candidate.title_matches !== true ||
      !validId(candidate.window_handle)) return denied('Exact window not observed in the host session');
  return { status:'HOST_WINDOW_ADMITTED', pid:candidate.pid, host_session:evidence.host_session,
    window_handle:candidate.window_handle, operator_contact_proven:false, talkback_acceptance:false };
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  assert.equal(process.argv.length,2);
  const result = classifyNativeWindow(JSON.parse(fs.readFileSync(0,'utf8')));
  console.log(JSON.stringify(result));
  if (result.status !== 'HOST_WINDOW_ADMITTED') process.exitCode = 2;
}
