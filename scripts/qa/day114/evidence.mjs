import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {ROOT,ref,read,inventory} from '../day113/reconcile.mjs';

export const OUT=path.join(ROOT,'output-evidence/ui-v033-v034-runtime/day-114/run-20261013-111723');
export {ROOT,ref,read,inventory};
export function write(name,value) {
  fs.writeFileSync(path.join(OUT,name),JSON.stringify(value,null,2)+'\n',{flag:'wx'});
}
if(process.argv[2]==='start') {
  assert(!fs.existsSync(OUT),'Require fresh evidence directory');
  const gate=read('docs/management/gates/D113-EXIT-20261013.json');
  assert.equal(gate.decision,'PASS');assert.equal(gate.open_p0,0);assert.equal(gate.open_p1,0);
  const seal=read('output-evidence/ui-v033-v034-runtime/day-113/run-20261013-105020-r2/publication-seal.json');
  seal.files.forEach(r=>assert.deepEqual(ref(r.path),r));
  const previous=read('output-evidence/ui-v033-v034-runtime/day-113/run-20261013-105020-r2/source-final.json');
  const files=inventory();
  assert.equal(JSON.stringify(files),JSON.stringify(read(previous.baseline.path).files),'Source differs from verified Day113 baseline');
  const extract=read('output-evidence/ui-v033-v034-runtime/day-81/windows/source/srs-readonly-extract.json');
  const states=[];
  for(const [phase,book] of Object.entries(extract.workbooks)) {
    assert.equal(ref(book.path).sha256,book.sha256);
    for(const row of book.sheets.State_Coverage.extractedRows) {
      const [id,name,trigger,expected,owners,rules,image]=row.values;
      if(/^ST-(0[1-9]|1[0-4])$/.test(id)) states.push({phase,id,name,trigger,expected,owners,rules,image});
    }
  }
  assert.equal(new Set(states.map(s=>s.id)).size,14);
  fs.mkdirSync(OUT,{recursive:true});
  write('baseline.json',{day:114,run_id:path.basename(OUT),captured_at:new Date().toISOString(),
    head:execFileSync('git',['rev-parse','HEAD'],{cwd:ROOT,encoding:'utf8'}).trim(),
    dependency:ref('docs/management/gates/D113-EXIT-20261013.json'),files,
    protected:[ref('mobile/lib/core/widgets/pawmate_bottom_nav.dart'),ref('mobile/pubspec.lock'),
      ref('mobile/lib/app/router/app_router.dart'),ref('docs/management/gates/D137-SECURITY-EXIT-20261012-R34.json')],
    external_writes:0,next_day_started:false});
  write('srs-core-states.json',{extract:ref('output-evidence/ui-v033-v034-runtime/day-81/windows/source/srs-readonly-extract.json'),states});
  console.log(JSON.stringify({dependency:'PASS',source_files:files.length,states:14,output:OUT}));
}
