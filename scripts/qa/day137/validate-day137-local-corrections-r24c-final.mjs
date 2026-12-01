import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';

const root = path.resolve(import.meta.dirname, '../../..');
const relative = 'output-evidence/security/day137/d137-local-corrections-20261006-r24c-final';
const out = path.join(root, relative);
fs.mkdirSync(out, { recursive: false });
const ref = file => {
  const bytes = fs.readFileSync(path.join(root, file));
  return { path: file, bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') };
};
const save = (name, data) => fs.writeFileSync(path.join(out, name), data, { flag: 'wx' });
const source = JSON.parse(fs.readFileSync(path.join(root, 'output-evidence/security/day137/d137-completion-20261005-r13/source-manifest.json'), 'utf8'));
const check = () => source.files.forEach(reference => assert.deepEqual(ref(reference.path), reference));
check();
const specs = [
  { name: 'local65', args: ['--test', 'scripts/qa/day137/day137-provider-timestamp-integration-r24c.test.mjs',
    'scripts/qa/day137/close-day137-provider-partial-r24c.test.mjs', 'scripts/qa/day137/day137-sql-timestamp-r24c.test.mjs'] },
  { name: 'typescript-noemit', args: ['backend/node_modules/typescript/bin/tsc', '--noEmit', '--allowJs', '--checkJs', 'false',
    '--esModuleInterop', '--target', 'ES2022', '--module', 'commonjs', '--moduleResolution', 'node', '--skipLibCheck',
    'backend/scripts/day137-final-provider-proof-r24c.ts'] },
  { name: 'corrected-runner-parser', exe: 'C:/Users/duongnx/.cache/codex-runtimes/codex-primary-runtime/dependencies/native/powershell/pwsh.exe',
    args: ['-NoProfile', '-Command', "$e=$null;$t=$null;[void][System.Management.Automation.Language.Parser]::ParseFile('D:/My Playground/PawMate/scripts/qa/day137/Invoke-Day137FinalProvider-r24b.ps1',[ref]$t,[ref]$e);if($e.Count){$e|Select-Object Message;exit 1};Write-Output 'POWERSHELL_PARSE_ERRORS=0'"] },
];
const commands = [];
for (const spec of specs) {
  const startedAt = new Date().toISOString();
  const result = spawnSync(spec.exe ?? process.execPath, spec.args, { cwd: root, encoding: 'utf8', timeout: 60000,
    env: { ...process.env, TZ: 'Asia/Bangkok' }, maxBuffer: 4 * 1024 * 1024, windowsHide: true });
  save(spec.name + '.stdout.log', result.stdout ?? '');
  save(spec.name + '.stderr.log', result.stderr ?? '');
  const command = { ...spec, exe: spec.exe ?? process.execPath, startedAt, endedAt: new Date().toISOString(),
    exitCode: result.status, signal: result.signal, processError: result.error?.message,
    stdout: ref(relative + '/' + spec.name + '.stdout.log'), stderr: ref(relative + '/' + spec.name + '.stderr.log') };
  commands.push(command);
  save(spec.name + '.command.json', JSON.stringify(command, null, 2) + '\n');
  assert.equal(result.status, 0, spec.name + '_EXIT');
  if (spec.name === 'local65') assert(/pass 65\r?\n.*fail 0/u.test(result.stdout));
}
check();
const prepared = ['backend/scripts/day137-final-provider-proof-r24c.ts',
  'scripts/qa/day137/day137-final-provider-oracle-r24c.mjs', 'scripts/qa/day137/day137-provider-timestamp-integration-r24c.test.mjs',
  'scripts/qa/day137/day137-sql-timestamp-r24c.mjs', 'scripts/qa/day137/day137-sql-timestamp-r24c.test.mjs',
  'scripts/qa/day137/close-day137-provider-partial-r24c.mjs', 'scripts/qa/day137/close-day137-provider-partial-r24c.test.mjs',
  'scripts/qa/day137/validate-day137-local-corrections-r24c-final.mjs'].map(ref);
save('validation.json', JSON.stringify({ schemaVersion: 1, generatedAt: new Date().toISOString(),
  verdict: 'PASS_LOCAL_CORRECTIONS_ONLY', sourceFingerprint: source.sourceFingerprint, sourceFilesVerified: source.files.length,
  commands, prepared, tests: { passed: 65, failed: 0, skipped: 0 },
  providerRerun: false, timestampContextOnDevice: 'NOT_RUN', cloudCalls: 0, runtimeApiCalls: 0,
  canonicalBindingsAdded: 0, fullDay137Acceptance: false,
  status: 'newproducer/oracle local-validated; not wired into an approved fresh provider contract or full closer' }, null, 2) + '\n');
console.log(JSON.stringify({ commands: commands.length, tests: 65, sourceFiles: source.files.length,
  sourceUnchanged: true, providerRerun: false, fullDay137Acceptance: false }));
