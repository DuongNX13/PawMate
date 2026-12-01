import test from 'node:test';
import assert from 'node:assert/strict';
import {requireExactAndroidPackage} from './android-package-list.mjs';
const pkg = 'com.google.android.marvin.talkback';
const observed = `package:${pkg}overlay\r\npackage:${pkg}\r\n`;
test('R22 actual CRLF package list includes overlay and exact TalkBack', () => {
  assert.equal(requireExactAndroidPackage(observed, pkg), pkg);
});
test('Exact single package succeeds without overlay', () => {
  assert.equal(requireExactAndroidPackage(`package:${pkg}\n`, pkg), pkg);
});
test('Overlay-only, absent, duplicate and command-error output fail closed', () => {
  for (const raw of [`package:${pkg}overlay`, '', `package:${pkg}\npackage:${pkg}`, 'error: device offline']) {
    assert.throws(() => requireExactAndroidPackage(raw, pkg));
  }
});
