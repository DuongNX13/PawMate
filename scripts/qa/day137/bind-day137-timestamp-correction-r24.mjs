import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
const root = path.resolve(import.meta.dirname, '../../..');
const control = 'output-evidence/security/day137/d137-final-provider-controls-20261006-r24-authorized';
const ref = p => { const b = fs.readFileSync(path.join(root, p)); return { path: p, bytes: b.length, sha256: createHash('sha256').update(b).digest('hex') }; };
const read = p => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'));
const b = read(control + '/request-budget.json'), c = read(control + '/contract.json');
assert.equal(b.total, 0); assert.equal(b.deadlineMs, Date.parse(b.startedAt) + 3600000); assert(Date.now() < b.deadlineMs - 600000);
const runnerPath = 'scripts/qa/day137/Invoke-Day137FinalProvider-r24b.ps1';
const oldRunnerPath = control + '/runner-before-timestamp-correction.ps1';
for (const r of c.refs) if (r.path !== runnerPath) assert.deepEqual(ref(r.path), r);
assert.deepEqual({ ...ref(oldRunnerPath), path: runnerPath }, c.refs.find(r => r.path === runnerPath));
const shell = 'C:/Users/duongnx/.cache/codex-runtimes/codex-primary-runtime/dependencies/native/powershell/pwsh.exe';
const budgetPath = path.join(root, control, 'request-budget.json').replaceAll('\\', '/');
const probe = `$raw=Get-Content -LiteralPath '${budgetPath}' -Raw -Encoding UTF8;$old=$raw|ConvertFrom-Json;$fixed=$raw|ConvertFrom-Json -DateKind String;[pscustomobject]@{version=$PSVersionTable.PSVersion.ToString();oldType=$old.startedAt.GetType().FullName;oldComputed=([DateTimeOffset]::Parse($old.startedAt).ToUnixTimeMilliseconds()+3600000);actual=$fixed.deadlineMs;fixedComputed=([DateTimeOffset]::Parse($fixed.startedAt).ToUnixTimeMilliseconds()+3600000)}|ConvertTo-Json -Compress`;
const p = JSON.parse(execFileSync(shell, ['-NoProfile', '-Command', probe], { encoding: 'utf8', timeout: 10000 }));
assert.equal(p.oldType, 'System.DateTime'); assert.notEqual(p.oldComputed, p.actual); assert.equal(p.fixedComputed, p.actual);
const write = (name, v) => fs.writeFileSync(path.join(root, control, name), JSON.stringify(v, null, 2) + '\n', { flag: 'wx' });
write('timestamp-red-green.json', { classification: 'TEST_DEFECT', failureClass: 'powershell_json_datetime_coercion',
  probe: p, redRejectsValidOriginalClock: true, greenAcceptsOriginalClock: true, correctionCyclesUsed: 1,
  originalStartedAt: b.startedAt, originalDeadlineMs: b.deadlineMs, clockReset: false,
  firstFailureStderr: ref('output-evidence/security/day137/d137-final-provider-r24-correction.stderr.log'),
  originalRunner: ref(oldRunnerPath), correctedRunner: ref(runnerPath) });
write('contract-before-timestamp-correction.json', c);
const updated = { ...c, refs: c.refs.map(r => r.path === runnerPath ? ref(runnerPath) : r),
  timestampCorrection: { evidence: ref(control + '/timestamp-red-green.json'), correctionCyclesUsed: 1, clockReset: false } };
updated.refs.push(updated.timestampCorrection.evidence);
fs.writeFileSync(path.join(root, control, 'contract.json'), JSON.stringify(updated, null, 2) + '\n');
console.log(JSON.stringify({ red: 'VALID_CLOCK_REJECTED', green: 'ORIGINAL_CLOCK_ACCEPTED', clockReset: false }));
