// One mechanical copy adaptation, not edits to frozen R8 sources.
import fs from 'node:fs';import assert from 'node:assert/strict';
for(const p of ['backend/scripts/day137-notifications-proof-r9.ts','backend/scripts/day137-notifications-budget-r9.mjs','scripts/qa/day137/Invoke-Day137NotificationsMatrix-r9.ps1','scripts/qa/day137/prepare-day137-notifications-r9.mjs']){
  let s=fs.readFileSync(p,'utf8');assert(s.includes('r8'),'ONLY_UNADAPTED_COPY');
  s=s.replaceAll('public','notifications').replaceAll('Public','Notifications').replaceAll('r8','r9').replaceAll('R8','R9');
  if(p.endsWith('budget-r9.mjs'))s=s.replace('runtimeCallsMax, 80','runtimeCallsMax, 200').replace('runtimeMinutesMax, 20','runtimeMinutesMax, 30').replace('now + 20 *','now + 30 *').replace('state.total < 80','state.total < 200');
  if(p.endsWith('.ps1'))s=s.replace('1200000','1800000').replace('20-minute','30-minute');
  if(p.includes('prepare-'))s=s.replace("'d137-preferences-20261002-r7'","'d137-preferences-20261002-r7','d137-public-20261002-r8'");
  fs.writeFileSync(p,s);
}
console.log('MECHANICAL_COPY_ADAPTATION_COMPLETE');
