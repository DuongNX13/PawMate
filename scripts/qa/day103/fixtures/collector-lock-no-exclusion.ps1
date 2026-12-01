# Controlled TEST mutant: per-process lock reproduces missing cross-process exclusion.
# Never imported by the device runner.
function Enter-Day103CollectorLock {
 param([string]$Serial)
 $mutex=[Threading.Mutex]::new($false,"Local\D103-MUTANT-$Serial-$PID")
 $mutex.WaitOne(0) | Out-Null
 return $mutex
}
function Exit-Day103CollectorLock {
 param([Threading.Mutex]$Lock)
 $Lock.ReleaseMutex()
 $Lock.Dispose()
}
