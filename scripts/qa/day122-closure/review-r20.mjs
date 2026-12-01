import fs from 'node:fs';
import path from 'node:path';
import {ROOT, ref} from '../day113/reconcile.mjs';
const rel='output-evidence/ui-v033-v034-runtime/day-122/closure-20261102-r20';
const stages=['adoption-profile','my-adoption-requests','shelter-chat','chat-quick-reply-draft'];
const review={at:new Date().toISOString(),independent_review:false,
 images:stages.map((stage,i)=>ref(`${rel}/native/tb-adoption-chat-360/${i+1}-${stage}.png`)),
 method:'Primary-agent visual self-check of all four native PNGs, one at a time.',
 observations:[
  'Profile: identity, image, back/share and fixed adoption CTA visible; lower card content continues in scroll region. Not a full-scroll acceptance proof.',
  'Requests: one synthetic request and both row actions visible, no obvious clipping in captured viewport.',
  'Chat initial: large context header, privacy notice, horizontal quick replies and composer visible; message list extends below viewport. Last quick reply partly outside horizontal viewport; not by itself a clipping defect.',
  'Chat draft: exact draft Dat lich hen with Vietnamese diacritics visible; real Android keyboard open; send remains visible above keyboard; context is scrolled only to its initial position.'
 ],
 limits:'No screenshot after Send; no sent-bubble visibility, TalkBack, native typing, full responsive matrix or live backend acceptance. Test failed before checkpoint 5. Do not mark the journey PASS.'};
fs.writeFileSync(path.join(ROOT,rel,'visual-self-check.json'),JSON.stringify(review,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({images:review.images.length,independent_review:false}));
