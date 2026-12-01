import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {read,ref,BASE,OUT} from './acceptance.mjs';
const req=createRequire(new URL('../../../../backend/package.json',import.meta.url));
const {createCoverageMap}=req('istanbul-lib-coverage');
const previous=read(BASE+'/final-campaign-preflight-20261009/execution-20261012-0905/quality-disposition.json');
for(const r of [previous.lockfile,previous.audit,previous.auditCommand])assert.deepEqual(ref(r.path),r);
const q=BASE+'/d137-private-fix-quality-20261012';
const full=read(q+'/full-jest.json'),db=read(q+'/db4-jest.json');
assert(full.success&&full.numPassedTests===604&&full.numPendingTests===0);
assert(db.success&&db.numPassedTests===10&&db.numPendingTests===0);
const coverage=createCoverageMap(full.coverageMap);
assert.equal(coverage.files().length,69);
const metrics=coverage.getCoverageSummary().data;
for(const k of ['lines','statements','functions','branches'])assert(metrics[k].pct>=80);
assert.equal(read(q+'/cleanup-validation.json').verdict,'PASS_OWNED_LOCAL_CLEANUP');
const staticChecks=read(OUT+'/quality-static-final.json');
assert.equal(staticChecks.lintExit,0);assert.equal(staticChecks.complexityExit,0);assert.equal(staticChecks.buildExit,0);
assert.equal(previous.auditCounts.high,0);assert.equal(previous.auditCounts.critical,0);
const result={...previous,sourceFingerprint:read(OUT+'/source-candidate-9.json').sourceFingerprint,backendTests:604,mandatoryDbCases:10,requiredSkip:0,
 backendCoverage:{verdict:'PASS_ALL_EXECUTABLE_SOURCE_AND_ALL_FOUR_80',sourceFiles:69,metrics},
 priorDisposition:ref(BASE+'/final-campaign-preflight-20261009/execution-20261012-0905/quality-disposition.json'),
 auditReuseReason:'Exact unchanged lockfile and dependency graph; only private missing-object classification and regression tests changed.',
 sourceEquivalence:ref(OUT+'/source-equivalence.json'),staticChecks:ref(OUT+'/quality-static-final.json'),
 fullRegression:ref(q+'/full-jest.json'),fullCommand:ref(q+'/full-coverage.command.json'),mandatoryDb:ref(q+'/db4-jest.json'),mandatoryDbCommand:ref(q+'/db4.command.json'),qualityCleanup:ref(q+'/cleanup-validation.json'),
 exactEntryTypecheck:ref(OUT+'/entry-typecheck-r2.command.json'),finalAcceptanceValidatorTests:ref(OUT+'/acceptance-tests.command.json'),fullDay137Acceptance:false};
assert.equal(read(result.fullCommand.path).exitCode,0);assert.equal(read(result.mandatoryDbCommand.path).exitCode,0);
fs.writeFileSync(OUT+'/quality-disposition-final.json',JSON.stringify(result,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({tests:604,db:10,sourceFiles:69,coverage:metrics,high:0,critical:0}));
