// Deterministic working-set checks. No services, provider or credential requests.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const root=path.resolve(import.meta.dirname,'../../../..'),req=createRequire(path.join(root,'backend/package.json'));
const names=['contract.mjs','dispatch.mjs','provider-photo-recipe.mjs','close.mjs','controls.test.mjs','quality.mjs','recovery.mjs','recovery.test.mjs','redis-replay-proof.mjs','redis-replay-proof.test.mjs','provider-photo-transport.mjs','provider-response.mjs','provider-response.test.mjs','provider-verification-proof.test.mjs'];
const runtimeNames=['contract.mjs','dispatch.mjs','provider-photo-recipe.mjs','close.mjs','entry.ts','recovery.mjs','redis-replay-proof.mjs','provider-photo-transport.mjs','provider-response.mjs'];
const digest=b=>createHash('sha256').update(b).digest('hex');
const ref=p=>{const b=fs.readFileSync(p);return {path:path.relative(root,p).replaceAll('\\','/'),bytes:b.length,sha256:digest(b)};};
function coverageFiles(dir) {
  return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>{assert(!e.isSymbolicLink());const p=path.join(dir,e.name);return e.isDirectory()?coverageFiles(p):e.name.endsWith('.json')?[p]:[];});
}
function mappedSources(v,s,file) {
  const cache=v['source-map-cache']?.[s.url];if(!cache)return {};
  const ix=cache.data.sources.indexOf(s.url);assert(ix>=0);assert.equal(digest(cache.data.sourcesContent[ix]),ref(file).sha256,'V8_SOURCE_DRIFT');
  const source=cache.lineLengths.map(l=>'.'.repeat(l)).join('\n');assert.equal(source.length,Math.max(...s.functions.flatMap(f=>f.ranges.map(r=>r.endOffset))));
  return {source,sourceMap:{sourcemap:cache.data}};
}
async function coverage(output,dirs) {
  assert(dirs.length&&path.resolve(output).startsWith(path.join(root,'output-evidence/security/day137')+path.sep),'COVERAGE_OUTPUT');
  const convert=req('v8-to-istanbul'),map=req('istanbul-lib-coverage').createCoverageMap({}),inputs=[];
  for(const p of dirs.flatMap(coverageFiles)) {
    const v=JSON.parse(fs.readFileSync(p,'utf8'));inputs.push(ref(p));
    for(const s of v.result) {
      if(!s.url.startsWith('file:'))continue;const file=fileURLToPath(s.url);
      if(path.dirname(file)!==import.meta.dirname||!runtimeNames.includes(path.basename(file)))continue;
      const c=convert(file,0,mappedSources(v,s,file),p=>!runtimeNames.includes(path.basename(p)));await c.load();c.applyCoverage(s.functions);map.merge(c.toIstanbul());
    }
  }
  assert.equal(map.files().length,runtimeNames.length,'RUNTIME_HELPER_COVERAGE_SCOPE');
  const result={scope:'NINE_FINAL_RUNTIME_HELPERS_ONLY_NOT_BACKEND_OR_NATIVE_PROOF',inputs,source:runtimeNames.map(n=>ref(path.join(import.meta.dirname,n))),files:map.files().map(p=>({path:path.relative(root,p).replaceAll('\\','/'),metrics:map.fileCoverageFor(p).toSummary().toJSON()})),total:map.getCoverageSummary().toJSON(),fullDay137Acceptance:false};
  fs.writeFileSync(output,JSON.stringify(result,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify(result.total));
  for(const k of ['lines','statements','functions','branches'])assert(result.total[k].pct>=80,'HELPER_COVERAGE_80:'+k);
}
if(process.argv[2]==='lint') {
  const {ESLint}=req('eslint');
  const checks=await new ESLint({useEslintrc:false,ignore:false,baseConfig:{env:{node:true,es2022:true},parserOptions:{ecmaVersion:2022,sourceType:'module'},globals:{URL:'readonly',Headers:'readonly',Response:'readonly',AbortSignal:'readonly'},rules:{'no-unused-vars':'error',complexity:['error',10]}}}).lintFiles(names.map(n=>path.join(import.meta.dirname,n)));
  console.log(JSON.stringify(checks.map(r=>({file:path.basename(r.filePath),errors:r.errorCount,messages:r.messages})),null,2));
  process.exitCode=checks.some(r=>r.errorCount)?1:0;
} else if(process.argv[2]==='counterfactual') {
  // Mutation applies only to an in-memory offline oracle module, never dispatch code.
  let source=fs.readFileSync(path.join(import.meta.dirname,'close.mjs'),'utf8');
  source=source.replaceAll(/from '(\.[^']+)'/g,(_s,p)=>'from '+JSON.stringify(pathToFileURL(path.resolve(import.meta.dirname,p)).href));
  for(const gate of ["assert.deepEqual([...v.caseIds].sort(),[...EXPECTED_CASE_IDS].sort(),'EXACT_COMBINED_CASES');","assert.equal(new Set(v.caseIds).size,33,'UNIQUE_COMBINED_CASES');"]) {
    assert(source.includes(gate),'COUNTERFACTUAL_TARGET');source=source.replace(gate,'/* controlled missing inventory defect */');
  }
  source=source.replace(/if\(process\.argv\[1\][\s\S]*$/,'');
  const broken=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
  const {validSummary}=await import('./controls.test.mjs');const v=validSummary();v.caseIds.pop();
  assert.throws(()=>broken.validateCombinedSummary(v),'MISSING_CASE_MUST_BE_REJECTED');
} else if(process.argv[2]==='counterfactual-auth') {
  // Offline mutation restores the missing replay-token assertion, never changes dispatch.
  let source=fs.readFileSync(path.join(import.meta.dirname,'close.mjs'),'utf8');
  const gate="assert.deepEqual(repeat.verificationBinding,binding,'AUTH_REPLAY_TOKEN_IDENTITY');";
  assert(source.includes(gate),'AUTH_COUNTERFACTUAL_TARGET');source=source.replace(gate,'/* controlled missing token identity defect */');
  source=source.replaceAll(/from '(\.[^']+)'/g,(_s,p)=>'from '+JSON.stringify(pathToFileURL(path.resolve(import.meta.dirname,p)).href));
  source=source.replace(/if\(process\.argv\[1\][\s\S]*$/,'');
  const broken=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
  const {authFixture}=await import('./controls.test.mjs'),f=authFixture();
  f.api.setupActions.find(a=>a.claimId===f.replays[0].replayActionId).verificationBinding.tokenSha256=digest('different-unit-token');
  assert.throws(()=>broken.validateAuthProviderState(f),'DIFFERENT_REPLAY_TOKEN_MUST_BE_REJECTED');
} else if(process.argv[2]==='coverage')await coverage(path.resolve(process.argv[3]),process.argv.slice(4).map(p=>path.resolve(p)));
else throw Error('EXPLICIT_CHECK_REQUIRED');
