import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const root = path.resolve(import.meta.dirname, '..', '..', '..');
const backend = path.join(root, 'backend');
const outputPath = path.join(
  root,
  'output-evidence',
  'day72',
  'day72-live-api-proof.json',
);
const baseUrl = 'http://127.0.0.1:3000';
const fixtureEmail = 'qa.owner.01@pawmate.test';
const startScript = fs.readFileSync(
  path.join(root, 'scripts', 'ci', 'day72', 'start-day72-lane.ps1'),
  'utf8',
);
const seedScriptPath = path.join(
  backend,
  'scripts',
  'seed-mobile-e2e-user.cjs',
);
const seedScript = fs.readFileSync(seedScriptPath, 'utf8');

const databaseUrlMatch = startScript.match(
  /\$databaseUrl\s*=\s*['"]([^'"]+)['"]/u,
);
const passwordMatch = seedScript.match(
  /PAWMATE_E2E_PASSWORD\s*\?\?\s*['"]([^'"]+)['"]/u,
);
if (!databaseUrlMatch || !passwordMatch) {
  throw new Error('Synthetic Day 72 fixture inputs could not be resolved.');
}

const seed = spawnSync(process.execPath, [seedScriptPath], {
  cwd: backend,
  env: {
    ...process.env,
    DATABASE_URL: databaseUrlMatch[1],
    PAWMATE_E2E_EMAIL: fixtureEmail,
  },
  encoding: 'utf8',
});
if (seed.status !== 0) {
  throw new Error(`Fixture seed failed with exit ${seed.status}.`);
}
const seedLines = seed.stdout
  .split(/\r?\n/u)
  .map((line) => line.trim())
  .filter(Boolean);
const fixture = JSON.parse(seedLines.at(-1));

const loginResponse = await fetch(`${baseUrl}/auth/login`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({
    email: fixture.email,
    password: passwordMatch[1],
  }),
});
const loginBody = await loginResponse.json();
const findAccessToken = (value) => {
  if (!value || typeof value !== 'object') return null;
  if (
    typeof value.accessToken === 'string' &&
    value.accessToken.length > 0
  ) {
    return value.accessToken;
  }
  for (const child of Object.values(value)) {
    const token = findAccessToken(child);
    if (token) return token;
  }
  return null;
};
const accessToken = findAccessToken(loginBody);
if (!loginResponse.ok || !accessToken) {
  throw new Error(
    `Synthetic fixture login failed with HTTP ${loginResponse.status}.`,
  );
}

const unauthorizedResponse = await fetch(`${baseUrl}/adoption/requests`);
const requestsResponse = await fetch(`${baseUrl}/adoption/requests`, {
  headers: { authorization: `Bearer ${accessToken}` },
});
const requestsBody = await requestsResponse.json();
const data = Array.isArray(requestsBody.data) ? requestsBody.data : [];
const cacheControl = requestsResponse.headers.get('cache-control');
const status =
  unauthorizedResponse.status === 401 &&
  requestsResponse.status === 200 &&
  cacheControl === 'no-store' &&
  data.length === 0
    ? 'PASS'
    : 'FAIL';
const result = {
  schemaVersion: 1,
  day: 72,
  status,
  endpoint: {
    method: 'GET',
    path: '/adoption/requests',
    unauthenticatedStatus: unauthorizedResponse.status,
    authenticatedStatus: requestsResponse.status,
    cacheControl,
    responseKeys: Object.keys(requestsBody).sort(),
    requestCount: data.length,
  },
  fixture: {
    userId: fixture.userId,
    accountType: 'synthetic-test-only',
    tokenStored: false,
    passwordStored: false,
  },
  capturedAt: new Date().toISOString(),
};

fs.writeFileSync(outputPath, `${JSON.stringify(result, null, 2)}\n`, 'utf8');
console.log(JSON.stringify(result, null, 2));
if (status !== 'PASS') process.exitCode = 1;
