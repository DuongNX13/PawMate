import test from 'node:test';import assert from 'node:assert/strict';
import {FAMILIES,requireAcceptance,checkDelta,ALLOWED} from './validate.mjs';
const pin=path=>({path,sha256:'a'.repeat(64),bytes:100});
function valid(){return {decision:'PASS',source_fingerprint:'source',native_claim:false,day122_started:false,
 rows:FAMILIES.flatMap(f=>['android','iOS'].map(p=>({id:`${f}-${p}`,family:f,platform:p,verdict:'PASS',proof:'WIDGET_NOT_NATIVE',text_scale:2,viewport:f==='ShelterChat'?[360,800]:[320,568],test:`D121 ${f}-${p} text2 stress and interaction`,receipt:pin('focused'),golden:pin(`${f}-${p}.golden`),capture:pin(`${f}-${p}.png`),metadata:pin(`${f}-${p}.json`),semantics:pin(`${f}-${p}.semantics`)}))),
 adaptive_passed:10,existing_adaptive_passed:8,nav_passed:6,golden_count:24,open_blockers:[],full_regression_exclusions:[],provenance:'PASS',cleanup:'PASS',visual:{decision:'PASS',kind:'SELF_CHECK_NOT_INDEPENDENT',resized:false,source_fingerprint:'source'},quality:{regression_passed:1525,existing_skips:[{name:'production logout revokes refresh and access tokens across sessions'}],coverage:{percent:88},regression:pin('regression'),analyze:pin('analyze'),build:pin('build'),harness:pin('harness')}};}
test('complete positive contract accepted',()=>assert(requireAcceptance(valid())));
for(const [name,mutate] of [
 ['missing variant',c=>c.rows.pop()],['duplicate variant',c=>c.rows[1]=c.rows[0]],
 ['blocked variant',c=>c.rows[0].verdict='BLOCKED'],['missing semantics',c=>delete c.rows[0].semantics],
 ['duplicate screenshot',c=>c.rows[1].capture=c.rows[0].capture],['native overclaim',c=>c.native_claim=true],
 ['stale visual',c=>c.visual.source_fingerprint='old'],['open blocker',c=>c.open_blockers.push('B01')],
 ['filtered regression',c=>c.full_regression_exclusions.push('Onboarding')],['new skip',c=>c.quality.existing_skips.push({name:'new'})],
 ['missing coverage',c=>c.quality.coverage.percent=79],['cleanup partial',c=>c.cleanup='INCONCLUSIVE'],
 ['missing build',c=>delete c.quality.build],['wrong viewport',c=>c.rows[0].viewport=[390,844]],
 ['missing goldens',c=>c.golden_count=22],['missing adaptive',c=>c.adaptive_passed=8],
])test(`reject ${name}`,()=>{const c=valid();mutate(c);assert.throws(()=>requireAcceptance(c));});
test('allowlisted nav-only production delta accepted',()=>assert.equal(checkDelta([{path:ALLOWED[0],sha256:'old'}],[{path:ALLOWED[0],sha256:'new'}]).length,1));
for(const p of ['mobile/lib/features/onboarding/presentation/onboarding_screen.dart','mobile/test/visual/goldens/day100/dt-04-rescue-collapsed-390x844.png','mobile/pubspec.lock'])test(`reject protected ${p}`,()=>assert.throws(()=>checkDelta([{path:ALLOWED[0],sha256:'old'},{path:p,sha256:'old'}],[{path:ALLOWED[0],sha256:'new'},{path:p,sha256:'new'}])));
test('reject deleted source',()=>assert.throws(()=>checkDelta([{path:'source',sha256:'a'}],[])));
