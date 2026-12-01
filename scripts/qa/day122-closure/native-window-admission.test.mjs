import assert from 'node:assert/strict';
import test from 'node:test';
import { classifyNativeWindow } from './native-window-admission.mjs';

const evidence = () => ({
  host_session: 1, explorer_sessions: [1], launcher_pid: 110,
  port_owners: [{ LocalPort: 5556, OwningProcess: 120 }, { LocalPort: 5557, OwningProcess: 120 }],
  qemu: [{ pid: 120, parent_pid: 110, session: 1, command_bound: true,
    window_handle: 2733058, title_matches: true }],
});

test('admits only an owned native window in the interactive host session', () => {
  const result = classifyNativeWindow(evidence());
  assert.equal(result.status, 'HOST_WINDOW_ADMITTED');
  assert.equal(result.pid, 120);
  assert.equal(result.operator_contact_proven, false);
  assert.equal(result.talkback_acceptance, false);
});

test('refuses a title/port match without a live window handle', () => {
  const sample = evidence();
  sample.qemu[0].window_handle = 0;
  assert.equal(classifyNativeWindow(sample).status, 'HOST_WINDOW_NOT_PROVEN');
});

test('refuses the wrong host session, duplicate window, and unrelated listener', () => {
  const wrongSession = evidence();
  wrongSession.qemu[0].session = 0;
  const duplicate = evidence();
  duplicate.qemu.push({ ...duplicate.qemu[0] });
  const wrongPort = evidence();
  wrongPort.port_owners[1].OwningProcess = 121;
  const missingPort = evidence();
  missingPort.port_owners.pop();
  for (const sample of [wrongSession, duplicate, wrongPort, missingPort]) {
    assert.equal(classifyNativeWindow(sample).status, 'HOST_WINDOW_NOT_PROVEN');
  }
});
