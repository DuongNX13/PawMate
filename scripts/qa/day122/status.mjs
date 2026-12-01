import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {ROOT,read,ref,inventory} from '../day113/reconcile.mjs';
import {fingerprint} from '../day116/evidence.mjs';
import {OUT,responsiveInventory,write} from './entry.mjs';
import {validateRuntimeResult} from './runtime-result.mjs';
export function readReportHeader(file) {
  const fd=fs.openSync(file,'r');
  const b=Buffer.alloc(1024*1024);
  const size=fs.readSync(fd,b,0,b.length,0);fs.closeSync(fd);
  const prefix=b.subarray(0,size).toString('utf8');
  const index=prefix.indexOf('"screenshots":');
  if(index>=0) return JSON.parse(prefix.slice(0,index).replace(/,\s*$/,'')+'}');
  if(fs.statSync(file).size>size) throw new Error('Metadata exceeds bounded prefix');
  return JSON.parse(prefix);
}
if(process.argv[2]==='checkpoint122') {
  const name=process.argv[3];if(!/^checkpoint-r\d+$/.test(name))throw Error('Fresh checkpoint ID required');
  const baseline=read(`${OUT}/baseline.json`);
  const source=fingerprint(inventory());
  if(source!==baseline.source_fingerprint)throw Error('Protected source drift');
  const rows=responsiveInventory();
  const batches=[];
  for(const batch of ['runtime-390','runtime-360-independent','runtime-430-independent']) {
    const p=path.join(ROOT,OUT,`${batch}-captures/response.json`);
    if(!fs.existsSync(p))continue;
    const report=readReportHeader(p);
    for(const actual of report.rows) {
      const row=rows.find(r=>r.id===actual.id);if(!row)throw Error('Unknown row');
      Object.assign(row,{runtime:'ASSERTIONS_PASS',actual,verdict:'INCONCLUSIVE',visual_review:'CAPTURE_PIPELINE_DEFECT',receipt:ref(`${OUT}/${batch}.result.json`)});
    }
    const expected=rows.filter(r=>r.viewport[0]===report.viewport[0] && !['P2-09','P2-10','DT-10'].includes(r.family) && !r.text_scale).map(r=>r.id);
    if(batch!=='runtime-390')validateRuntimeResult(report,expected,fs.readFileSync(path.join(ROOT,OUT,`${batch}.stdout.log`),'utf8'));
    batches.push({batch,rows:report.rows.length,scope:'RUNTIME_ONLY_VISUAL_NOT_ACCEPTED'});
  }
  const counts={runtime_assertions:rows.filter(r=>r.runtime==='ASSERTIONS_PASS').length,accepted:0,required:113};
  const status={day:122,at:new Date().toISOString(),decision:'PARTIAL',source_fingerprint:source,production_unchanged:true,day123_started:false,batches,counts,rows,talkback:{required:7,accepted:0,status:'NOT_RUN',input_tool_observation:'Mobile MCP reported devices=[] while owned ADB emulator remains reachable; no remote allocation'},blockers:[{id:'H-FIXTURE',classification:'TEST_DEFECT',families:['P2-09','P2-10','DT-10'],detail:'Host-only image absent; one correction copied to cache but Android Dart systemTemp is code_cache. Branch stopped after failed correction; original logs retained.'},{id:'H-CAPTURE',classification:'TEST_DEFECT',detail:'Original-resolution review of Home/Vet/Rescue and Home360 captures shows Test starting or black; surface conversion performed before app render. Runtime assertions are separate, not visual PASS.'}]};
  write(`${name}.json`,status);
  console.log(JSON.stringify({checkpoint:name,...counts,batches}));
}
