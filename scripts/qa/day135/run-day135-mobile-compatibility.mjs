import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const root = path.resolve(import.meta.dirname, '..', '..', '..');
const mobileRoot = path.join(root, 'mobile');
const evidenceRoot = path.resolve(
  process.argv[2] ??
    path.join(root, 'output-evidence/security/day135/closure-20260928-r2'),
);
fs.mkdirSync(evidenceRoot, { recursive: true });
const powershell = 'C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe';
const flutterWrapper = path.join(root, 'scripts/dev/pawmate-flutter.ps1');
const commands = [
  { id: 'mobile-analyze', args: ['analyze'] },
  {
    id: 'mobile-api-compatibility',
    args: [
      'test',
      'test/app/router/app_route_registry_test.dart',
      'test/app/router/app_feature_availability_day40_test.dart',
      'test/features/rescue/day104_rescue_sync_feature_flag_test.dart',
      'test/features/rescue/rescue_api_test.dart',
      'test/features/reminders/reminder_notification_provider_test.dart',
      'test/features/notifications/notification_center_screen_test.dart',
      'test/features/auth/auth_api_response_test.dart',
      'test/features/adoption/adoption_api_test.dart',
      'test/features/adoption/adoption_request_chat_api_test.dart',
    ],
  },
];

const outcomes = [];
for (const command of commands) {
  const commandArgs = [
    '-NoProfile',
    '-ExecutionPolicy',
    'Bypass',
    '-File',
    flutterWrapper,
    ...command.args,
  ];
  const startedAt = new Date().toISOString();
  const result = spawnSync(
    powershell,
    commandArgs,
    {
      cwd: mobileRoot,
      encoding: 'utf8',
      timeout: 15 * 60_000,
    },
  );
  const stdout = result.stdout ?? '';
  const stderr = result.stderr ?? '';
  fs.writeFileSync(path.join(evidenceRoot, `${command.id}.stdout.log`), stdout);
  fs.writeFileSync(path.join(evidenceRoot, `${command.id}.stderr.log`), stderr);
  const outcome = {
    id: command.id,
    command: [powershell, ...commandArgs].join(' '),
    startedAt,
    finishedAt: new Date().toISOString(),
    exitCode: result.status,
    signal: result.signal,
    spawnError: result.error?.message ?? null,
    stdoutBytes: Buffer.byteLength(stdout),
    stderrBytes: Buffer.byteLength(stderr),
    verdict: result.status === 0 ? 'PASS' : 'FAIL',
  };
  outcomes.push(outcome);
  if (outcome.verdict !== 'PASS') break;
}

const verdict =
  outcomes.length === commands.length && outcomes.every((item) => item.verdict === 'PASS')
    ? 'PASS'
    : 'FAIL';
const output = { schemaVersion: 1, verdict, outcomes };
fs.writeFileSync(
  path.join(evidenceRoot, 'mobile-compatibility.json'),
  `${JSON.stringify(output, null, 2)}\n`,
);
console.log(JSON.stringify(output, null, 2));
process.exitCode = verdict === 'PASS' ? 0 : 1;
