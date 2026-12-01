import test from 'node:test';import assert from 'node:assert/strict';
import {loadNotificationsPack,validateNotificationsPack} from './validate-day137-notifications-r9b.mjs';
const pack=()=>loadNotificationsPack(process.cwd(),'output-evidence/security/day137/d137-local-notifications-20261002-r9b');
test('real90-case positive pack,independent SQL and cleanup accepted',()=>{const v=validateNotificationsPack(pack());assert.equal(v.verdict,'PASS_NOTIFICATIONS_SLICE',JSON.stringify(v.errors));assert.equal(v.assertions,7358);});
test('missing case,wrong source/exit/cleanup/fixture recipe rejected',()=>{for(const change of [s=>s.results.cases.pop(),s=>s.summary.apiExit=1,s=>s.cleanup.dataRemoved=false,s=>s.fixture.sourceFingerprint='other',s=>s.plan.cases[0].url+='/other']){const s=pack();change(s);assert.equal(validateNotificationsPack(s).verdict,'PARTIAL');}});
test('raw hash,coherent SQL,DB collateral effect,foreign result,read state corruption rejected',()=>{
  for(const mutation of ['hash','sql','effect','foreign','read']){const s=pack(),load=s.loadReference;
    if(mutation==='hash')s.results.cases[0].sqlRef.sha256='0'.repeat(64);
    else s.loadReference=ref=>{const v=load(ref);if(mutation==='sql'&&v.query){v.query='SELECT jsonb_object_agg(name,value) FROM other;';v.command[v.command.length-1]=v.query;}if(mutation==='effect'&&v.after)v.after.outbox_events.count++;if(mutation==='foreign'&&v.responses?.[0]?.body?.data?.items?.[0])v.responses[0].body.data.items[0].userId='foreign';if(mutation==='read'&&v.rowsAfter&&v.state==='baseline'&&v.url.endsWith('/read'))v.rowsAfter.notifications[0].read_at=null;return v;};
    assert.equal(validateNotificationsPack(s).verdict,'PARTIAL',mutation);
  }
});
