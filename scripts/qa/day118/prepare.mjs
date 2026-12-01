import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {ROOT,read,ref,inventory} from '../day113/reconcile.mjs';
import {fingerprint} from '../day116/evidence.mjs';
import {OUT,FAMILIES} from './baseline.mjs';
import {write,checkDelta} from './validate.mjs';

if(process.argv[2]==='prepare118'){
  const files=inventory();checkDelta(read(`${OUT}/baseline.json`).files,files);
  write('source-final-r2.json',{at:new Date().toISOString(),fingerprint:fingerprint(files),files});
  const tops=read(`${OUT}/visual-boards-accepted/index.json`);
  const risk=read(`${OUT}/risk-boards-accepted/index.json`);
  assert.equal(tops.length,17);assert.equal(risk.length,19);
  // Original-resolution boards were inspected, not image-generated or scaled.
  // Unchanged originals retain the earlier inspection, with explicit hash proof.
  const equivalence=tops.flatMap(b=>b.originals.map(p=>{
    const name=path.basename(p),older=`${OUT}/final-layout/${name}`;
    return{current:ref(p),previous:ref(older),same:ref(p).sha256===ref(older).sha256};
  }));
  const changed=equivalence.filter(p=>!p.same);
  assert.equal(changed.length,10);
  assert(changed.every(p=>/P1-10|P2-05|P2-09|P2-10/.test(p.current.path)));
  const originals=[...new Set([...tops,...risk].flatMap(b=>b.originals))];
  write('visual-review.json',{decision:'PASS',kind:'SELF_CHECK',at:new Date().toISOString(),families:FAMILIES,
    standard_originals:51,risk_originals:risk.reduce((n,b)=>n+b.originals.length,0),resized:false,
    inspected:['All17 top comparison boards at native pixel size','All19 scroll-end/dynamic/IME boards; latest P2-09 after inner-width correction','Pet/clinic focal point, Vietnamese CTA wrapping, top/bottom inset, scroll reachability and composer geometry'],
    findings_closed:['Fixed-height media crop across widths','Vet distance metric truncated at360','Photo Back/Share under24dp notch','Inner356dp image stage versus outer358dp card regression'],
    expected_behaviors:['Scrolling may move hero/earlier list content outside viewport; final content and actions remain reachable','Long collection previews intentionally ellipsize, unlike critical CTA text','Single-line comment input scrolls horizontally; chat composer wraps','Map/clock/API are declared doubles, not native tile/network/permission evidence'],
    equivalence,artifacts:[...originals,...tops.map(b=>b.board),...risk.map(b=>b.board)].map(ref),
    limits:'Implementation self-check only, not independent review or native acceptance'});
  console.log(JSON.stringify({source:files.length,fingerprint:fingerprint(files),visual_originals:originals.length,changed_top_originals:changed.length}));
}
