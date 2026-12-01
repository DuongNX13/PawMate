import fs from 'node:fs';import assert from 'node:assert/strict';
const copies=[['backend/scripts/day137-petrest-proof-r10b.ts','backend/scripts/day137-vetlocal-proof-r11.ts'],['backend/scripts/day137-petrest-budget-r10.mjs','backend/scripts/day137-vetlocal-budget-r11.mjs'],['scripts/qa/day137/Invoke-Day137PetRestMatrix-r10b.ps1','scripts/qa/day137/Invoke-Day137VetLocalMatrix-r11.ps1'],['scripts/qa/day137/prepare-day137-petrest-r10.mjs','scripts/qa/day137/prepare-day137-vetlocal-r11.mjs']];
for(const [from,to] of copies){assert(!fs.existsSync(to));let s=fs.readFileSync(from,'utf8').replaceAll('petrest','vetlocal').replaceAll('PetRest','VetLocal').replaceAll('r10b','r11').replaceAll('r10','r11').replaceAll('20261002-r11','20261005-r11');
if(to.endsWith('budget-r11.mjs'))s=s.replaceAll('150','220');
if(to.includes('prepare-day'))s=s.replace("'d137-notifications-20261002-r9'","'d137-notifications-20261002-r9','d137-petrest-20261002-r10'");
fs.writeFileSync(to,s,{flag:'wx'});}console.log('NEW_VET_LOCAL_COPIES_OLD_FROZEN_UNCHANGED');
