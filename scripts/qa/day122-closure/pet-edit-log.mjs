import assert from 'node:assert/strict';
import {setTimeout as pause} from 'node:timers/promises';

const epochLine = /^\s*(\d+\.\d+)\s+(\d+)\s+\d+\s+([VDIWEF])\s+([^:]+):\s*(.*)$/u;
const fault = /FATAL EXCEPTION|ANR in |\bam_anr\b|Fatal signal|Unhandled Exception|MissingPluginException|PlatformException|Lost \d+ log messages/iu;

export async function awaitLogStream({read, running, timeoutMs = 5000,
  now = () => performance.now(), delay = pause}) {
  const deadline = now() + timeoutMs;
  while (running() && now() < deadline) {
    if (read().split(/\r?\n/u).some(line => epochLine.test(line))) return;
    await delay(Math.min(100, Math.max(1, deadline - now())));
  }
  throw Error('No device log record before marker dispatch');
}

export function markerMatches(raw, phase, run) {
  return raw.split(/\r?\n/u).filter(line => {
    const parts = line.match(epochLine);
    return parts?.[4].trim() === 'D122_PET_EDIT' && parts[5] === phase + '_' + run;
  });
}

export function inspectProbeLog(raw, run, packets) {
  const rows = raw.split(/\r?\n/u).flatMap((line, index) => {
    const parts = line.match(epochLine);
    if (!parts) return [];
    return [{line: index + 1, epoch_ms: Math.round(Number(parts[1]) * 1000),
      pid: Number(parts[2]), level: parts[3], tag: parts[4].trim(), message: parts[5]}];
  });
  const markers = phase => rows.filter(row => row.tag === 'D122_PET_EDIT' && row.message === phase + '_' + run);
  const [begin, end] = [markers('BEGIN'), markers('END')];
  assert(begin.length === 1 && end.length === 1, 'Expected exactly one BEGIN and END for this run');
  const [start, finish] = [begin[0], end[0]];
  assert(start.line < finish.line && start.epoch_ms < finish.epoch_ms, 'Inverted diagnostic interval');
  for (const packet of packets) {
    const at = Date.parse(packet.at);
    assert(packet.run === run && at >= start.epoch_ms && at <= finish.epoch_ms,
      'Packet is outside its device log interval');
  }
  const interval = rows.filter(row => row.line >= start.line && row.line <= finish.line);
  const critical = interval.filter(row => row.level === 'F' || fault.test(row.tag + ' ' + row.message));
  const flutterTests = interval.filter(row => row.tag === 'flutter' &&
    /EXCEPTION CAUGHT BY FLUTTER TEST FRAMEWORK|^The following TestFailure|Some tests failed/u.test(row.message));
  return {start, finish, lines: interval.length, critical, flutter_tests: flutterTests};
}

// A failed widget can make flutter drive uninstall the app. The later bridge
// error must be retained, but the Flutter failure remains the primary cause.
export function probeFailure({driverOutput, hostFailure, exitCode}) {
  const line = driverOutput.split(/\r?\n/u).find(text => /The following (TestFailure|[A-Za-z]+Error) was thrown running a test/u.test(text));
  if (exitCode !== 0 && line) {
    const detail = driverOutput.split(/\r?\n/u).find(text => /\bExpected:/u.test(text));
    return {primary: [line.trim(), detail?.trim()].filter(Boolean).join(' | '), secondary: hostFailure};
  }
  return {primary: hostFailure, secondary: null};
}
