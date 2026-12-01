import assert from 'node:assert/strict';
import test from 'node:test';
import {read,OUT} from './reconcile.mjs';
import {validateBoundManifest} from './publication.mjs';
const fixture=()=>read(OUT+'/acceptance-manifest.json');
test('actual manifest and all case artifact pins validate',()=>assert(validateBoundManifest(fixture())));
test('rejects fake case evidence SHA even with valid global artifacts',()=>{
  const m=fixture();m.cases[0].evidence[0].sha256='0'.repeat(64);assert.throws(()=>validateBoundManifest(m));
});
test('rejects a non-PASS decision',()=>{const m=fixture();m.decision='PARTIAL';assert.throws(()=>validateBoundManifest(m));});
test('rejects a substituted fresh test denominator',()=>{const m=fixture();m.tests.mobile_full=0;assert.throws(()=>validateBoundManifest(m));});
