import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createWriteStream, readFileSync, writeFileSync } from 'node:fs';
import { once } from 'node:events';
import { resolve } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import { mapPrimaryTouch } from './primary-touch.mjs';

const [mode, root, adb] = process.argv.slice(2);
const xpos = 14000, ypos = 16000;
const inputLine = /^\[\s*(\d+)\.(\d{6})\]\s+(\/dev\/input\/event\d+):?\s+(EV_ABS|EV_KEY|EV_SYN)\s+(\S+)\s+(\S+)\s*$/i;

function supportsBtnTouch(inventory, node) {
  const blocks = inventory.split(/(?=^add device \d+: )/m)
    .filter(block => block.split(/\r?\n/,1)[0].trim().endsWith(' ' + node));
  assert.equal(blocks.length,1,'Missing or ambiguous input capability block');
  return /\bBTN_TOUCH\b/.test(blocks[0]);
}

function checkTap(raw, expectedNode, startUs, stopUs, btnSupported) {
  assert(!/SYN_DROPPED|permission denied|could not open|could not get/i.test(raw), 'Input stream incomplete');
  const counts = {};
  const rows = [];
  for (const match of raw.split(/\r?\n/).map(line => inputLine.exec(line)).filter(Boolean)) {
    const [, seconds, micros, node, type, field, value] = match;
    const t = Number(seconds) * 1e6 + Number(micros);
    const count = counts[node] ??= {EV_ABS:0, BTN_TOUCH:0};
    if (type.toUpperCase() === 'EV_ABS') count.EV_ABS++;
    else if (field.toUpperCase() === 'BTN_TOUCH') count.BTN_TOUCH++;
    if (t >= startUs && t <= stopUs) rows.push({node, t, field:field.toUpperCase(), value:value.toUpperCase()});
  }
  const tracking = rows.filter(row => row.field === 'ABS_MT_TRACKING_ID');
  assert.equal(tracking.length,2,'Expected one tracking-ID lifecycle in window');
  const [down, up] = tracking;
  assert(down.node === expectedNode && up.node === expectedNode, 'Contact came from wrong node');
  const is = (value, label, hex) => value === label || value === hex;
  assert(down.value !== 'FFFFFFFF' && up.value === 'FFFFFFFF','Invalid tracking-ID begin/end');
  assert(up.t > down.t && up.t - down.t <= 750000, 'Unbounded or nonmonotonic touch');
  const touch = rows.filter(row => row.field === 'BTN_TOUCH');
  assert.equal(touch.length, btnSupported ? 2 : 0,'Unexpected BTN_TOUCH transitions for device capabilities');
  if(btnSupported){
    assert(touch.every(row => row.node === expectedNode), 'BTN_TOUCH came from wrong node');
    assert(is(touch[0].value,'DOWN','00000001') && is(touch[1].value,'UP','00000000') &&
      touch[0].t === down.t && touch[1].t === up.t,'Invalid BTN_TOUCH press/release order');
  }
  assert([down,up].every(frame => rows.some(row => row.node === expectedNode && row.field === 'SYN_REPORT' && row.t === frame.t)),
    'Missing synchronization frame');
  const coords = rows.filter(row => row.node === expectedNode && row.t === down.t);
  for (const [field, expected] of [['ABS_MT_POSITION_X',xpos],['ABS_MT_POSITION_Y',ypos]]) {
    assert(coords.filter(row => row.field === field && Number.parseInt(row.value,16) === expected).length === 1,
      'Missing or ambiguous ' + field);
  }
  return {node:expectedNode, counts, began_us:down.t, ended_us:up.t, x:xpos, y:ypos, btn_touch_capability:btnSupported};
}

