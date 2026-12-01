import {test} from 'node:test';import assert from 'node:assert/strict';
import {rows,fixtureRow} from './fixture-plan-r27.mjs';
test('R27 exactly seven independent identities, not TalkBack',()=>{
 assert.equal(rows.length,7);assert.equal(new Set(rows.map(r=>r.id)).size,7);
 for(const row of rows)assert.deepEqual(fixtureRow(row.slug),row);
});
test('R27 rejects arbitrary screen and unplanned viewport',()=>{
 for(const value of ['dt02-390','p1-03-360','../dt01-360','dt08-360x800'])assert.throws(()=>fixtureRow(value));
});
