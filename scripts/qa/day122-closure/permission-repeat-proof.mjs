import assert from 'node:assert/strict';

function readLocationFlags(dump, app) {
  const packages = [...dump.matchAll(/^  Package \[([^\]]+)\]/gm)];
  assert(packages.length === 1 && packages[0][1] === app, 'Location permission package mismatch');
  const block = dump.slice(packages[0].index).match(/^    User 0: [^\r\n]*\binstalled=true\b[^\r\n]*\r?\n([\s\S]*?)(?=^ {0,4}\S|(?![\s\S]))/m);
  assert(block, 'Installed Android User 0 missing');
  const uid = dump.slice(packages[0].index, packages[0].index + block.index).match(/^    appId=(\d+)\r?$/m)?.[1];
  assert(uid, 'Package appId missing');
  const flags = ['FINE', 'COARSE'].map(kind => {
    const rx = new RegExp('^        android\\.permission\\.ACCESS_' + kind +
      '_LOCATION: granted=false, flags=\\[([^\\]\\r\\n]*)\\][ \\t]*\\r?$', 'gm');
    const rows = [...block[1].matchAll(rx)];
    assert.equal(rows.length, 1, 'Unique ungranted Android ' + kind + ' row required');
    return rows[0][1].split(/[|\s]+/);
  });
  return {uid, flags};
}

const ANDROID_DENIAL_DECISIONS = [6, 7, 2]; // USER_DENIED, USER_DENIED_WITH_PREJUDICE, IGNORED_USER_FIXED

function assertAndroidDecisions(lines, sequence, starts, uid, app) {
  const nativeRequestIds = [];
  for (const [index, expected] of ANDROID_DENIAL_DECISIONS.entries()) {
    const from = lines.indexOf(sequence[index * 2].line);
    const to = lines.indexOf(sequence[index * 2 + 1].line);
    assert(from >= 0 && from < starts[index].index && starts[index].index < to,
      'Android decision start not in the matching Flutter request interval');
    const rows = lines.slice(starts[index].index + 1,to).flatMap(line => {
      const row = line.match(/\bGrantPermissionsViewModel: Permission grant result requestId=(-?\d+) callingUid=(\d+) callingPackage=([\w.]+) permission=android\.permission\.ACCESS_(FINE|COARSE)_LOCATION isImplicit=false result=(\d+)\b/);
      return row && row[2] === uid && row[3] === app ? [row] : [];
    });
    assert.equal(rows.length, 2, 'Expected two Android decision rows in each request interval');
    assert.deepEqual(rows.map(row => row[4]).sort(), ['COARSE','FINE']);
    assert(rows.every(row => Number(row[5]) === expected), 'Unexpected Android decision code');
    assert.equal(rows[0][1], rows[1][1], 'Fine/Coarse native request ID mismatch');
    nativeRequestIds.push(rows[0][1]);
  }
  assert.equal(new Set(nativeRequestIds).size, 3, 'Native request IDs must be unique');
  return ANDROID_DENIAL_DECISIONS.slice();
}

export function validateRepeatedDenial({app, controller, permissionDumps, logs, appEvents, requireAndroidDecisions=false}) {
  assert.equal(permissionDumps.length, 4);
  const snapshots = permissionDumps.map(dump => readLocationFlags(dump, app));
  const {uid} = snapshots[0];
  for (const [index, snapshot] of snapshots.entries()) {
    assert.equal(snapshot.uid, uid, 'Package UID drift');
    for (const flags of snapshot.flags) {
      assert.equal(flags.includes('USER_SET'), index >= 1, 'Unexpected USER_SET transition');
      assert.equal(flags.includes('USER_FIXED'), index >= 2, 'Unexpected USER_FIXED transition');
    }
  }
  const lines = logs.split(/\r?\n/);
  const controllerStarts = lines.map((line,index) => ({line,index})).filter(({line}) =>
    /ActivityTaskManager:\s+START u0\b.*\bact=android\.content\.pm\.action\.REQUEST_PERMISSIONS\b/.test(line) &&
    new RegExp('\\bfrom uid ' + uid + '\\b').test(line));
  assert.equal(controllerStarts.length, requireAndroidDecisions ? 3 : 2, 'Unexpected controller start count for app UID');
  assert(controllerStarts.every(({line}) =>
    line.includes(' cmp=' + controller + '/') && line.includes('.GrantPermissionsActivity ') &&
    /\bresult code=0$/.test(line)), 'Unexpected Android permission activity');
  const events = appEvents.map(line => {
    const event = line.match(/\bD122_PERMISSION_(PHASE|ERROR|CONFIRMED) (\{.*\})$/);
    assert(event, 'Unexpected app event');
    return {type:event[1], data:JSON.parse(event[2]), line};
  });
  const confirmations = events.filter(e => e.type === 'CONFIRMED');
  assert.deepEqual(confirmations.map(e => e.data), [{latitude:10.7769, longitude:106.7009}]);
  assert.equal(events.at(-1)?.type, 'CONFIRMED', 'Confirm must follow the permission requests');
  const sequence = events.filter(e => e.type !== 'CONFIRMED' && !(e.type === 'PHASE' && e.data.phase === 'awaitingPermission'));
  assert.equal(sequence.length, 6, 'Expected three sequential denied requests');
  const ids = [];
  for (let i = 0; i < sequence.length; i += 2) {
    const [start, end] = sequence.slice(i, i + 2);
    assert(start.type === 'PHASE' && start.data.phase === 'checkingService' && Number.isInteger(start.data.request));
    assert(end.type === 'ERROR' && end.data.kind === 'permissionDenied' && end.data.request === start.data.request);
    ids.push(start.data.request);
  }
  assert.equal(new Set(ids).size, 3, 'Request IDs must be unique');
  const proof = {controllerStarts:controllerStarts.length, requestIds:ids};
  if (requireAndroidDecisions) proof.androidDecisionCodes = assertAndroidDecisions(lines,sequence,controllerStarts,uid,app);
  return proof;
}
