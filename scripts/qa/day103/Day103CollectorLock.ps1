function Enter-Day103CollectorLock {
 param([Parameter(Mandatory)][string]$Serial)
 if($Serial -notmatch '^emulator-\d+$'){throw 'Invalid collector lock serial'}
 $mutex=[Threading.Mutex]::new($false,"Local\PawMate-Day103-Collector-$Serial")
 try {
  try {$owned=$mutex.WaitOne(0)} catch [Threading.AbandonedMutexException] {
   # Ownership transfers on abandonment, but an orphan device process may
   # remain. Fail closed instead of silently treating it as healthy cleanup.
   $mutex.ReleaseMutex()
   throw 'Abandoned collector owner; inspect device process before retry'
  }
  if(-not $owned){throw "Collector already owned for $Serial"}
  return $mutex
 } catch {$mutex.Dispose();throw}
}

function Exit-Day103CollectorLock {
 param([Parameter(Mandatory)][Threading.Mutex]$Lock)
 try {$Lock.ReleaseMutex()} finally {$Lock.Dispose()}
}
