import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {ROOT,ref} from '../day113/reconcile.mjs';
import {OUT} from './baseline.mjs';
import {write} from './validate.mjs';
if(process.argv[2]==='scan118'){
  const files=fs.readdirSync(path.join(ROOT,OUT)).filter(n=>/\.(stdout|stderr)\.log$/.test(n));
  const patterns=[/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/g,/\bsk_live_[A-Za-z0-9]{16,}/g,/\beyJ[A-Za-z0-9_-]{16,}\.[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{10,}\b/g];
  const hits=[];
  for(const f of files){const s=fs.readFileSync(path.join(ROOT,OUT,f),'utf8');patterns.forEach((re,i)=>{const count=[...s.matchAll(re)].length;if(count)hits.push({file:f,pattern:i,count});});}
  const data={at:new Date().toISOString(),decision:hits.length?'REVIEW_REQUIRED':'PASS',scope:'Retained command stdout/stderr; high-confidence private-key/live-token/JWT patterns only',files:files.map(f=>ref(`${OUT}/${f}`)),hits,raw_external_upload:false,limits:'Not a complete secret/PII audit. Local widget fixtures contain synthetic pet names and test data; no live account or browser used.'};
  write('secret-scan.json',data);assert.equal(hits.length,0,'Potential token; stop for redaction review');console.log(JSON.stringify({decision:data.decision,logs:files.length}));
}
