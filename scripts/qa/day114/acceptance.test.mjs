import assert from 'node:assert/strict';
import {validate} from './acceptance.mjs';

const sha='a'.repeat(64);
const valid={day:114,next_day_started:false,source_fingerprint:sha,
  quality:{full_exit:0,capture_exit:0,analyze_exit:0,build_exit:0,line_coverage:86,new_skips:0,source_fingerprint:sha},
  rows:Array.from({length:14},(_,i)=>{
    const id=`ST-${String(i+1).padStart(2,'0')}`;
    return {id,verdict:'PASS',owner:'Actual owner',trigger:'Actual response',recovery:'Real CTA',
      test_id:'Production owner test',source:'lib/owner.dart',actual:'Verified outcome',source_fingerprint:sha,
      proof_kind:'WIDGET_WITH_DECLARED_DOUBLES',
      screenshot:{viewport:{width:390,height:844},metadata:{id,test:'Production owner test',kind:'production-owner-widget-with-declared-test-doubles'},
        png:{bytes:2048,sha256:sha}},visual_review:{status:'PASS',mode:'SELF_CHECK'}};
  })};
assert.equal(validate(valid,{checkFiles:false}).decision,'PASS');
const mutations=[
  m=>m.rows.pop(),m=>m.rows[1].id=m.rows[0].id,m=>m.rows[0].recovery='',
  m=>m.rows[0].verdict='NOT_RUN',m=>m.rows[0].proof_kind='SYNTHETIC_TEMPLATE',
  m=>m.rows[0].source_fingerprint='b'.repeat(64),m=>m.quality.full_exit=1,
  m=>m.quality.line_coverage=79,m=>m.quality.new_skips=1,
  m=>m.rows[0].screenshot.png.sha256='bad',m=>m.rows[0].screenshot.metadata.test='Other test',
  m=>m.rows[0].visual_review.status='REVIEW_REQUIRED',m=>m.next_day_started=true,
];
for(const mutate of mutations) {const m=structuredClone(valid);mutate(m);assert.throws(()=>validate(m,{checkFiles:false}));}
console.log(JSON.stringify({positive:1,negative:mutations.length,total:mutations.length+1,decision:'PASS'}));
