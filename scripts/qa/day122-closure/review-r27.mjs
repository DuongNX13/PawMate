// PM visual self-check recorded after viewing each unique original PNG.
import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';
import {ROOT,read,ref} from '../day113/reconcile.mjs';import {rows} from './fixture-plan-r27.mjs';
const rel='output-evidence/ui-v033-v034-runtime/day-122/closure-20261110-r27';
const observations={
 'dt01-360':'Correct Golden Retriever dog image matches Chó/Golden Retriever; avatar centered, breed wraps at word boundary. Identity, six basic tiles, edit icon and return CTA fully visible inside native status/home insets. All three stage PNGs hash-identical because entire body fits.',
 'dt01-390':'Dog avatar and dog metadata agree; centered crop, one-line breed, six complete info tiles and return CTA all visible with safe margins. Three stage PNGs identical; no missing scroll content.',
 'dt01-430':'Same corrected dog binding; identity and six tiles aligned, readable values, complete return CTA, no overlap with status/navigation bars. Body fits without scroll; three identical PNGs.',
 'dt02-360':'Correct centered dog avatar/camera, Dog selected, Golden Retriever metadata. Top and overlapping scrolled end jointly expose name, species, breed, birth date, weight, coat and microchip. Partial upper field during normal scroll is not text overflow. Fixed Update CTA remains clear of content/home indicator. Middle=end hash; two unique frames reviewed.',
 'dt02-430':'Dog/avatar metadata agree. All fields, two-column breed/date and weight/coat rows, microchip and fixed Update CTA fit completely; camera badge does not obscure dog face. Three identical stage PNGs, no clipping or overlap.',
 'dt08-360':'Actual modal review sheet with title Kiểm tra tin báo mất, pet/time/features/nickname/media summary, contact/privacy switches, confirmation checkbox, Confirm publish and Back edit. Top+overlapping end cover all sheet content; CTA below initial fold reachable by owning scroll. Neither CTA clipped at end; original form correctly dimmed behind modal. No publish action executed.',
 'dt08-430':'Exact review sheet rather than source form. Full summary and privacy rows readable; top begins summary, end overlaps from identity and exposes both complete publish/edit CTAs safely above home inset. Offscreen CTA in initial scroll position is not permanent obstruction. No business publish or backend claim.',
};
const reviewed=rows.map(row=>{
 const root=rel+'/native/'+row.slug,rt=read(root+'/runtime-result.json');assert.equal(rt.failure,null);assert.equal(rt.exit_code,0);assert.equal(rt.checkpoints,3);
 const evidence=['top','middle','end'].map((stage,i)=>ref(root+`/${i+1}-${stage}.png`));
 return{id:row.id,verdict:'PASS',scope:'STATIC_VISUAL_CORRECTED_FIXTURE_ONLY',observation:observations[row.slug],evidence,unique_pngs:new Set(evidence.map(p=>p.sha256)).size,talkback:false,native_action_acceptance:false};
});
fs.writeFileSync(path.join(ROOT,rel,'visual-review.json'),JSON.stringify({at:new Date().toISOString(),reviewer:'PM_SELF_CHECK_NOT_INDEPENDENT',method:'Viewed original source PNGs; duplicate stages recognized by SHA256, not assumed unique coverage',rows:reviewed,limits:'Static layout and fixture/screen identity only; no genuine TalkBack, backend, permission, IME or full-Day acceptance'},null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({visual_rows:reviewed.length,checkpoints:21,unique_pngs:reviewed.reduce((n,r)=>n+r.unique_pngs,0)}));
