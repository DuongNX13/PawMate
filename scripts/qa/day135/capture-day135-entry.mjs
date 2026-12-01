import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, extname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repository = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const runId = 'entry-20260928-r2';
const outputRoot = join(repository, 'output-evidence/security/day135', runId);
const d130Root = join(repository, 'output-evidence/security/day-130/run-20260921-145048-r9');
const sha256 = (value) => createHash('sha256').update(value).digest('hex');
const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));
const slash = (path) => path.replaceAll('\\', '/');
const proof = (path) => {
  const value = readFileSync(path);
  return { path: slash(relative(repository, path)), bytes: value.length, sha256: sha256(value) };
};
const fail = (code) => { throw new Error(code); };

if (existsSync(outputRoot)) fail('ENTRY_OUTPUT_ALREADY_EXISTS');
mkdirSync(outputRoot, { recursive: true });

const d130GatePath = join(repository, 'docs/management/gates/D130-SECURITY-EXIT-20260921.json');
const d134GatePath = join(repository, 'docs/management/gates/D134-SECURITY-EXIT-20260928.json');
const d130Gate = readJson(d130GatePath);
const d134Gate = readJson(d134GatePath);
const expected = {
  d130Gate: '1f36cbf48fdcaaac83967dd8f64fce74257f01fbd6c1ea251714a53a9d0ace6e',
  d134Gate: '516b670eb503d5394d08313069f4af283100718bb4d4beeeff179c7a999aa87c',
  d130Inventory: '4ff32dd12290c13e8e21ae601d81e7f74eba2f7b400712ec26b3ad008b424ae4',
  d130Matrix: '0b0fc8c1de67046232868bc3e71b2295c9c4aac20f82ce7d1505dc53f871da66',
  d130Cases: '36e19dea1f21118a543b771c2575d5bbefb76fde1d551ef5f69938671e402c5e',
};
const hashes = {
  d130Gate: proof(d130GatePath),
  d134Gate: proof(d134GatePath),
  d130Inventory: proof(join(d130Root, 'surface-inventory.json')),
  d130Matrix: proof(join(d130Root, 'surface-control-matrix.json')),
  d130Cases: proof(join(d130Root, 'day130-case-manifest-v1.json')),
};

