import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';

const root = path.resolve(import.meta.dirname, '../../..');
const runId = process.argv[2] ?? 'run-20260921-114833';
const out = path.join(root, 'output-evidence/security/day-130', runId);
fs.mkdirSync(out, { recursive: true });

const slash = value => value.replaceAll('\\', '/');
const read = rel => fs.readFileSync(path.join(root, rel), 'utf8');
const sha = buffer => crypto.createHash('sha256').update(buffer).digest('hex');
const hashFile = rel => {
  const bytes = fs.readFileSync(path.join(root, rel));
  return { path: slash(rel), bytes: bytes.length, sha256: sha(bytes) };
};
const writeJson = (name, value) =>
  fs.writeFileSync(path.join(out, name), `${JSON.stringify(value, null, 2)}\n`, 'utf8');
const git = args => execFileSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 80e6 });

const routeDir = path.join(root, 'backend/src/routes');
const routeFiles = fs.readdirSync(routeDir).filter(name => name.endsWith('.ts')).sort();
const publicExact = new Set([
  'GET /', 'GET /health', 'GET /auth/callback',
  'POST /auth/register', 'POST /auth/verify-email',
  'POST /auth/resend-verification', 'POST /auth/login',
  'POST /auth/refresh', 'POST /auth/oauth',
]);
const publicPrefixes = ['/assets/pet-photos/', '/assets/review-photos/'];
const optionalAuth = new Set(['GET /rescue/cases', 'GET /rescue/cases/:caseId']);
const publicVetReads = new Set([
  'GET /vets/search', 'GET /vets/nearby',
  'GET /vets/:vetId/reviews', 'GET /vets/:vetId',
]);
const routes = [];
for (const file of routeFiles) {
  const rel = `backend/src/routes/${file}`;
  const source = read(rel);
  const regex = /app\.(get|post|put|patch|delete)\b(?:<[\s\S]{0,1600}?>)?\s*\(\s*(['"`])([^'"`]+)\2/g;
  for (const match of source.matchAll(regex)) {
    const method = match[1].toUpperCase();
    const routePath = match[3];
    const key = `${method} ${routePath}`;
    const prefixPublic = publicPrefixes.some(prefix => routePath.startsWith(prefix));
    let authClass = 'bearer_access_token';
    if (publicExact.has(key) || publicVetReads.has(key) || prefixPublic) authClass = 'public';
    else if (optionalAuth.has(key)) authClass = 'public_optional_bearer';
    else if (key === 'POST /auth/logout') authClass = 'refresh_token_credential';
    const line = source.slice(0, match.index).split(/\r?\n/).length;
    const feature = routePath === '/' ? 'web' : routePath.split('/').filter(Boolean)[0] ?? 'web';
    routes.push({ id: `RT-${String(routes.length + 1).padStart(3, '0')}`, method, path: routePath, feature, authClass, source: rel, line });
  }
}

const schema = read('backend/prisma/schema.prisma');
const models = [...schema.matchAll(/^model\s+(\w+)\s+\{/gm)].map((match, index) => ({
  id: `DB-${String(index + 1).padStart(3, '0')}`,
  model: match[1],
  source: 'backend/prisma/schema.prisma',
  line: schema.slice(0, match.index).split(/\r?\n/).length,
}));
const enums = [...schema.matchAll(/^enum\s+(\w+)\s+\{/gm)].map(match => match[1]);

const envSource = read('backend/src/config/env.ts');
const envKeyCandidates = [
  ...[...envSource.matchAll(/process\.env\.([A-Z][A-Z0-9_]*)/g)].map(m => m[1]),
];
for (const call of envSource.matchAll(/\b(?:readList|readFirst|readUrl|readSecret|readPositiveInteger|readBoolean)\s*\(([\s\S]{0,500}?)\)/g)) {
  for (const literal of call[1].matchAll(/['"]([A-Z][A-Z0-9_]*)['"]/g)) envKeyCandidates.push(literal[1]);
}
const envKeys = [...new Set(envKeyCandidates)].sort();

const featureSource = read('mobile/lib/app/router/app_feature_availability.dart');
const featureFlags = [...featureSource.matchAll(/['"](PAWMATE_[A-Z0-9_]+)['"]/g)].map(m => m[1]);
const bucketKeys = [...envSource.matchAll(/SUPABASE_BUCKET_[A-Z0-9_]+/g)].map(m => m[0]).filter((v, i, a) => a.indexOf(v) === i).sort();

const mobileFiles = git(['ls-files', '--', 'mobile/lib']).trim().split(/\r?\n/).filter(Boolean);
const mobileStorage = [];
const externalHosts = new Set();
const mobileCompileKeys = new Set();
for (const rel of mobileFiles) {
  const source = read(rel);
  if (/SharedPreferences|FlutterSecureStorage|getTemporaryDirectory|File\(/.test(source)) {
    mobileStorage.push({ path: rel, sharedPreferences: source.includes('SharedPreferences'), secureStorage: source.includes('FlutterSecureStorage'), fileOrTemp: /getTemporaryDirectory|File\(/.test(source) });
  }
  for (const match of source.matchAll(/https:\/\/(?:\{s\}\.)?([A-Za-z0-9.-]+\.[A-Za-z]{2,})/g)) externalHosts.add(match[1]);
  for (const match of source.matchAll(/(?:String|bool)\.fromEnvironment\(\s*['"]([A-Z][A-Z0-9_]*)['"]/g)) mobileCompileKeys.add(match[1]);
}

const jobs = [
  { id: 'JOB-001', name: 'process-due-reminders', entry: 'backend/src/jobs/process-due-reminders.ts', implementation: 'backend/src/jobs/process-due-reminders-job.ts' },
  { id: 'JOB-002', name: 'notification-process-due-reminders-route', entry: 'backend/src/routes/notifications.ts', note: 'Authenticated HTTP trigger; authorization/abuse review required' },
];
const integrations = [
  { id: 'EXT-001', component: 'Supabase Auth', evidence: 'backend/src/integrations/supabase-auth-gateway.ts' },
  { id: 'EXT-002', component: 'Supabase Storage', evidence: 'backend/src/infrastructure/rescue-media-storage.ts' },
  { id: 'EXT-003', component: 'Supabase Admin', evidence: 'backend/src/infrastructure/supabase-admin-client.ts' },
  { id: 'EXT-004', component: 'OAuth provider JWKS/token verification', evidence: 'backend/src/integrations/oauth-verifier.ts' },
  ...[...externalHosts].sort().map((host, index) => ({ id: `EXT-${String(index + 5).padStart(3, '0')}`, component: host, evidence: 'mobile/lib URL literal inventory' })),
];

const featureOwners = {
  web: 'Platform operations',
  health: 'Platform operations',
  auth: 'Identity/backend',
  pets: 'Pet profile/backend',
  'health-records': 'Health/backend',
  reminders: 'Reminder/backend',
  notifications: 'Notification/backend operations',
  me: 'User preferences/backend',
  rescue: 'Rescue/backend',
  adoption: 'Adoption/backend',
  'adoption-chat': 'Adoption chat/backend',
  vets: 'Vet/backend',
  reviews: 'Vet review/backend',
  media: 'Media/backend',
  assets: 'Media/backend',
};
const sensitiveFeatures = new Set(['auth', 'pets', 'health-records', 'reminders', 'notifications', 'me', 'rescue', 'adoption', 'adoption-chat', 'reviews', 'media']);
const routeControls = routes.map(route => ({
  surfaceId: route.id,
  kind: 'http_route',
  owner: featureOwners[route.feature] ?? 'Backend tech lead',
  dataClass: route.feature === 'auth' ? 'credentials/session/identity' : sensitiveFeatures.has(route.feature) ? 'user/private domain data' : route.feature === 'assets' ? 'media bytes' : 'public or operational data',
  trustBoundary: 'mobile_or_external_client_to_fastify_api',
  authClass: route.authClass,
  featureFlag: route.feature === 'rescue' ? 'mobile flags exist; backend flag enforcement requires D135 decision' : 'none identified',
  validationDay: route.feature === 'auth' ? 'D131-D134' : route.feature === 'assets' ? 'D132/D138' : 'D135-D137',
  evidence: `${route.source}:${route.line}`,
}));
const modelControls = models.map(model => ({
  surfaceId: model.id,
  kind: 'prisma_model',
  owner: /Session|Auth|User/i.test(model.model) ? 'Identity/backend' : /Rescue/i.test(model.model) ? 'Rescue/backend' : /Adoption|Chat/i.test(model.model) ? 'Adoption/backend' : /Notification|Reminder/i.test(model.model) ? 'Notification/backend' : /Vet|Review/i.test(model.model) ? 'Vet/backend' : 'Domain backend',
  dataClass: /Session|Auth/i.test(model.model) ? 'session/security state' : /Location|Rescue/i.test(model.model) ? 'private location/domain data' : /Message|Chat/i.test(model.model) ? 'private communications' : 'user/domain persistence',
  trustBoundary: 'fastify_service_to_postgres',
  validationDay: 'D136-D137',
  evidence: `${model.source}:${model.line}`,
}));
const jobControls = jobs.map(job => ({
  surfaceId: job.id,
  kind: 'worker_or_trigger',
  owner: 'Notification/backend operations',
  dataClass: 'notification/reminder scheduling data',
  trustBoundary: 'scheduler_or_http_trigger_to_worker_and_database',
  validationDay: 'D133/D135-D137',
  evidence: job.entry,
}));
const integrationControls = integrations.map(integration => ({
  surfaceId: integration.id,
  kind: 'external_integration',
  owner: integration.component.includes('Supabase') ? 'Backend/platform operations' : integration.component.includes('OAuth') ? 'Identity/backend' : 'Mobile/platform',
  dataClass: integration.component.includes('Storage') ? 'media objects' : integration.component.includes('Auth') || integration.component.includes('OAuth') ? 'identity/tokens' : 'map destination/location query',
  trustBoundary: 'pawmate_to_third_party',
  validationDay: integration.component.includes('Storage') ? 'D132/D136/D138' : integration.component.includes('Auth') || integration.component.includes('OAuth') ? 'D131-D134' : 'D144',
  evidence: integration.evidence,
}));
const mobileStorageControls = mobileStorage.map((item, index) => ({
  surfaceId: `MOB-${String(index + 1).padStart(3, '0')}`,
  kind: 'mobile_local_storage_or_file_path',
  owner: item.path.includes('/auth/') ? 'Mobile identity' : item.path.includes('/rescue/') ? 'Mobile rescue' : item.path.includes('/pets/') ? 'Mobile pet profile' : 'Mobile feature owner',
  dataClass: item.secureStorage ? 'credentials/session' : item.sharedPreferences ? 'preferences_or_local_state' : 'temporary_or_media_path',
  trustBoundary: 'flutter_process_to_device_storage',
  validationDay: 'D139-D141',
  evidence: item.path,
}));

const protectedPrefixes = [
  'backend/src/', 'backend/tests/', 'backend/prisma/', 'mobile/lib/', 'mobile/test/',
  'mobile/integration_test/', 'mobile/android/', 'mobile/ios/', '.github/',
];
const protectedExact = new Set(['backend/package.json', 'backend/package-lock.json', 'backend/Dockerfile', 'mobile/pubspec.yaml', 'mobile/pubspec.lock']);
const trackedAndUntracked = git(['ls-files', '--cached', '--others', '--exclude-standard']).split(/\r?\n/).filter(Boolean).map(slash);
const protectedFiles = [...new Set(trackedAndUntracked)].filter(rel =>
  (protectedExact.has(rel) || protectedPrefixes.some(prefix => rel.startsWith(prefix))) &&
  !rel.includes('/build/') && !rel.startsWith('mobile/android/build/') &&
  !rel.startsWith('mobile/output-evidence/') && fs.existsSync(path.join(root, rel)) &&
  fs.statSync(path.join(root, rel)).isFile(),
).sort().map(hashFile);
const status = git(['status', '--porcelain=v1', '-z']);
const baseline = {
  runId,
  capturedAt: new Date().toISOString(),
  head: git(['rev-parse', 'HEAD']).trim(),
  branch: git(['branch', '--show-current']).trim(),
  dirtyStatusSha256: sha(Buffer.from(status, 'utf8')),
  dirtyEntryCount: status.split('\0').filter(Boolean).length,
  d112Gate: hashFile('docs/management/gates/D112-EXIT-20260921.json'),
  protectedFiles,
};

const inventory = {
  runId,
  generatedAt: new Date().toISOString(),
  scope: 'SOURCE_DISCOVERY_ONLY_NOT_DEPLOYMENT_PROOF',
  totals: { routes: routes.length, prismaModels: models.length, prismaEnums: enums.length, jobs: jobs.length, integrations: integrations.length, mobileStorageFiles: mobileStorage.length },
  routes,
  prisma: { models, enums },
  config: { environmentKeys: envKeys, bucketKeys, featureFlags: [...new Set(featureFlags)].sort(), mobileCompileKeys: [...mobileCompileKeys].sort() },
  jobs,
  integrations,
  mobileStorage,
  controlMatrix: {
    routes: routeControls,
    models: modelControls,
    jobs: jobControls,
    integrations: integrationControls,
    mobileStorage: mobileStorageControls,
  },
};

writeJson('baseline.json', baseline);
writeJson('surface-inventory.json', inventory);
fs.writeFileSync(path.join(out, 'routes.csv'), ['id,method,path,feature,auth_class,source,line', ...routes.map(r => [r.id,r.method,r.path,r.feature,r.authClass,r.source,r.line].map(v => `"${String(v).replaceAll('"','""')}"`).join(','))].join('\n') + '\n', 'utf8');
console.log(JSON.stringify({ runId, out: slash(path.relative(root, out)), ...inventory.totals, protectedFiles: protectedFiles.length, dirtyEntryCount: baseline.dirtyEntryCount }, null, 2));
