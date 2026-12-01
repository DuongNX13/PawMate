import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';

const root=path.resolve(import.meta.dirname,'../../..');
const suffix=process.argv[2]??'validator-tests';
if(!/^validator-tests(?:-r\d+)?$/.test(suffix)) throw new Error('Invalid output suffix');
const out=path.join(root,'output-evidence/security/day136/cloud-final-20261001-r2',suffix);
if(fs.existsSync(out)) throw new Error('Preserve first run: validator output already exists');
fs.mkdirSync(out,{recursive:true});
const run=(name,args)=>{
  const result=spawnSync(process.execPath,args,{cwd:root,encoding:'utf8',timeout:30000});
  fs.writeFileSync(path.join(out,`${name}.stdout.log`),result.stdout??'');
  fs.writeFileSync(path.join(out,`${name}.stderr.log`),result.stderr??'');
  return {name,command:[process.execPath,...args],exitCode:result.status,error:result.error?.message??null};
};
const green=run('green',['--test','scripts/qa/day136/validate-day136-closure.test.mjs','scripts/qa/day136/validate-day136-final.test.mjs']);
const source=fs.readFileSync(path.join(root,'scripts/qa/day136/validate-day136-final.mjs'),'utf8');
const target="validateFutureDefaults(after) &&\n    same(after.future_function_defaults,[{owner_name:'postgres',global_public_execute:false}])";
if(source.split(target).length!==2) throw new Error('Counterfactual mutation target is not unique');
const mutated=source.replace(target,'true').replace("'./validate-day136-closure.mjs'",JSON.stringify(pathToFileURL(path.join(root,'scripts/qa/day136/validate-day136-closure.mjs')).href));
fs.writeFileSync(path.join(out,'mutated-validator.mjs'),mutated);
const testSource=fs.readFileSync(path.join(root,'scripts/qa/day136/validate-day136-final.test.mjs'),'utf8')
  .replace("'./validate-day136-final.mjs'","'./mutated-validator.mjs'")
  .replace("new URL('../../../',import.meta.url)",JSON.stringify(pathToFileURL(root+path.sep).href));
fs.writeFileSync(path.join(out,'mutated-test.mjs'),testSource);
const red=run('red',['--test',path.join(out,'mutated-test.mjs')]);
const redText=fs.readFileSync(path.join(out,'red.stdout.log'),'utf8');
const result={schemaVersion:1,kind:'isolated_validator_counterfactual_not_cloud_evidence',
  green,red,originalSourceUnchanged:fs.readFileSync(path.join(root,'scripts/qa/day136/validate-day136-final.mjs'),'utf8')===source,
  verdict:green.exitCode===0&&red.exitCode===1&&redText.includes('counterfactual PUBLIC default leak is rejected')?'PASS':'FAIL'};
fs.writeFileSync(path.join(out,'result.json'),JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify(result));
process.exitCode=result.verdict==='PASS'?0:1;
