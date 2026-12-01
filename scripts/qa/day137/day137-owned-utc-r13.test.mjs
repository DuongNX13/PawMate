import fs from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
const original = fs.readFileSync('scripts/qa/day137/Invoke-Day137VetLocalMatrix-r13.ps1', 'utf8');
const corrected = fs.readFileSync('scripts/qa/day137/Invoke-Day137VetLocalMatrix-r13b.ps1', 'utf8');
const check = s => s.includes('-c timezone=UTC') && s.includes("-c 'SHOW timezone;'") && s.includes("$zone.Trim() -ne 'UTC'");
test('pre-correction launcher lacks required UTC contract; corrected explicitly sets and reads back', () => {
  assert.equal(check(original), false);
  assert.equal(check(corrected), true);
  assert.equal(check(corrected.replace('-c timezone=UTC', '')), false);
});
test('native raw evidence proves first failure is timestamp-only not identity or aggregate values', () => {
  const dir = 'output-evidence/security/day137/d137-local-vetlocal-20261005-r13';
  const s = JSON.parse(fs.readFileSync(`${dir}/D137-R13-create-baseline-owner_adopter-sql.json`, 'utf8'));
  const r = JSON.parse(fs.readFileSync(`${dir}/D137-R13-create-baseline-owner_adopter-response.json`, 'utf8'));
  const row = s.rowsAfter.reviews[0];
  assert.equal(row.id, r.body.data.id);
  assert.equal(row.user_id, r.body.data.reviewer.id);
  assert.equal(row.rating, 4);
  assert.equal(s.rowsAfter.vets.find(v => v.id === row.vet_id).average_rating, 4);
  assert(s.startedDb.endsWith('+07:00'));
  const difference = Date.parse(row.created_at + 'Z') - Date.parse(s.startedDb);
  assert(difference > 7 * 3600000 - 2000 && difference < 7 * 3600000 + 2000);
});
