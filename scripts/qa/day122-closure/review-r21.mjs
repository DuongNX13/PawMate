import fs from 'node:fs';
import path from 'node:path';
import {ROOT,ref} from '../day113/reconcile.mjs';
const rel='output-evidence/ui-v033-v034-runtime/day-122/closure-20261102-r21';
const stages=['adoption-profile','my-adoption-requests','shelter-chat','chat-quick-reply-draft','chat-quick-reply-sent','chat-composed-message-sent'];
const review={at:new Date().toISOString(),independent_review:false,
 images:stages.map((s,i)=>ref(`${rel}/native/tb-adoption-chat-360/${i+1}-${s}.png`)),
 method:'Primary-agent direct self-check of all six original-resolution native PNGs; no independent-review claim',
 observations:[
  'Profile identity, image and fixed adoption CTA visible; card body continues in scroll region. Not a full-scroll or complete responsive proof.',
  'One synthetic request row and both actions visible; title and Back safely inside current viewport.',
  'Chat initial context, privacy, quick-reply strip and empty composer visible. Last horizontal quick reply continues offscreen; required horizontal proof remains missing.',
  'Exact draft Đặt lịch hẹn, enabled Send and real Android keyboard visible; composer stays above keyboard.',
  'After Send, exact Đặt lịch hẹn bubble and fixture time16:01 visible in message list; composer empty/Send disabled above real keyboard.',
  'Both sent bubbles visible with exact QA composed message and fixture time16:02; empty composer and disabled Send remain above real keyboard. Message-list scroll deliberately clips preceding privacy text, not an unobserved full-page PASS.'
 ],
 limits:'6/7 stages only: no final Back screenshot. Actions are Flutter test APIs, not real typing/TalkBack or live backend. Native test fails at TestTextInput.hide isRegistered assertion before Back.'};
fs.writeFileSync(path.join(ROOT,rel,'visual-self-check.json'),JSON.stringify(review,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({images:6,independent_review:false}));
