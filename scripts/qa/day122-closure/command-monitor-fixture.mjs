// Bounded synthetic process fixtures; never launches Android or a build.
import fs from 'node:fs';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const [mode,receipt]=process.argv.slice(2);
if(mode==='inherit') {
  const child=spawn(process.execPath,[fileURLToPath(import.meta.url),'leaf',receipt],{stdio:'inherit',windowsHide:true});
  fs.writeFileSync(receipt,JSON.stringify({pid:child.pid,parent:process.pid,mode,started_at:new Date().toISOString()})+'\n',{flag:'wx'});
  child.unref();
  console.log('PARENT_EXIT_ZERO');
} else if(mode==='leaf') {
  console.log('LEAF_HOLDS_PIPE');
  setTimeout(()=>{console.log('LEAF_DONE');fs.writeFileSync(receipt+'.done','natural exit\n',{flag:'wx'});},4000);
} else if(mode==='hold') {
  console.log('ROOT_HOLDS');
  setTimeout(()=>console.log('ROOT_DONE'),4000);
} else if(mode==='zero'||mode==='seven') {
  console.log('STDOUT_RETAINED');console.error('STDERR_RETAINED');process.exitCode=mode==='seven'?7:0;
} else {throw new Error('Unknown fixture mode');}
