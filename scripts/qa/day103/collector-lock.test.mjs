import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn,spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const script=(process.env.DAY103_TEST_LOCK_SCRIPT??fileURLToPath(new URL('./Day103CollectorLock.ps1',import.meta.url))).replaceAll("'","''");
const prefix=`. '${script}'; $ErrorActionPreference='Stop'; `;
test('collector lock excludes competing process, permits other serial, then releases',async()=>{
 const owner=spawn('pwsh',['-NoProfile','-Command',prefix+"$m=Enter-Day103CollectorLock emulator-5990; try { [Console]::WriteLine('READY'); [Console]::In.ReadLine() | Out-Null } finally { Exit-Day103CollectorLock $m }"],{windowsHide:true,stdio:['pipe','pipe','pipe']});
 let stderr='';owner.stderr.on('data',b=>stderr+=b);
 try {
  await new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>reject(Error('owner readiness timeout')),10000);
   owner.once('exit',code=>{clearTimeout(timer);reject(Error(`owner exit ${code} ${stderr}`));});
   owner.stdout.on('data',b=>{if(b.toString().includes('READY')){clearTimeout(timer);resolve();}});
  });
  const acquire=serial=>spawnSync('pwsh',['-NoProfile','-Command',prefix+`$m=Enter-Day103CollectorLock ${serial}; try { 'ACQUIRED' } finally { Exit-Day103CollectorLock $m }`],{windowsHide:true,encoding:'utf8',timeout:10000});
  const same=acquire('emulator-5990');assert.notEqual(same.status,0);assert.match(same.stderr,/already owned/);
  assert.equal(acquire('emulator-5992').status,0);
  const exited=new Promise(resolve=>owner.once('exit',resolve));owner.stdin.end('\n');
  assert.equal(await exited,0,stderr);
  assert.equal(acquire('emulator-5990').status,0);
 } finally {if(owner.exitCode===null)owner.kill();}
});
