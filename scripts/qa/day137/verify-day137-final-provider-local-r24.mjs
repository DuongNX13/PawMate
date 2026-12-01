import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';

const root = path.resolve(import.meta.dirname, '../../..');
const mode = process.argv[2]; assert(['red-sdk', 'green', 'red-native', 'red-dto', 'green-fixed'].includes(mode));
const out = path.join(root, 'output-evidence/security/day137/d137-final-provider-preparation-20261006-r24');
fs.mkdirSync(out, { recursive: true });
const source = JSON.parse(fs.readFileSync(path.join(root, 'output-evidence/security/day137/d137-completion-20261005-r13/source-manifest.json'), 'utf8'));
const ref = p => { const b = fs.readFileSync(p); return { path: path.relative(root, p).replaceAll('\\', '/'), bytes: b.length, sha256: createHash('sha256').update(b).digest('hex') }; };
source.files.forEach(f => assert.deepEqual(ref(path.join(root, f.path)), f));
const commands = [];
function run(name, exe, args, expected) {
  const stdout = path.join(out, name + '.stdout.log'), stderr = path.join(out, name + '.stderr.log');
  assert(!fs.existsSync(stdout) && !fs.existsSync(stderr), 'IMMUTABLE_COMMAND_EVIDENCE');
  const start = new Date().toISOString(); const r = spawnSync(exe, args, { cwd: root, encoding: 'utf8', timeout: 120000 });
  fs.writeFileSync(stdout, r.stdout ?? '', { flag: 'wx' }); fs.writeFileSync(stderr, r.stderr ?? '', { flag: 'wx' });
  commands.push({ name, exe, args, startedAt: start, endedAt: new Date().toISOString(), exitCode: r.status, stdout: ref(stdout), stderr: ref(stderr), error: r.error?.message });
  assert.equal(r.status, expected, name); return r;
}
if (mode === 'red-sdk') {
  run('sdk-counterfactual-red', process.execPath, ['--test', 'scripts/qa/day137/day137-final-provider-sdk-r24.test.mjs'], 1);
} else if (mode === 'red-native') {
  run('native-contract-red', process.execPath, ['--test', 'scripts/qa/day137/day137-native-complete-contract-r24.test.mjs'], 1);
} else if (mode === 'red-dto') {
  run('dto-mutations-red', process.execPath, ['--test', 'scripts/qa/day137/day137-final-provider-oracle-r24.test.mjs'], 1);
} else {
  const prefix = mode === 'green-fixed' ? 'fixed-' : '';
  const tests = ['scripts/qa/day137/day137-final-provider-oracle-r24.test.mjs', 'scripts/qa/day137/day137-final-provider-closure-r24.test.mjs', 'scripts/qa/day137/day137-final-provider-sdk-r24.test.mjs'];
  if (mode === 'green-fixed') tests.push('scripts/qa/day137/day137-native-complete-contract-r24.test.mjs');
  run(prefix + 'focused-green', process.execPath, ['--test', ...tests], 0);
  run(prefix + 'typescript-noemit', process.execPath, ['backend/node_modules/typescript/bin/tsc', '--noEmit', '--allowJs', '--checkJs', 'false', '--esModuleInterop', '--target', 'ES2022', '--module', 'commonjs', '--moduleResolution', 'node', '--skipLibCheck', 'backend/scripts/day137-final-provider-proof-r24.ts'], 0);
  const shell = 'C:/Users/duongnx/.cache/codex-runtimes/codex-primary-runtime/dependencies/native/powershell/pwsh.exe';
  const parser = "$e=$null;$t=$null;[void][System.Management.Automation.Language.Parser]::ParseFile('D:/My Playground/PawMate/scripts/qa/day137/Invoke-Day137FinalProvider-r24.ps1',[ref]$t,[ref]$e);if($e.Count){$e|Select-Object Message;exit 1};Write-Output 'POWERSHELL_PARSE_ERRORS=0'";
  run(prefix + 'powershell-parser', shell, ['-NoProfile', '-Command', parser], 0);
}
source.files.forEach(f => assert.deepEqual(ref(path.join(root, f.path)), f));
fs.writeFileSync(path.join(out, mode + '-validation.json'), JSON.stringify({ schemaVersion: 1, mode, sourceFingerprint: source.sourceFingerprint, sourceFilesVerified: source.files.length, commands, remoteCalls: 0, runtimeApiCalls: 0, productionChanges: 0, acceptanceBindingsAdded: 0, fullDay137Acceptance: false }, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify({ mode, commands: commands.map(c => ({ name: c.name, exitCode: c.exitCode })), remoteCalls: 0, fullDay137Acceptance: false }));
