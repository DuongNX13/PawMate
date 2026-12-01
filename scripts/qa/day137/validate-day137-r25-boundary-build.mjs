import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { artifact, verifyReference } from './day137-provider-budget-r25.mjs';

const root = path.resolve(import.meta.dirname, '../../..');
const rel = 'output-evidence/security/day137/d137-boundary-build-20261006-r25', out = path.join(root, rel);
assert(!fs.existsSync(out)); fs.mkdirSync(out);
const commands = [];
function run(id, exe, args, expectedExit = 0) {
  const startedAt = new Date().toISOString();
  const r = spawnSync(exe, args, { cwd: root, encoding: 'utf8', timeout: 90000 });
  fs.writeFileSync(path.join(out, id + '.stdout.log'), r.stdout ?? '', { flag: 'wx' });
  fs.writeFileSync(path.join(out, id + '.stderr.log'), r.stderr ?? '', { flag: 'wx' });
  const row = { id, exe, args, cwd: root, startedAt, endedAt: new Date().toISOString(),
    exit: r.status, expectedExit, signal: r.signal, error: r.error?.message ?? null };
  commands.push(row); fs.writeFileSync(path.join(out, id + '.command.json'), JSON.stringify(row, null, 2) + '\n', { flag: 'wx' });
  assert.equal(r.error, undefined); assert.equal(r.status, expectedExit, id);
  return r;
}
const shell = 'C:/Users/duongnx/.cache/codex-runtimes/codex-primary-runtime/dependencies/native/powershell/pwsh.exe';
run('runner-parser', shell, ['-NoProfile', '-Command', "$t=$null;$e=$null;[void][System.Management.Automation.Language.Parser]::ParseFile('D:/My Playground/PawMate/scripts/qa/day137/Invoke-Day137FinalProvider-r25.ps1',[ref]$t,[ref]$e);if($e.Count){$e|Select-Object Message;exit 1};'PASS_POWERSHELL_PARSE'"]);
const controls = 'output-evidence/security/day137/d137-final-provider-controls-20261006-r25-prepared';
const blocked = run('pending-preflight', shell, ['-NoProfile', '-File',
  path.join(root, 'scripts/qa/day137/Invoke-Day137FinalProvider-r25.ps1'),
  '-RunId', 'd137-final-provider-ready-20261006-r25', '-EnvelopePath', path.join(root, controls, 'contract.json'), '-PreflightOnly'], 1);
assert((blocked.stdout + blocked.stderr).includes('FRESH_AUTHORITY_REQUIRED'), 'EXPECTED_FAIL_CLOSED_REASON');
assert.equal(fs.existsSync(path.join(root, controls, 'request-budget.json')), false);
assert.equal(fs.existsSync(path.join(root, 'output-evidence/security/day137/d137-final-provider-ready-20261006-r25')), false);
run('production-compile', process.execPath, ['backend/node_modules/typescript/bin/tsc', '-p', 'backend/tsconfig.json', '--outDir', path.join(out, 'compiled')]);
assert(fs.existsSync(path.join(out, 'compiled/index.js')), 'COMPILED_ENTRYPOINT_REQUIRED');
const sourceRef = artifact(root, 'output-evidence/security/day137/d137-completion-20261005-r13/source-manifest.json');
const source = JSON.parse(fs.readFileSync(path.join(root, sourceRef.path), 'utf8'));
source.files.forEach(ref => verifyReference(root, ref));
run('state-reconciliation', process.execPath, ['scripts/qa/day137/reconcile-day137-states-r25.mjs', '--verify']);
fs.writeFileSync(path.join(out, 'validation.json'), JSON.stringify({ verdict: 'PASS_BUILD_AND_FAIL_CLOSED_PREFLIGHT_ONLY',
  commands, productionCompileExit: 0, output: rel + '/compiled/index.js',
  sourceManifest: sourceRef, sourceFilesUnchanged: source.files.length,
  pendingAuthorityBlocked: true, budgetNotStarted: true, providerRuntimeNotCreated: true,
  cloudCalls: 0, servicesStarted: 0, fullDay137Acceptance: false,
  limits: 'This is a fresh isolated TypeScript artifact build using repository tsconfig, not app runtime/provider/security acceptance; npm prebuild dist cleanup deliberately not run.' }, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify({ compileExit: 0, pendingBlockedExit: 1, parserExit: 0,
  sourceUnchanged: source.files.length, fullDay137Acceptance: false }));
