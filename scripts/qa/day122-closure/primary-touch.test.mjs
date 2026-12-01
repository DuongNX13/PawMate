import assert from 'node:assert/strict';
import {test} from 'node:test';
import {mapPrimaryTouch} from './primary-touch.mjs';

function reader(id, hub, displayId, active, mode = 'DIRECT') {
  return `  Device ${id}: ignored-name
    EventHub Devices: [ ${hub} ]
    Sources: TOUCHSCREEN
    Touch Input Mapper (mode - ${mode}):
      Parameters:
        DeviceType: TOUCH_SCREEN
      Viewport INTERNAL: displayId=${displayId}, uniqueId=not-persisted, port=2, isActive=[${active}]`;
}
function fixture(...readers) {
  return `Event Hub State:\n  Devices:\n    8: ignored\n      Path: /dev/input/event6\n    9: other\n      Path: /dev/input/event7\nInput Reader State:\n${readers.join('\n')}\nInput Dispatcher State:\n  RecentQueue: not-persisted`;
}
const inventory = [6, 7].map(n => `add device ${n}: /dev/input/event${n}
  name: "not-persisted"
  events:
     ABS (0003): ABS_MT_POSITION_X : value 111
                 ABS_MT_POSITION_Y : value 222
                 ABS_MT_TRACKING_ID : value 0`).join('\n');

test('matches the sole active direct mapper for display 0 with its EventHub node', () => {
  const result = mapPrimaryTouch(fixture(reader(3, 8, 0, 1), reader(2, 9, 2, 1)), inventory);
  assert.equal(result.binding.node, '/dev/input/event6');
  assert.equal(result.binding.displayId, 0);
  assert.equal(result.binding.kernelDirectFlag, false);
  assert.doesNotMatch(JSON.stringify(result), /not-persisted|ignored-name|111|222/);
});

test('rejects inactive, disabled, duplicate, incomplete and mismatched display associations', () => {
  for (const fixtureText of [fixture(reader(3, 8, 0, 0)), fixture(reader(3, 8, 0, 1, 'DISABLED')),
    fixture(reader(3, 8, 0, 1), reader(2, 9, 0, 1)), fixture(reader(3, 11, 0, 1)),
    fixture(reader(3, 8, 0, 1)).replace('isActive=[1]', '')]) {
    assert.equal(mapPrimaryTouch(fixtureText, inventory).binding, null);
  }
  assert.equal(mapPrimaryTouch(fixture(reader(3, 8, 0, 1)), inventory.replace('ABS_MT_TRACKING_ID', 'ABS_PRESSURE')).binding, null);
  assert.equal(mapPrimaryTouch(fixture(reader(3, 8, 0, 1)), inventory+'\ncould not open: Permission denied').binding, null);
});
