import assert from 'node:assert/strict';
import test from 'node:test';
import {CASES,validateShape} from './acceptance.mjs';
import {ref} from './reconcile.mjs';
const fixture=()=>({schema_version:1,day:113,milestone:'P2A',production_changes:0,external_writes:0,
  open_p0:0,open_p1:0,next_day_started:false,cases:CASES.map(id=>({id,verdict:'PASS',
    evidence:[ref('docs/qa/day113/DAY113_ENTRY_CONTRACT.md')]})),
  artifacts:[ref('docs/qa/day113/DAY113_ENTRY_CONTRACT.md')]});
test('accepts well-formed complete positive fixture',()=>assert(validateShape(fixture())));
for(const [name,mutate] of [
  ['missing case',m=>m.cases.pop()],
  ['duplicate case',m=>m.cases[0].id=m.cases[1].id],
  ['unrun case',m=>m.cases[0].verdict='NOT_RUN'],
  ['missing evidence',m=>m.cases[0].evidence=[]],
  ['source mutation',m=>m.production_changes=1],
  ['open defect',m=>m.open_p1=1],
  ['next day already started',m=>m.next_day_started=true],
  ['wrong artifact hash',m=>m.artifacts[0].sha256='0'.repeat(64)],
  ['wrong artifact bytes',m=>m.artifacts[0].bytes++],
  ['empty artifacts',m=>m.artifacts=[]],
]) test(`rejects ${name}`,()=>{const m=fixture();mutate(m);assert.throws(()=>validateShape(m));});
