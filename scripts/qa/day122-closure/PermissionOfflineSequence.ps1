# Commands are owned by the caller. The state machine enforces their order
# before any app install: settle Wi-Fi OFF, then switch and verify airplane mode.
function Invoke-Day122OfflineSequence(
    [scriptblock]$DisableWifi,
    [scriptblock]$EnableAirplane,
    [scriptblock]$ReadState,
    [scriptblock]$ReadElapsedMs,
    [scriptblock]$Pause,
    [scriptblock]$Record,
    [int]$DeadlineMs = 20000,
    [int]$MaxSamplesPerStage = 10
) {
    if ($DeadlineMs -le 0 -or $MaxSamplesPerStage -lt 2) { throw 'Invalid offline observation budget' }
    $null = & $DisableWifi
    foreach ($stage in @('WIFI_SETTLED_BEFORE_AIRPLANE','OFFLINE_AFTER_AIRPLANE')) {
        $streak = 0
        for ($i=0; $i -lt $MaxSamplesPerStage; $i++) {
            $remaining = $DeadlineMs - (& $ReadElapsedMs)
            if ($remaining -le 0) { break }
            $state = & $ReadState $remaining
            $elapsed = & $ReadElapsedMs
            $ready = if ($stage -ceq 'WIFI_SETTLED_BEFORE_AIRPLANE') {
                $state.wifi -ceq '0' -and $state.airplane -ceq '0'
            } else {
                $state.wifi -ceq '0' -and $state.airplane -ceq '1' -and $state.network_default -ceq 'none'
            }
            if ($ready -and $elapsed -lt $DeadlineMs) { $streak++ } else { $streak=0 }
            $null = & $Record $stage $i @{elapsed_ms=$elapsed;sample=$state;consecutive_ready=$streak}
            if ($streak -eq 2 -or $elapsed -ge $DeadlineMs) { break }
            if ($i + 1 -lt $MaxSamplesPerStage) { $null = & $Pause ([Math]::Min(500,$DeadlineMs-$elapsed)) }
        }
        if ($streak -ne 2) { return @{accepted=$false;stage=$stage;consecutive_ready=$streak;elapsed_ms=(& $ReadElapsedMs)} }
        if ($stage -ceq 'WIFI_SETTLED_BEFORE_AIRPLANE') {
            if ((& $ReadElapsedMs) -ge $DeadlineMs) {
                return @{accepted=$false;stage=$stage;consecutive_ready=$streak;elapsed_ms=(& $ReadElapsedMs)}
            }
            $null = & $EnableAirplane
        }
    }
    return @{accepted=$true;stage='OFFLINE_AFTER_AIRPLANE';consecutive_ready=2;elapsed_ms=(& $ReadElapsedMs)}
}
