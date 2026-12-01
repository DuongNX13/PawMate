import assert from 'node:assert/strict';
export function talkBackReady(state) {
  return /Bound services:\{Service\[label=TalkBack[,\]]/.test(state.services)
    && /touchExplorationEnabled=true\b/.test(state.services)
    && state.touch === '1' && state.enabled === '1'
    && state.configured.split(':').includes('com.google.android.marvin.talkback/com.google.android.marvin.talkback.TalkBackService');
}
export async function awaitTalkBackReady({readState, now=()=>performance.now(), sleep=ms=>new Promise(r=>setTimeout(r,ms)), timeout=10000, record=()=>{}}) {
  const deadline=now()+timeout;let samples=0,last;
  while(now()<deadline) {
    last=await readState();record(last);samples=talkBackReady(last)?samples+1:0;
    if(samples>=2)return last;
    await sleep(Math.min(150,Math.max(0,deadline-now())));
  }
  assert.fail('TalkBack readiness deadline: bound, touch exploration, enabled/configured must agree');
}
