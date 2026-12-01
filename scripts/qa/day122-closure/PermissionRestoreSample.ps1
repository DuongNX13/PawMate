# Invoke in the calling script's session state, not a closure module: the reader
# uses script-local functions to dispatch bounded, read-only ADB commands.
function Invoke-Day122ReadOnlyRestoreSample([scriptblock]$ReadState, [int]$RemainingMs) {
    try { & $ReadState $RemainingMs }
    catch {
        if ($_.Exception.Message -cne 'ADB command timeout') { throw }
        return @{observation_error='ADB_READ_TIMEOUT'}
    }
}