if (mode === '--fixture') {
  const n = '/dev/input/event3', n2 = '/dev/input/event2';
  const ok = [
    '[ 10.000000] ' + n2 + ': EV_ABS ABS_X 00000001',
    '[ 10.000001] ' + n + ': EV_ABS ABS_MT_TRACKING_ID 00000011',
    '[ 10.000001] ' + n + ': EV_ABS ABS_MT_POSITION_X 000036b0',
    '[ 10.000001] ' + n + ': EV_ABS ABS_MT_POSITION_Y 00003e80',
    '[ 10.000001] ' + n + ': EV_KEY BTN_TOUCH DOWN',
    '[ 10.000001] ' + n + ': EV_SYN SYN_REPORT 00000000',
    '[ 10.070001] ' + n + ': EV_ABS ABS_MT_TRACKING_ID ffffffff',
    '[ 10.070001] ' + n + ': EV_KEY BTN_TOUCH UP',
    '[ 10.070001] ' + n + ': EV_SYN SYN_REPORT 00000000',
  ].join('\n');
  const prove = raw => checkTap(raw,n,10000000,10100000,true);
  assert.deepEqual(prove(ok).counts[n2], {EV_ABS:1,BTN_TOUCH:0});
  assert.throws(() => prove(ok.replace('BTN_TOUCH UP','KEY_BACK UP')),/BTN_TOUCH transitions/);
  assert.throws(() => prove(ok.replaceAll(n,n2)),/wrong node/);
  assert.throws(() => prove(ok.replaceAll('10.070001','11.070001')),/tracking-ID lifecycle/);
  assert.throws(() => prove(ok.replace('00003e80','00000000')),/POSITION_Y/);
  assert.throws(() => prove('SYN_DROPPED\n' + ok),/incomplete/);
  const noBtn = ok.split('\n').filter(line => !line.includes('BTN_TOUCH')).join('\n');
  assert.equal(checkTap(noBtn,n,10000000,10100000,false).counts[n].BTN_TOUCH,0);
  assert.throws(() => checkTap(noBtn.replaceAll('SYN_REPORT','SYN_CONFIG'),n,10000000,10100000,false),/synchronization/);
  console.log('All-node witness: two positive and six negative fixtures PASS');
} else if (mode === '--replay') {
  const read = file => readFileSync(resolve(root,file));
  const json = file => JSON.parse(read(file));
  const hashes = {};
  for (const name of ['c1-result.json','getevent-all.txt','getevent-all.stderr.txt','dispatch-receipt.json',
    'gesture-c1.json','primary-input.json','all-input-inventory.txt','terminal.json']) {
    hashes[name] = {sha256:createHash('sha256').update(read(name)).digest('hex'), bytes:read(name).length};
  }
  const first = json('c1-result.json'), dispatch = json('dispatch-receipt.json'), raw = read('getevent-all.txt').toString('utf8');
  const mapping = json('primary-input.json'), terminal = json('terminal.json'), driver = json('gesture-c1.json');
  assert(first.status === 'BLOCKED' && first.observer_exit === 124 && first.dispatch_exit === 0 &&
    first.failure.startsWith('Expected one BTN_TOUCH press/release') && first.command.includes('-lt') &&
    !first.command.some(x => x.startsWith('/dev/input/event')));
  assert.equal(mapping.status,'PRIMARY_TOUCH_BOUND');
  assert.equal(dispatch.exit_code,0);
  assert.equal(driver.exit_code,0);
  assert(driver.recipe.x === xpos && driver.recipe.y === ypos && driver.recipe.kind === 'tap' && driver.recipe.id === 'c1');
  assert(terminal.cleanup.settings_restored && terminal.cleanup.original_gate_unchanged && terminal.cleanup.original_avd_unchanged &&
    terminal.cleanup.owned_stop.decision === 'PASS' && terminal.cleanup.owned_stop.ports_absent && terminal.cleanup.owned_stop.serial_absent);
  assert.equal(read('getevent-all.stderr.txt').toString('utf8').trim(),'');
  const node = mapping.binding.node;
  const btn = supportsBtnTouch(read('all-input-inventory.txt').toString('utf8'),node);
  assert.equal(btn,false,'First-failure explanation falsified by capabilities');
  const tap = checkTap(raw,node,dispatch.before_us,dispatch.after_us+10000,btn);
  const result = {basis:'CAPABILITY_AWARE_REPLAY_OF_SAME_NATIVE_CAPTURE',status:'PASS',talkback_acceptance:false,
    first_failure_preserved:true,scope:'C1_ONLY',artifact_hashes:hashes,cleanup:'PASS',tap};
  writeFileSync(resolve(adb),JSON.stringify(result,null,2)+'\n',{flag:'wx'});
  console.log('C1 live receipt revalidated without reboot: ' + tap.node);
} else {
  assert.equal(mode,'--record');
  assert(root && adb);
  const serial = 'emulator-5556';
  const out = (name,value) => writeFileSync(resolve(root,name),value,{flag:'wx'});
  const json = (name,value) => out(name,JSON.stringify(value,null,2)+'\n');
  const ownerBytes = readFileSync(resolve(root,'owner.json'));
  const owner = JSON.parse(ownerBytes);
  assert(owner.serial === serial && Number.isInteger(owner.pid) &&
    owner.command_line.includes('d122-c1-touch-avd') && owner.args.includes('-read-only'), 'Dedicated clone identity missing');
  const driver = resolve(import.meta.dirname,'../day103/native-gesture.mjs');
  assert.equal(createHash('sha256').update(readFileSync(driver)).digest('hex'),
    '6e78d8ab42e06225621c7e95f010e51cb9c9d1a527af89ed94c3a8f542129be1');
  const shell = (...args) => {
    const p = spawnSync(adb,['-s',serial,'shell',...args],{encoding:'utf8',windowsHide:true,timeout:2500,maxBuffer:1048576});
    assert(!p.error && p.status === 0 && !p.stderr.trim(),'Device read failed: '+args.join(' '));
    return p.stdout;
  };
  const input = shell('dumpsys','input'), inventory = shell('getevent','-lp');
  out('input-topology.txt',input);
  out('all-input-inventory.txt',inventory);
  const mapping = mapPrimaryTouch(input,inventory);
  json('primary-input.json',mapping);
  assert.equal(mapping.status,'PRIMARY_TOUCH_BOUND');
  const node = mapping.binding.node;
  assert.match(node,/^\/dev\/input\/event\d+$/);
  out('device-owner.json',ownerBytes);
  const recipe = {id:'c1',kind:'tap',x:xpos,y:ypos,source_checkpoint:'primary-input.json'};
  json('c1-recipe.json',recipe);
  const stdout = createWriteStream(resolve(root,'getevent-all.txt'),{flags:'wx'});
  const stderr = createWriteStream(resolve(root,'getevent-all.stderr.txt'),{flags:'wx'});
  await Promise.all([once(stdout,'open'),once(stderr,'open')]);
  const command = ['-s',serial,'shell','timeout','12','getevent','-v3','-lt'];
  const observer = spawn(adb,command,{windowsHide:true,timeout:18000,stdio:['ignore','pipe','pipe']});
  const close = new Promise(resolve => observer.once('close',resolve));
  let failure = '', dispatch = null, raw = '';
  observer.once('error',error => {failure = error.message;});
  observer.stdout.on('data',chunk => {raw += chunk.toString('utf8'); if(raw.length > 1_000_000) observer.kill();});
  observer.stdout.pipe(stdout);
  observer.stderr.pipe(stderr);
  const began = Date.now();
  const uptimeUs = () => {
    const number = Number(shell('cat','/proc/uptime').trim().split(/\s+/)[0]);
    assert(Number.isFinite(number) && number > 0,'Missing device monotonic clock');
    return Math.round(number*1e6);
  };
  try {
    const opened = () => raw.split(/\r?\n/).some(line => line.match(/^add device \d+:/) && line.trim().endsWith(node));
    while (!opened() && Date.now() - began < 4500 && observer.exitCode === null) await wait(35);
    assert(opened() && observer.exitCode === null,'All-node getevent did not acknowledge direct touch stream');
    const before = uptimeUs();
    const p = spawnSync(process.execPath,[driver,root,resolve(root,'c1-recipe.json')],
      {encoding:'utf8',windowsHide:true,timeout:5500});
    dispatch = {exit_code:p.status,before_us:before,after_us:uptimeUs(),stdout:p.stdout,stderr:p.stderr};
    json('dispatch-receipt.json',dispatch);
    assert(!p.error && p.status === 0,'Device-level console dispatch failed');
  } catch (error) {failure ||= error.message;}
  const code = await close;
  await Promise.all([once(stdout,'close'),once(stderr,'close')].map((promise,i) =>
    [stdout,stderr][i].closed ? Promise.resolve() : promise));
  let tap = null;
  try {
    assert(!failure,failure);
    assert(code === 124 && !readFileSync(resolve(root,'getevent-all.stderr.txt'),'utf8').trim(),'Witness timeout not clean');
    tap = checkTap(raw,node,dispatch.before_us,dispatch.after_us+10000,supportsBtnTouch(inventory,node));
  } catch (error) {failure ||= error.message;}
  json('c1-result.json',{status:failure?'BLOCKED':'PASS',talkback_acceptance:false,serial,command,observer_exit:code,
    dispatch_exit:dispatch?.exit_code??null,failure,tap});
  console.log(failure ? 'C1 BLOCKED: ' + failure : 'C1 PASS: device-level tap witnessed on ' + tap.node);
  if(failure) process.exitCode = 1;
}
