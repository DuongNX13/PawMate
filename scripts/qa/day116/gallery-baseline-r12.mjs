import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {ROOT,read,ref,inventory} from '../day113/reconcile.mjs';
import {verifyArtifact} from '../day115/validate.mjs';
import {fingerprint} from './evidence.mjs';
const OUT='output-evidence/ui-v033-v034-runtime/day-116/closure-20261015-r12';
const allowed=['mobile/lib/features/pets/presentation/create_pet_screen.dart','mobile/lib/features/rescue/application/rescue_create_provider.dart'];
const old=read('output-evidence/ui-v033-v034-runtime/day-116/closure-20261015-r11/baseline.json');
old.protected.forEach(verifyArtifact);const files=inventory();
assert(!fs.existsSync(path.join(ROOT,OUT)));fs.mkdirSync(path.join(ROOT,OUT));
const backupPaths=[...allowed,'mobile/test/features/day116_media_permission_witness_test.dart','docs/management/pawmate_execution_ledger_v1_1_2026-07-13.md'];
const backups=backupPaths.map(p=>{const out=`${OUT}/before/${p}`;fs.mkdirSync(path.dirname(path.join(ROOT,out)),{recursive:true});fs.copyFileSync(path.join(ROOT,p),path.join(ROOT,out),fs.constants.COPYFILE_EXCL);return {original:ref(p),copy:ref(out)};});
const data={day:116,at:new Date().toISOString(),source_fingerprint:fingerprint(files),files,backups,
  production_allowlist:allowed,protected:files.filter(p=>!p.path.startsWith('mobile/test/')&&!allowed.includes(p.path)),
  authority:'User tiep tuc in direct response to D116-P03 narrow two-file deviation request. Permission feedback/draft/late-result guard only; no redesign/router/business/API/backend/flags/assets/lock changes.',
  red:['result.json','stdout.log','stderr.log'].map(s=>ref(`output-evidence/ui-v033-v034-runtime/day-116/closure-20261015-r11/media-permission-witness-r11.${s}`)),next_day_started:false};
fs.writeFileSync(path.join(ROOT,OUT,'baseline.json'),JSON.stringify(data,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({baseline:'PASS',files:files.length,OUT,allowed}));
