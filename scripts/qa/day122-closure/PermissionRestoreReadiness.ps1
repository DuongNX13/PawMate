# Do not infer equivalent Wi-Fi states from Android's integer values.
function Get-Day122RestoreDifferences($Before, $After) {
    $keys = @($Before.Keys) + @($After.Keys)
    @($keys | Sort-Object -Unique | Where-Object {
        -not $Before.Contains($_) -or -not $After.Contains($_) -or
        $Before[$_] -cne $After[$_]
    })
}

# The supplied reader and pause must each honor the remaining budget they receive.
function Wait-Day122PermissionRestore(
    $Before,
    [scriptblock]$ReadState,
    [scriptblock]$ReadElapsedMs,
    [scriptblock]$Pause,
    [int]$DeadlineMs = 12000,
    [int]$MaxSamples = 8
) {
    if ($DeadlineMs -le 0 -or $MaxSamples -lt 2) { throw 'Invalid restore observation budget' }
    $samples = [Collections.Generic.List[object]]::new()
    $matches = 0
    while ($samples.Count -lt $MaxSamples) {
        $remaining = $DeadlineMs - (& $ReadElapsedMs)
        if ($remaining -le 0) { break }
        $state = & $ReadState $remaining
        $elapsed = & $ReadElapsedMs
        $differences = @(Get-Day122RestoreDifferences $Before $state)
        $samples.Add(@{elapsed_ms=$elapsed;state=$state;differences=$differences})
        if ($elapsed -ge $DeadlineMs) { break }
        if ($differences.Count -eq 0) { $matches++ } else { $matches = 0 }
        if ($matches -ge 2) { break }
        if ($samples.Count -lt $MaxSamples) {
            & $Pause ([Math]::Min(500, $DeadlineMs - $elapsed))
        }
    }
    [pscustomobject]@{restored=($matches -ge 2);consecutive_matches=$matches;samples=$samples.ToArray()}
}
