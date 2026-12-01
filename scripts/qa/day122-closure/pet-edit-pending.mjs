import assert from 'node:assert/strict';

export const pendingPath = 'files/day122-pet-edit/pending.json';
export function readPetEditPending(readOnce) {
  let raw;
  try {
    raw = readOnce();
  } catch (error) {
    // The app removes the previous request after an ACK and publishes the
    // next request with an atomic rename. No check-then-read of the pathname.
    if (error.status === 1 && !error.signal && String(error.stdout ?? '').trim() === '' &&
        String(error.stderr ?? '').trim() === `cat: ${pendingPath}: No such file or directory`) return null;
    throw error;
  }
  const packet = JSON.parse(raw);
  assert(packet && typeof packet === 'object' && !Array.isArray(packet), 'Expected a pending object');
  return packet;
}
