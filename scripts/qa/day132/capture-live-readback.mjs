import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const repo = resolve(import.meta.dirname, '..', '..', '..');
const backend = join(repo, 'backend');
const runId = process.argv[2];
if (!/^d132-[a-z0-9-]{8,60}$/.test(runId ?? '')) throw new Error('RUN_ID_INVALID');
const root = join(repo, 'output-evidence', 'security', 'day-132', runId);
const output = execFileSync(
  process.execPath,
  ['--import', 'tsx', 'scripts/day132-storage-preflight.ts'],
  { cwd: backend, encoding: 'utf8', timeout: 30000, maxBuffer: 1024 * 1024 },
);
const report = JSON.parse(output);
if (
  report.verdict !== 'DAY132_STORAGE_PREFLIGHT_PASS_READ_ONLY' ||
  report.projectRef !== 'qeoowayxfqyhfcgnrfnv' ||
  report.readOnly !== true ||
  report.secretPrinted !== false ||
  report.checks?.length !== 3 ||
  report.checks.some((item) => item.exists !== true || item.configurationMatches !== true)
) throw new Error('STORAGE_READBACK_NOT_PASS');
const path = join(root, 'bucket-readback.json');
writeFileSync(path, `${JSON.stringify({ ...report, capturedAt: new Date().toISOString() }, null, 2)}\n`, 'utf8');
process.stdout.write(JSON.stringify({ verdict: 'DAY132_BUCKET_READBACK_CAPTURED', runId, checks: report.checks.length }) + '\n');
