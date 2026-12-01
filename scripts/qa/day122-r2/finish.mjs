import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {abs,save} from './init.mjs';
const adb='C:/Users/duongnx/AppData/Local/Android/Sdk/platform-tools/adb.exe';
const root='D:/My Playground/PawMate';
function command(name,args,timeout=20000,binary=false){
 const start=new Date().toISOString();
 let stdout,stderr='',exit=0;
 try{stdout=execFileSync(adb,['-s','emulator-5556',...args],{timeout,maxBuffer:40e6,encoding:binary?undefined:'utf8',stdio:['ignore','pipe','pipe']});}
 catch(e){stdout=e.stdout??'';stderr=String(e.stderr??e.message);exit=e.status??-1;}
 fs.writeFileSync(abs(`final-${name}.${binary?'png':'stdout.log'}`),stdout,{flag:'wx'});
 fs.writeFileSync(abs(`final-${name}.stderr.log`),stderr,{flag:'wx'});
 save(`final-${name}.result.json`,{start,end:new Date().toISOString(),args,exit_code:exit});
 if(exit!==0)throw Error(`Nonzero ${name}: ${exit}; first failure retained`);
 return binary?stdout:stdout.trim();
}
if(process.argv[2]==='smoke'){
 const apk=path.join(root,'output-evidence/ui-v033-v034-runtime/day-121/closure-20261020-r2/production-debug.apk');
 command('font-smoke',['shell','settings','put','system','font_scale','1.0']);
 command('install',['install','-r',apk],120000);
 const remote=command('package-path',['shell','pm','path','com.pawmate.pawmate_mobile']).replace(/^package:/,'');
 if(!/^\/data\/app\/.+\/base.apk$/.test(remote))throw Error('Unexpected package path');
 const hash=command('installed-hash',['shell','sha256sum',remote]);
 if(!hash.startsWith('90f6150bd3846a8c44df8d0e913f16af7e60cfa18723039b39d91a702493e5bc'))throw Error('Installed hash mismatch');
 command('force-stop',['shell','am','force-stop','com.pawmate.pawmate_mobile']);
 command('launch',['shell','am','start','-W','-n','com.pawmate.pawmate_mobile/.MainActivity'],30000);
 await new Promise(r=>setTimeout(r,1500));
 command('production-native',['exec-out','screencap','-p'],15000,true);
 command('ui-dump',['shell','uiautomator','dump','/sdcard/day122-r2-final.xml'],15000);
 command('ui-read',['shell','cat','/sdcard/day122-r2-final.xml']);
 command('before-back',['shell','dumpsys','activity','activities']);
 command('back',['shell','input','keyevent','KEYCODE_BACK']);
 await new Promise(r=>setTimeout(r,600));
 command('after-back',['shell','dumpsys','activity','activities']);
 save('production-smoke.json',{installed_hash_matches:true,cold_launch:'EXECUTED',back:'DISPATCHED_OUTCOME_REVIEW_REQUIRED',scope:'Unauthenticated immutable production APK, not TalkBack/permission proof'});
}
if(process.argv[2]==='collect'){
 const log=command('logcat',['logcat','-d','-v','threadtime']);
 const findings=log.split(/\r?\n/).filter(s=>/FATAL EXCEPTION|ANR in |Fatal signal|E\/flutter|PlatformException|AndroidRuntime.*Exception/.test(s));
 save('diagnostic-candidates.json',{matches:findings.length,lines:findings,decision:findings.length?'REVIEW_REQUIRED':'NO_MATCH_IN_RETAINED_BUFFER',scope:'Retained logcat ring buffer only; not proof of complete history'});
 for(const kind of ['accessibility','package','location'])command(kind,['shell','dumpsys',kind,...(kind==='package'?['com.pawmate.pawmate_mobile']:[])]);
 command('remove-temporary',['shell','rm','-f','/sdcard/day122-r2-final.xml']);
}
