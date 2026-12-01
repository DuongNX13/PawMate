// Local correction only: serialized plans are compared at the JSON boundary.
import fs from 'node:fs';import assert from 'node:assert/strict';
const from='scripts/qa/day137/validate-day137-petrest-r10.mjs',to='scripts/qa/day137/validate-day137-petrest-r10c.mjs';
const old=fs.readFileSync(from,'utf8'),needle="eq(plan.cases,buildPetRestPlan(fixture.values))";
assert.equal(old.split(needle).length,2);
fs.writeFileSync(to,old.replace(needle,'eq(plan.cases,JSON.parse(JSON.stringify(buildPetRestPlan(fixture.values))))'),{flag:'wx'});
console.log('PREPARED_LOCAL_JSON_BOUNDARY_CORRECTION_OLD_UNCHANGED');
