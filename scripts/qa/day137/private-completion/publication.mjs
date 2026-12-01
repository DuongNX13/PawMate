import fs from 'node:fs';
import assert from 'node:assert/strict';
import {OUT,BASE,NEW,read,ref} from './acceptance.mjs';
const EXEC=BASE+'/final-campaign-preflight-20261009/execution-20261012-0905';
const gatePath='docs/management/gates/D137-SECURITY-EXIT-20261012-R34.json';
const gate=read(gatePath),acceptance=read(OUT+'/official-acceptance.json'),version=read(OUT+'/publication-baseline.json');
assert.equal(gate.day,137);assert.equal(gate.decision,'PASS');assert(gate.exit_gate_passed&&gate.full_day137_acceptance&&!gate.next_day_started&&gate.not_release_approval);
assert.equal(acceptance.decision,'PASS');assert.equal(acceptance.canonical,325);assert.equal(acceptance.states,59);assert.equal(acceptance.sourceFingerprint,gate.source_fingerprint);
for(const r of [gate.acceptance,gate.review.report,gate.cleanup,gate.quality.disposition])assert.deepEqual(ref(r.path),r);
const ledger='docs/management/pawmate_execution_ledger_v1_1_2026-07-13.md',roadmap=version.historicalRoadmapReference.path;
for(const r of [version.retainedRoadmap,version.prePublicationLedger])assert.deepEqual(ref(r.path),r);
const originalLedger=read(OUT+'/ledger-version-binding.json').retainedOldVersion;
assert.deepEqual(ref(originalLedger.path),originalLedger);
const beforeLedger=fs.readFileSync(version.prePublicationLedger.path,'utf8');
const currentLedger=fs.readFileSync(ledger,'utf8');
assert.equal(currentLedger.replace(/## Day137 current checkpoint —12\/10\/2026 R34 —PASS[\s\S]*?(?=## Day137-deviation — Private missing-object completion)/,''),beforeLedger,'UNAUTHORIZED_LEDGER_PUBLICATION');
const beforeRoadmap=fs.readFileSync(version.retainedRoadmap.path,'utf8'),currentRoadmap=fs.readFileSync(roadmap,'utf8');
assert.equal(currentRoadmap.replace(/^\*\*Execution hiện hành12\/10 R34:\*\*[^\r\n]*\r?\n/m,'').replace(/^\*\*Trạng thái hiện hành R34:\*\*[^\r\n]*\r?\n/m,''),beforeRoadmap,'UNAUTHORIZED_ROADMAP_PUBLICATION');
for(const r of read(EXEC+'/execution-seal.json').files){
 if(r.path===ledger)assert.deepEqual({...ref(originalLedger.path),path:ledger},r);
 else if(r.path===roadmap)assert.deepEqual({...ref(version.retainedRoadmap.path),path:roadmap},r);
 else assert.deepEqual(ref(r.path),r);
}
for(const r of read(OUT+'/final-review-version.json').files)assert.deepEqual(ref(r.path),r);
for(const r of read(OUT+'/source-candidate-9.json').files)assert.deepEqual(ref(r.path),r);
assert.equal(read(NEW+'/private-producer.command.json').exitCode,0);
const live=read(OUT+'/live-cleanup-recheck.json');
assert.equal(live.writerCount,0);assert.equal(live.listenerCount,0);assert(live.newDataAbsent&&live.oldDataAbsent&&live.qualityDataAbsent);
assert(Date.now()-Date.parse(live.capturedAt)<300000,'STALE_LIVE_RECHECK');
assert(Date.now()<Date.parse(read(OUT+'/baseline.json').deadline));
const outputFiles=[gatePath,gate.report,gate.early_signoff,gate.delta_checklist,ledger,roadmap];
outputFiles.forEach(p=>assert(fs.existsSync(p),'MISSING_PUBLICATION:'+p));
const retained=read(EXEC+'/execution-seal.json');assert(retained.historicalGateUnchanged&&retained.originalNativeCleanupFailureRetained);
const result={verdict:'PASS_DAY137_PUBLICATION_AND_EXACT_VERSION_BINDING',decision:'PASS',canonical:325,states:59,fullDay137Acceptance:true,nextDayStarted:false,
 historicalGatesAndNativeFailureUnchanged:true,historicalDocumentationRetained:true,allowedAdditivePublications:[{before:version.retainedRoadmap,after:ref(roadmap)},{before:version.prePublicationLedger,after:ref(ledger)}],files:outputFiles.map(ref),accepted:ref(OUT+'/official-acceptance.json'),review:gate.review,liveCleanup:ref(OUT+'/live-cleanup-recheck.json'),recordedAt:new Date().toISOString()};
fs.writeFileSync(OUT+'/publication-validation.json',JSON.stringify(result,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({decision:'PASS',canonical:325,states:59,historicalMutation:false}));
