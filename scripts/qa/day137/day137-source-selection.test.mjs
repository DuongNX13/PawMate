import assert from 'node:assert/strict';
import { test } from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root=path.resolve(import.meta.dirname,'../../..');
const files=['notifications-proof-r9b','petrest-proof-r10b','vetlocal-proof-r13','adoptionlocal-proof-r15b','chatlocal-proof-r16d','rescuelocal-proof-r17','authlocal-proof-r14','preferences-proof-r7','persistence-proof-r6c','persistence-proof-r6e','public-proof-r8'];
function selected(file,value){
  const text=fs.readFileSync(path.join(root,'backend/scripts/day137-'+file+'.ts'),'utf8');
  const start=text.indexOf('const sourcePath='),end=text.indexOf('const checkSource',start);
  assert(start>=0&&end>start,'SOURCE_INITIALIZER_MISSING');
  const code=text.slice(start,end).replace('process.env.DAY137_SOURCE_MANIFEST',process.env.DAY137_SOURCE_SELECTION_COUNTERFACTUAL==='1'?'undefined':'process.env.DAY137_SOURCE_MANIFEST');
  let observed;
  const sandbox={assert,path,root,process:{env:{...(value===undefined?{}:{DAY137_SOURCE_MANIFEST:value})}},fs:{readFileSync:p=>{observed=p;return '{}';}}};
  vm.runInNewContext(code,sandbox,{timeout:1000});
  return observed;
}
for(const file of files){
  test(file+' uses exact explicit source and keeps historical fallback',()=>{
    assert.equal(selected(file,'output-evidence/security/day137/current-source.json'),path.join(root,'output-evidence/security/day137/current-source.json'));
    assert.match(selected(file,undefined),/source-manifest\.json$/);
  });
  test(file+' rejects traversal and absolute manifests before reads',()=>{
    for(const value of ['../source.json','a/../../source.json','C:/wrong/source.json','D:\\wrong\\source.json'])assert.throws(()=>selected(file,value),/UNSAFE_SOURCE_MANIFEST/);
  });
}