const canonical = readJson(join(d130Root, 'surface-inventory.json'));
const supplementPath = join(repository, 'docs/qa/security/day135/DAY135_DENOMINATOR_SUPPLEMENT_20260928.json');
const supplement = readJson(supplementPath);
const currentRoutes = [];
const routeRoot = join(repository, 'backend/src/routes');
for (const name of readdirSync(routeRoot).filter((item) => item.endsWith('.ts')).sort()) {
  const path = join(routeRoot, name);
  const source = readFileSync(path, 'utf8');
  const pattern = /app\.(get|post|put|patch|delete)\b(?:<[\s\S]{0,1600}?>)?\s*\(\s*(['"`])([^'"`]+)\2/g;
  for (const match of source.matchAll(pattern)) {
    currentRoutes.push({
      method: match[1].toUpperCase(),
      path: match[3],
      source: slash(relative(repository, path)),
      line: source.slice(0, match.index).split(/\r?\n/).length,
    });
  }
}
const signature = (item) => `${item.method} ${item.path}`;
const canonicalRouteSet = new Set(canonical.routes.map(signature));
const currentRouteSet = new Set(currentRoutes.map(signature));
const routeDiff = {
  added: [...currentRouteSet].filter((item) => !canonicalRouteSet.has(item)).sort(),
  removed: [...canonicalRouteSet].filter((item) => !currentRouteSet.has(item)).sort(),
  currentCount: currentRoutes.length,
  currentUnique: currentRouteSet.size,
  canonicalCount: canonical.routes.length,
};

const schemaPath = join(repository, 'backend/prisma/schema.prisma');
const schema = readFileSync(schemaPath, 'utf8');
const currentModels = [...schema.matchAll(/^model\s+(\w+)\s+\{/gm)].map((item) => item[1]);
const canonicalModels = canonical.prisma.models.map((item) => item.model);
const currentModelSet = new Set(currentModels);
const canonicalModelSet = new Set(canonicalModels);
const modelDiff = {
  added: [...currentModelSet].filter((item) => !canonicalModelSet.has(item)).sort(),
  removed: [...canonicalModelSet].filter((item) => !currentModelSet.has(item)).sort(),
  currentCount: currentModels.length,
  canonicalCount: canonicalModels.length,
};
const supplementSignatures = new Set(supplement.routes.map(signature));
const supplementSurfaceIds = new Set(supplement.routes.map((item) => item.surfaceId));
const supplementCaseIds = new Set(supplement.cases.map((item) => item.caseId));
const supplementValid =
  supplement.canonicalBase?.routeCount === canonical.routes.length &&
  supplement.canonicalBase?.inventorySha256 === expected.d130Inventory &&
  supplement.routes.length === 2 &&
  supplementSignatures.size === 2 &&
  supplement.routes.every((item) =>
    ['surfaceId', 'method', 'path', 'authClass', 'owner', 'dataClass', 'trustBoundary', 'validationDay', 'evidence']
      .every((field) => typeof item[field] === 'string' && item[field].length > 0)) &&
  supplementCaseIds.size === supplement.cases.length &&
  supplement.cases.every((item) => supplementSurfaceIds.has(item.surfaceId)) &&
  supplement.routes.every((route) => supplement.cases.some((item) => item.surfaceId === route.surfaceId));
const deltaMatchesSupplement =
  routeDiff.removed.length === 0 &&
  routeDiff.added.length === supplementSignatures.size &&
  routeDiff.added.every((item) => supplementSignatures.has(item));

const roots = [
  join(repository, 'backend/src'),
  join(repository, 'backend/tests'),
  join(repository, 'mobile/lib/core/network'),
  join(repository, 'mobile/lib/features'),
  join(repository, 'mobile/test'),
];
const files = [];
const allowedExtensions = new Set(['.ts', '.dart']);
const visit = (path) => {
  for (const name of readdirSync(path).sort()) {
    const next = join(path, name);
    const stat = statSync(next);
    if (stat.isDirectory()) visit(next);
    else if (allowedExtensions.has(extname(next))) files.push(next);
  }
};
for (const root of roots) if (existsSync(root)) visit(root);
for (const path of [
  schemaPath,
  join(repository, 'backend/package.json'),
  join(repository, 'backend/package-lock.json'),
  join(repository, 'backend/tsconfig.json'),
  join(repository, 'backend/jest.config.cjs'),
  join(repository, 'mobile/pubspec.yaml'),
  join(repository, 'mobile/pubspec.lock'),
]) if (existsSync(path)) files.push(path);
const sourceFiles = [...new Set(files)].sort().map(proof);
const combinedFingerprint = sha256(Buffer.from(sourceFiles.map((item) => `${item.path}:${item.bytes}:${item.sha256}`).join('\n')));
const gitHead = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: repository, encoding: 'utf8' }).trim();
const dirtyPaths = execFileSync('git', ['status', '--short'], { cwd: repository, encoding: 'utf8', maxBuffer: 50e6 })
  .split(/\r?\n/).filter(Boolean).map((line) => line.slice(3)).sort();

const checks = [
  { id: 'd130_gate_pass', pass: d130Gate.decision === 'PASS' },
  { id: 'd134_gate_pass', pass: d134Gate.decision === 'PASS' && d134Gate.execution_status === 'COMPLETE' },
  { id: 'd130_gate_hash', pass: hashes.d130Gate.sha256 === expected.d130Gate },
  { id: 'd134_gate_hash', pass: hashes.d134Gate.sha256 === expected.d134Gate },
  { id: 'd130_inventory_hash', pass: hashes.d130Inventory.sha256 === expected.d130Inventory },
  { id: 'd130_matrix_hash', pass: hashes.d130Matrix.sha256 === expected.d130Matrix },
  { id: 'd130_cases_hash', pass: hashes.d130Cases.sha256 === expected.d130Cases },
  { id: 'supplement_contract', pass: supplementValid },
  { id: 'route_denominator', pass: deltaMatchesSupplement && routeDiff.currentCount === 65 && routeDiff.currentUnique === 65 },
  { id: 'model_denominator', pass: modelDiff.added.length === 0 && modelDiff.removed.length === 0 && modelDiff.currentCount === 28 },
  { id: 'source_manifest_nonempty', pass: sourceFiles.length > 0 },
];
const verdict = checks.every((item) => item.pass) ? 'PASS' : 'BLOCKED';
const routeInventory = { schemaVersion: 1, runId, verdict: routeDiff.added.length || routeDiff.removed.length ? 'DRIFT' : 'MATCH', routeDiff, modelDiff, routes: currentRoutes };
const sourceManifest = { schemaVersion: 1, runId, gitHead, combinedFingerprint, files: sourceFiles, fileCount: sourceFiles.length, dirtyPaths };
const validation = { schemaVersion: 1, runId, verdict, checks, hashes: { ...hashes, supplement: proof(supplementPath) }, routeDiff, modelDiff, supplementalRoutes: supplement.routes.length, supplementalCases: supplement.cases.length, sourceFileCount: sourceFiles.length, combinedFingerprint };
writeFileSync(join(outputRoot, 'route-inventory-current.json'), `${JSON.stringify(routeInventory, null, 2)}\n`);
writeFileSync(join(outputRoot, 'source-manifest.json'), `${JSON.stringify(sourceManifest, null, 2)}\n`);
writeFileSync(join(outputRoot, 'entry-validation.json'), `${JSON.stringify(validation, null, 2)}\n`);
process.stdout.write(`${JSON.stringify({ verdict, runId, routes: routeDiff.currentCount, models: modelDiff.currentCount, sourceFiles: sourceFiles.length, combinedFingerprint })}\n`);
if (verdict !== 'PASS') process.exitCode = 1;
