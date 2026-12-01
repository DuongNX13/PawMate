import fs from 'node:fs';
import assert from 'node:assert/strict';
import {BASE,OUT,NEW,ref} from './acceptance.mjs';
const secretPatterns=[/\bsb_secret_[A-Za-z0-9_-]{10,}/,/\bsk_live_[A-Za-z0-9]{10,}/,/\beyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{12,}/,/-----BEGIN (?:RSA |EC )?PRIVATE KEY-----/];
assert(secretPatterns.some(re=>re.test('sb_'+'secret_'+'x'.repeat(20))));
const email=/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
const files=[NEW,OUT].flatMap(dir=>fs.readdirSync(dir,{withFileTypes:true}).filter(d=>d.isFile()&&/\.(json|log|md)$/.test(d.name)).map(d=>dir+'/'+d.name));
const findings=[];
for(const p of files){const t=fs.readFileSync(p,'utf8');if(secretPatterns.some(re=>re.test(t)))findings.push({path:p,kind:'SECRET_PATTERN'});
 for(const e of t.match(email)??[])if(!/\.(?:test|invalid)$/i.test(e))findings.push({path:p,kind:'NON_FIXTURE_EMAIL'});
 if(/[?&]token=(?!\[REDACTED\]|%5BREDACTED%5D)/i.test(t))findings.push({path:p,kind:'UNREDACTED_QUERY_TOKEN'});
}
const result={verdict:findings.length?'FAIL':'PASS_MINIMAL_SECRET_PII_PATTERN_SCAN_NOT_EXHAUSTIVE',positiveControl:true,files:files.map(ref),findings,scope:'New private and correction top-level retained text; historical native scan remains version-bound',historical:ref(BASE+'/final-campaign-preflight-20261009/execution-20261012-0905/native5-share-scan.json'),limitations:'Pattern detection is not exhaustive privacy certification; public synthetic fixture coordinates and .test/.invalid emails allowed. Raw evidence not uploaded.',rawUploaded:false};
fs.writeFileSync(OUT+'/share-scan-final.json',JSON.stringify(result,null,2)+'\n',{flag:'wx'});
assert.equal(findings.length,0,'SECRET_OR_PII_PATTERN_FOUND');console.log(JSON.stringify({files:files.length,findings:findings.length}));
