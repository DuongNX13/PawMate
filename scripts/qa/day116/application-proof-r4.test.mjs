import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {spawnSync} from 'node:child_process';
import {ROOT,read} from '../day113/reconcile.mjs';
import {REL} from './evidence.mjs';
import {checkExtra} from './application-proof-r3.mjs';
import {checkRetry,CHANGED,PRIVACY,caseBody,executedEvents} from './application-proof-r4.mjs';
const result=read(`${REL}/owner-recovery-r4-events.result.json`);
const raw=fs.readFileSync(result.stdout,'utf8');
const log=executedEvents(raw,result.exit_code);
for(const family of ['P1-14','P1-15']) {
  const source=fs.readFileSync(`${ROOT}/${family==='P1-14'?CHANGED[2]:CHANGED[0]}`,'utf8');
  test(`positive actual Retry ${family}`,()=>checkRetry(family,source,log,0));
  test(`missing actual action ${family} is rejected`,()=>assert.throws(()=>checkRetry(family,source.replace('await tester.tap(retry)','// omitted'),log,0)));
  test(`missing request outcome ${family} is rejected`,()=>assert.throws(()=>checkRetry(family,source.replace('expect(api.listCalls, 2)','// omitted'),log,0)));
  test(`missing executed scale ${family} is rejected`,()=>assert.throws(()=>checkRetry(family,source,log.split(/\r?\n/).filter(l=>!l.includes(`${family} actual retry text1.3`)).join('\n'),0)));
}
test('nonzero focused run cannot pass',()=>assert.throws(()=>checkRetry('P1-14',fs.readFileSync(`${ROOT}/${CHANGED[2]}`,'utf8'),log,1)));
test('privacy failure then explicit retained-draft Save outcome',()=>{
  const source=fs.readFileSync(`${ROOT}/${PRIVACY.file}`,'utf8');
  checkExtra(PRIVACY,source,log);
  const before=caseBody(source,PRIVACY.name);
  assert(before.includes('source.failPrivacySave = false'));
  assert.throws(()=>checkExtra(PRIVACY,source.replace('source.failPrivacySave = false','// omitted'),log));
});
test('original ST24 owner test body remains byte-identical',()=>{
  const name='P1-15 empty state follows ST-24 recovery actions';
  assert.equal(caseBody(fs.readFileSync(`${ROOT}/${CHANGED[0]}`,'utf8'),name),caseBody(fs.readFileSync(`${ROOT}/${REL}/before-recovery-r4/${CHANGED[0]}`,'utf8'),name));
});
test('import cannot publish inherited CLI argument',()=>{
  const r=spawnSync(process.execPath,['--input-type=module','-e','process.argv[2]="publish";await import("./scripts/qa/day116/application-proof-r4.mjs");console.log("IMPORT_ONLY")'],{cwd:ROOT,encoding:'utf8'});
  assert.equal(r.status,0,r.stderr);assert.equal(r.stdout.trim(),'IMPORT_ONLY');
});
for(const mutation of ['missing_completion','failed_completion','skipped_completion','wrong_suite']) {
  test(`event validator rejects ${mutation}`,()=>{
    const events=raw.trim().split(/\r?\n/).map(l=>JSON.parse(l));
    const start=events.find(e=>e.type==='testStart'&&e.test.name.includes('actual retry'));
    const index=events.findIndex(e=>e.type==='testDone'&&e.testID===start.test.id);
    if(mutation==='missing_completion')events.splice(index,1);
    if(mutation==='failed_completion')events[index].result='failure';
    if(mutation==='skipped_completion')events[index].skipped=true;
    if(mutation==='wrong_suite')events.find(e=>e.type==='suite'&&e.suite.id===start.test.suiteID).suite.path='other/old.dart';
    assert.throws(()=>executedEvents(events.map(e=>JSON.stringify(e)).join('\n'),0));
  });
}
