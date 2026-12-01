// Replay the frozen acceptance tests against their exact historical document
// version. Publication is additive; no product/runtime evidence is substituted.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const original=fs.readFileSync.bind(fs);
const out='output-evidence/security/day137/d137-full-closure-20261007/final-campaign-preflight-20261009/product-missing-object-20261012';
const read=p=>JSON.parse(original(p,'utf8'));
const receipt=read(out+'/publication-validation.json');
assert.equal(receipt.verdict,'PASS_DAY137_PUBLICATION_AND_EXACT_VERSION_BINDING');
const roadmap=read(out+'/publication-baseline.json').historicalRoadmapReference;
const binding=receipt.allowedAdditivePublications.find(x=>x.after.path===roadmap.path);
assert(binding);
const hash=b=>createHash('sha256').update(b).digest('hex');
const current=original(roadmap.path),historical=original(binding.before.path);
assert.equal(hash(current),binding.after.sha256);assert.equal(current.length,binding.after.bytes);
assert.equal(hash(historical),roadmap.sha256);assert.equal(historical.length,roadmap.bytes);
const target=path.resolve(roadmap.path);
fs.readFileSync=function(p,options){
 if(typeof p==='string'&&path.resolve(p)===target){const encoding=typeof options==='string'?options:options?.encoding;return encoding?historical.toString(encoding):Buffer.from(historical);}
 return original(p,options);
};
