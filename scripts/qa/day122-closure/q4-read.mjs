import assert from 'node:assert/strict';

const readOnlyShell = /^grep FINISHED \/data\/local\/tmp\/d122-[a-z0-9-]+\/screen\.xml\.events\.jsonl \|\| true$/;

function appObserverRead(command) {
  const match = /^run-as com\.pawmate\.pawmate_mobile sh -c 'if test -f files\/day122-passive\/(ready|observation-[1-9]\d*)\.json; then cat files\/day122-passive\/\1\.json; else echo PENDING; fi'$/.exec(command);
  return match !== null;
}

export class Q4ReadTimeout extends Error {
  constructor(command, cause) { super(`Q4 read exhausted: ${command}`, {cause}); }
}

export async function readWithQ4(command, {execute, wait, record, enabled = true}) {
  assert(appObserverRead(command) || readOnlyShell.test(command), 'Q4 requires a known read-only command');
  for (let retries = 0; ; retries++) {
    try { return await execute(command); }
    catch (error) {
      if (!enabled || error.code !== 'ETIMEDOUT') throw error;
      const exhausted = retries === 3;
      record({command, attempt: retries + 1, code: error.code, retry_after_ms: exhausted ? null : 2000});
      if (exhausted) throw new Q4ReadTimeout(command, error);
      await wait(2000);
    }
  }
}

export async function observeThenClose({observe, closeCaptures, release, transportFallback}) {
  let observation;
  try { observation = await observe(); }
  catch (error) {
    if (!(error instanceof Q4ReadTimeout)) throw error;
    observation = await transportFallback(error);
  }
  await closeCaptures();
  await release();
  return observation;
}
