import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..', '..', '..');
const output = path.join(root, 'output-evidence', 'day72');
const fixturePath = path.join(output, 'day72-runtime-fixtures.json');
const resultPath = path.join(output, 'day72-fixture-cleanup.json');
const seedScript = fs.readFileSync(
  path.join(root, 'backend', 'scripts', 'seed-mobile-e2e-user.cjs'),
  'utf8',
);
const passwordMatch = seedScript.match(
  /PAWMATE_E2E_PASSWORD\s*\?\?\s*['"]([^'"]+)['"]/u,
);
if (!passwordMatch) {
  throw new Error('Synthetic Day 72 cleanup input could not be resolved.');
}
const fixture = JSON.parse(fs.readFileSync(fixturePath, 'utf8'));
const baseUrl = 'http://127.0.0.1:3000';
const loginResponse = await fetch(`${baseUrl}/auth/login`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({
    email: 'qa.owner.01@pawmate.test',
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
  throw new Error(`Synthetic cleanup login failed: ${loginResponse.status}.`);
}
const headers = { authorization: `Bearer ${accessToken}` };
const deleteResponse = await fetch(`${baseUrl}/pets/${fixture.petId}`, {
  method: 'DELETE',
  headers,
});
if (![204, 404].includes(deleteResponse.status)) {
  throw new Error(`Fixture delete failed: HTTP ${deleteResponse.status}.`);
}
const petsResponse = await fetch(`${baseUrl}/pets`, { headers });
const petsBody = await petsResponse.json();
const pets = Array.isArray(petsBody.data) ? petsBody.data : [];
const fixtureRemaining = pets.some((pet) => pet?.id === fixture.petId);
const requestsResponse = await fetch(`${baseUrl}/adoption/requests`, {
  headers,
});
const requestsBody = await requestsResponse.json();
const requests = Array.isArray(requestsBody.data) ? requestsBody.data : [];
const status =
  petsResponse.ok &&
  !fixtureRemaining &&
  requestsResponse.ok &&
  requests.length === 0
    ? 'PASS'
    : 'FAIL';
const result = {
  schemaVersion: 1,
  day: 72,
  status,
  fixture: {
    petId: fixture.petId,
    deleteStatus: deleteResponse.status,
    remaining: fixtureRemaining,
  },
  adoptionRequestCount: requests.length,
  reusableQaUserPreserved: true,
  tokenStored: false,
  passwordStored: false,
  cleanedAt: new Date().toISOString(),
};
fs.writeFileSync(resultPath, `${JSON.stringify(result, null, 2)}\n`, 'utf8');
console.log(JSON.stringify(result, null, 2));
if (status !== 'PASS') process.exitCode = 1;
