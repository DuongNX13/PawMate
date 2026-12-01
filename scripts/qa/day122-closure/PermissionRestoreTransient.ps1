# Only read-only observations may be repeated. Never use for rollback writes.
function New-Day122ReadOnlyRestoreSampler([scriptblock]$ReadState) {
    {
        param([int]$RemainingMs)
        try { & $ReadState $RemainingMs }
        catch {
            if ($_.Exception.Message -cne 'ADB command timeout') { throw }
            # A missing sample is a mismatch, resets the streak, and cannot
            # count as either of the two full readbacks required by the caller.
            return @{observation_error='ADB_READ_TIMEOUT'}
        }
    }.GetNewClosure()
}
