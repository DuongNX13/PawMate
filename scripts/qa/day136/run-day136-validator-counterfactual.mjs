import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
const root=path.resolve(import.meta.dirname,'../../..');
const out=path.join(root,'output-evidence/security/day136/cloud-closure-20261001-r1/validator-counterfactual');
if(fs.existsSync(out)) throw new Error('Counterfactual output must be fresh');
fs.mkdirSync(out,{recursive:true});
const source=fs.readFileSync(path.join(import.meta.dirname,'validate-day136-closure.mjs'),'utf8');
const start=source.indexOf('export function validateFutureDefaults(data) {');
const end=source.indexOf('\nexport function validateEffectivePrivileges',start);
if(start<0||end<0) throw new Error('Controlled mutation anchor missing');
fs.writeFileSync(path.join(out,'validate-day136-closure.mjs'),source.slice(0,start)+
  'export function validateFutureDefaults(data) { return true; }\n'+source.slice(end));
fs.copyFileSync(path.join(import.meta.dirname,'validate-day136-closure.test.mjs'),path.join(out,'validate-day136-closure.test.mjs'));
const red=spawnSync(process.execPath,['--test',path.join(out,'validate-day136-closure.test.mjs')],{encoding:'utf8'});
fs.writeFileSync(path.join(out,'red.stdout.log'),red.stdout??'');
fs.writeFileSync(path.join(out,'red.stderr.log'),red.stderr??'');
const green=spawnSync(process.execPath,['--test',path.join(import.meta.dirname,'validate-day136-closure.test.mjs')],{encoding:'utf8'});
fs.writeFileSync(path.join(out,'green.stdout.log'),green.stdout??'');
fs.writeFileSync(path.join(out,'green.stderr.log'),green.stderr??'');
const result={schemaVersion:1,mutation:'omit future-function default acceptance check',
  redExit:red.status,greenExit:green.status,syntheticUnitFixture:true,
  verdict:red.status!==0&&green.status===0&&/future function PUBLIC EXECUTE leak blocks acceptance/.test(red.stdout??'')?'PASS':'FAIL'};
fs.writeFileSync(path.join(out,'red-green.json'),JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify(result));
process.exitCode=result.verdict==='PASS'?0:1;
