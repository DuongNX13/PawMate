import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {setTimeout as sleep} from 'node:timers/promises';

// Driver for the operator lane: sends the same commands a person would type into the
// run terminal (s = swipe right, d = double tap, b = back, t:<text>, k:<KEYCODE>).
// Usage: node operator-ctl.mjs <runDir> focus | send <cmd...> | act "<label part>" [maxSwipes]
const adb = 'C:/Users/duongnx/AppData/Local/Android/Sdk/platform-tools/adb.exe';
const [runDir, command, ...rest] = process.argv.slice(2);
const sh = script => execFileSync(adb, ['-s', 'emulator-5556', 'shell', script], {encoding: 'utf8', timeout: 15000, windowsHide: true});

const safe = script => { try { return sh(script); } catch { return ''; } };
function lastFocus() {
  // A fresh segment may not have its events file yet, so also look at the one before it.
  const dirs = safe('ls -dt /data/local/tmp/d122-*/seg* 2>/dev/null | head -2').split(/\r?\n/).map(d => d.trim()).filter(Boolean);
  if (!dirs.length) return null;
  const parse = dir => safe(`tail -n 60 ${dir}/screen.xml.events.jsonl 2>/dev/null`).split(/\r?\n/)
    .filter(l => l.startsWith('{')).flatMap(l => { try { return [JSON.parse(l)]; } catch { return []; } });
  const rows = dirs.reverse().flatMap(parse);
  const focus = rows.filter(e => e.type === 'TYPE_VIEW_ACCESSIBILITY_FOCUSED').at(-1);
  if (!focus) return null;
  const text = [focus.text, focus.description, focus.source?.label, focus.source?.text].filter(x => x && x !== 'null').join(' | ');
  return {time: focus.event_time, text: text.normalize('NFC')};
}
async function send(...lines) {
  const file = path.join(runDir, 'operator-cmd.txt');
  fs.writeFileSync(file, lines.join('\n') + '\n');
  for (let i = 0; i < 40 && fs.existsSync(file); i++) await sleep(150);
}

if (command === 'focus') console.log(JSON.stringify(lastFocus()));
else if (command === 'send') { await send(...rest); console.log('sent'); }
else if (command === 'act') {
  const [part, max = '30', dir = 's'] = rest;
  const want = part.normalize('NFC').toLowerCase();
  for (let i = 0; i <= Number(max); i++) {
    const focus = lastFocus();
    if (focus?.text.toLowerCase().includes(want)) { await send('d'); console.log(JSON.stringify({activated: focus.text, swipes: i})); process.exit(0); }
    if (i === Number(max)) break;
    await send(dir);
    await sleep(1400);
  }
  console.log(JSON.stringify({error: 'focus never reached', want: part, last: lastFocus()}));
  process.exit(2);
} else { console.error('unknown command'); process.exit(1); }
