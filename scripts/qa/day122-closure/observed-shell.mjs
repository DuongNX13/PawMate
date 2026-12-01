import assert from 'node:assert/strict';

// Diagnostics only: no retry, no timeout extension and no error reclassification.
// Keep the original error object so pending-reader can still reject transport
// failures and recognize only its exact missing-file condition.
export function observedShell({command, identity, execute, record,
  now=()=>new Date().toISOString(), monotonic=()=>performance.now()}) {
  assert(typeof command==='string' && command.length>0);
  const start={kind:'start',command,identity,at:now(),monotonic_ms:monotonic()};
  record(start); // Fail before dispatch if the diagnostic writer is unavailable.
  try {
    const stdout=execute(command);
    record({kind:'success',command,identity,started_at:start.at,finished_at:now(),
      duration_ms:monotonic()-start.monotonic_ms,exit_code:0,
      stdout_bytes:Buffer.byteLength(stdout),child_identity:'NOT_EXPOSED_BY_EXEC_FILE_SYNC'});
    return stdout;
  } catch(error) {
    const failure={kind:'failure',command,identity,started_at:start.at,finished_at:now(),
      duration_ms:monotonic()-start.monotonic_ms,code:error.code??null,
      status:error.status??null,signal:error.signal??null,pid:error.pid??null,
      syscall:error.syscall??null,path:error.path??null,spawnargs:error.spawnargs??null,
      stdout:String(error.stdout??''),stderr:String(error.stderr??''),stack:String(error.stack??error)};
    try {record(failure);}
    catch(writerError) {throw new AggregateError([error,writerError],'Command failure and diagnostic write failure');}
    throw error;
  }
}
