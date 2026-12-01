import assert from 'node:assert/strict';
import {test} from 'node:test';
import {mapInputTopology} from './input-topology.mjs';

const input = `Event Hub State:
  Devices:
    6: a display
      Path: /dev/input/event2
    7: unrelated keyboard
      Path: /dev/input/event3
Input Reader State (Nums of device: 2):
  Device 3: a display
    EventHub Devices: [ 6 ]
    Sources: 0x00001002
    RawTouchAxes:
    DeviceType: TOUCH_SCREEN
  Device 5: unrelated keyboard
    EventHub Devices: [ 7 ]
    Sources: 0x00000101
Input Dispatcher State:
  RecentQueue: synthetic field must not persist`;
const inventory = `add device 2: /dev/input/event2
  name: "not logged"
  events:
    ABS (0003): ABS_MT_POSITION_X : value 111
                ABS_MT_POSITION_Y : value 222
                ABS_MT_TRACKING_ID : value 0
  input props:
    <none>
add device 3: /dev/input/event3
  name: "not logged"
  events:
    KEY (0001): KEY_A DOWN`;

test('binds a touchscreen by EventHub ID and path even when direct property is absent', () => {
  const result = mapInputTopology(input, inventory);
  assert.equal(result.status, 'TOUCH_DEVICE_BOUND');
  assert.deepEqual(result.bound, {readerId:3, hubId:6, node:'/dev/input/event2', direct:false, mtX:true, mtY:true, tracking:true});
  assert.doesNotMatch(JSON.stringify(result), /unrelated keyboard|not logged|synthetic field|111|222|KEY_A/);
});

test('takes no observer action for unknown or ambiguous topology', () => {
  assert.equal(mapInputTopology(input.replace('Sources: 0x00001002','Sources: 0x00002002'), inventory).status, 'TOUCH_DEVICE_UNRESOLVED');
  assert.equal(mapInputTopology(input.replace('[ 6 ]','[ 6 7 ]'), inventory).status, 'TOUCH_DEVICE_UNRESOLVED');
  assert.equal(mapInputTopology(input, '').bound, null);
  assert.throws(() => mapInputTopology('Permission denial', inventory), /Missing Android input sections/);
});
