import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

test('native driver exposes a two-finger TalkBack scroll gesture', () => {
  const source = readFileSync(new URL('./native-gesture.mjs', import.meta.url), 'utf8');
  assert.match(source, /'scroll'/);
  assert.match(source, /ABS_MT_SLOT:1/);
  assert.match(source, /ABS_MT_TRACKING_ID:18/);
  assert.match(source, /first contact to be[\s\S]*await event\(\['EV_ABS:ABS_MT_SLOT:0'[\s\S]*await delay\(20\)[\s\S]*await event\(\['EV_ABS:ABS_MT_SLOT:1'/);
  assert.doesNotMatch(source, /async function twoDown[^}]*ABS_MT_SLOT:0[^}]*ABS_MT_SLOT:1[^}]*EV_SYN/s);
});
