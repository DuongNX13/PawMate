import fs from 'node:fs';import assert from 'node:assert/strict';
const copies=[['backend/scripts/day137-public-proof-r8.ts','backend/scripts/day137-petrest-proof-r10.ts'],['backend/scripts/day137-public-budget-r8.mjs','backend/scripts/day137-petrest-budget-r10.mjs'],['scripts/qa/day137/Invoke-Day137PublicMatrix-r8.ps1','scripts/qa/day137/Invoke-Day137PetRestMatrix-r10.ps1'],['scripts/qa/day137/prepare-day137-public-r8.mjs','scripts/qa/day137/prepare-day137-petrest-r10.mjs']];
for(const [from,to] of copies){assert(!fs.existsSync(to));let s=fs.readFileSync(from,'utf8').replaceAll('day137-public','day137-petrest').replaceAll('d137-public','d137-petrest').replaceAll('buildPublicPlan','buildPetRestPlan').replaceAll('validatePublicCase','validatePetRestCase').replaceAll('PublicMatrix','PetRestMatrix').replaceAll('r8','r10');
  if(to.endsWith('budget-r10.mjs'))s=s.replace('runtimeCallsMax, 80','runtimeCallsMax, 150').replace('runtimeMinutesMax, 20','runtimeMinutesMax, 30').replace('now + 20 *','now + 30 *').replace('state.total < 80','state.total < 150');
  if(to.endsWith('.ps1'))s=s.replace('1200000','1800000').replace('20-minute','30-minute');
  if(to.includes('prepare-day'))s=s.replace("'d137-preferences-20261002-r7'","'d137-preferences-20261002-r7','d137-public-20261002-r8','d137-notifications-20261002-r9'");
  fs.writeFileSync(to,s,{flag:'wx'});
}console.log('ISOLATED_MECHANICAL_COPIES_CREATED');
