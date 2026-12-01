import assert from 'node:assert/strict';

export const pendingPath='files/day122-closure-journey/pending.json';
const absent=`cat: ${pendingPath}: No such file or directory`;

// The app deletes pending.json after ACK. One cat can legitimately observe the
// absence between stages. Do not use test-then-cat (TOCTOU), and do not swallow
// package removal, permission, transport, malformed JSON or partial-read errors.
export function readPendingBridge(readOnce) {
  let raw;
  try {raw=readOnce();}
  catch(error) {
    if(error.status===1&&!error.signal&&String(error.stdout??'').trim()===''
      &&String(error.stderr??'').trim()===absent)return null;
    throw error;
  }
  const value=JSON.parse(raw);
  assert(value&&typeof value==='object'&&!Array.isArray(value),'Pending packet must be an object');
  return value;
}
