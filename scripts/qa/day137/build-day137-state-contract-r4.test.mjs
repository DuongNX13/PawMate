import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { baselineStatus, buildStateContract, roles } from './build-day137-state-contract-r4.mjs';
const root = path.resolve(import.meta.dirname, '../../..');
const matrix = JSON.parse(fs.readFileSync(path.join(root, 'output-evidence/security/day137/d137-entry-20261001-r1/route-role-matrix.json')));
const build = input => buildStateContract(input, p => fs.readFileSync(path.join(root, p), 'utf8'));
test('all 65 routes retain all five baseline contexts, never N/A', () => {
  const contract = build(matrix);
  assert.equal(contract.routeCount, 65);
  assert.equal(contract.requirements.filter(r => r.state === 'baseline').length, 325);
  assert.equal(new Set(contract.requirements.map(r => r.id)).size, contract.requirements.length);
  assert(contract.requirements.every(r => r.execution === 'NOT_RUN' && Number.isInteger(r.expectedStatus) && r.assertionIds.length && r.basis[0].sha256.length === 64));
  assert.equal(contract.resourceStateContractComplete, false);
});
test('state families are not mislabeled concrete execution coverage', () => {
  assert(build(matrix).unresolved.some(s => s.includes('concrete payload')));
});
test('private thread membership uses 404, not a public resource success', () => {
  assert.equal(baselineStatus({ method: 'GET', path: '/adoption/chat/:threadId' }, 'outsider'), 404);
  assert.equal(baselineStatus({ method: 'GET', path: '/adoption/chat/:threadId' }, 'shelter_A'), 200);
});
test('pet owner/foreign/anonymous precedence is explicit', () => {
  const route = { method: 'DELETE', path: '/pets/:petId' };
  assert.equal(baselineStatus(route, 'owner_adopter'), 204);
  assert.equal(baselineStatus(route, 'outsider'), 403);
  assert.equal(baselineStatus(route, 'anonymous'), 401);
});
test('public map projection remains public for anonymous', () => {
  assert.equal(baselineStatus({ method: 'GET', path: '/rescue/cases/:caseId' }, 'anonymous'), 200);
});
test('flags are separate state rows and do not replace target coverage', () => {
  const rows = build(matrix).requirements;
  assert.equal(rows.filter(r => r.state === 'runtime_flag_off').length, 40);
  assert(rows.filter(r => r.state === 'runtime_flag_off').every(r => r.expectedStatus === 503));
});
test('real OTP verification remains an explicit blocker, not malformed-token proof', () => {
  const rows = build(matrix).requirements.filter(r => r.path === '/auth/verify-email');
  assert.equal(rows.length, 5);
  assert(rows.every(r => r.readiness === 'BLOCKED_REAL_PROVIDER_OTP_REQUIRED'));
});
test('payload auth does not invent a bearer role authorization boundary', () => {
  assert.equal(baselineStatus({ method: 'POST', path: '/auth/login' }, 'anonymous'), 200);
  assert.equal(baselineStatus({ method: 'POST', path: '/auth/oauth' }, 'shelter_B'), 403);
});
test('rejects missing role rather than reducing denominator', () => {
  assert.throws(() => build({ ...matrix, roles: roles.slice(1) }));
});
test('rejects duplicate routes', () => assert.throws(() => build({ ...matrix, rows: [...matrix.rows, matrix.rows[0]] }), /EMPTY_OR_DUPLICATE_ROUTE/));
test('rejects route without a matching source anchor', () => {
  assert.throws(() => buildStateContract(matrix, () => ''), /MISSING_SOURCE_ROUTE/);
});

import { baselineStatus as previousStatus } from './build-day137-state-contract.mjs';
test('pet photo source reconciliation has a RED old generic POST and GREEN current oracle',()=>{
 const route={method:'POST',path:'/pets/:petId/photo'};
 const source=fs.readFileSync(path.join(root,'backend/src/routes/pets.ts'),'utf8');
 const handler=source.slice(source.indexOf("'/pets/:petId/photo'"),source.indexOf("'/pets/:petId/health-records'"));
 assert(!handler.includes('reply.code(201)'));
 assert.equal(previousStatus(route,'owner_adopter'),201);
 assert.throws(()=>assert.equal(previousStatus(route,'owner_adopter'),200));
 assert.equal(baselineStatus(route,'owner_adopter'),200);
 assert.equal(baselineStatus(route,'outsider'),403);
 assert.equal(baselineStatus(route,'anonymous'),401);
});


import { baselineStatus as previousMediaStatus } from './build-day137-state-contract-r2.mjs';
test('foreign media completion conceals identity with source-defined404, not generic403',()=>{
 const route={method:'POST',path:'/media/uploads/:mediaId/complete'};
 assert.equal(previousMediaStatus(route,'outsider'),403);
 assert.throws(()=>assert.equal(previousMediaStatus(route,'outsider'),404));
 assert.equal(baselineStatus(route,'outsider'),404);assert.equal(baselineStatus(route,'owner_adopter'),200);assert.equal(baselineStatus(route,'anonymous'),401);
 const repository=fs.readFileSync(path.join(root,'backend/src/features/rescue/persistence/prisma-rescue-repository.ts'),'utf8');
 assert(repository.includes('media.ownerUserId !== ownerUserId || !media.uploadSession'));
 const service=fs.readFileSync(path.join(root,'backend/src/services/rescue/rescue-media-service.ts'),'utf8');assert(service.includes('MEDIA_ERROR_CODES.objectMissingOrExpired'));
});


test('self listing decision is403 while another adopter may record201',()=>{const r={method:'POST',path:'/adoption/listings/:listingId/decisions'};assert.equal(baselineStatus(r,'shelter_A'),403);assert.equal(baselineStatus(r,'owner_adopter'),201);assert.equal(baselineStatus(r,'anonymous'),401);});

