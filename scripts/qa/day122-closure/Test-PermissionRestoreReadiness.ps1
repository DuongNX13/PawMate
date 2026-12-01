param([ValidateSet('Legacy','Candidate')][string]$Mode = 'Candidate')
$ErrorActionPreference = 'Stop'
. "$PSScriptRoot/PermissionRestoreReadiness.ps1"
$repo = (Resolve-Path "$PSScriptRoot/../../..").Path
$run = "$repo/output-evidence/ui-v033-v034-runtime/day-122/closure-20261111-r35"
$before = Get-Content "$run/device-before.json" -Raw | ConvertFrom-Json -AsHashtable
$first = Get-Content "$run/device-after.json" -Raw | ConvertFrom-Json -AsHashtable
function Replay([object[]]$States, [int]$Budget = 12000, [int]$ReadCost = 10) {
    $fixture = @{read=0;ms=0}
    $reader = {
        param($remaining)
        if ($remaining -le 0) { throw 'read after deadline' }
        $fixture.ms += $ReadCost
        $state = $States[[Math]::Min($fixture.read, $States.Count-1)]
        $fixture.read++
        return $state
    }.GetNewClosure()
    $clock = {$fixture.ms}.GetNewClosure()
    $pause = {param($ms) $fixture.ms += $ms}.GetNewClosure()
    if ($Mode -eq 'Legacy') {
        $state = & $reader $Budget
        return @{restored=($before.wifi -ceq $state.wifi)}
    }
    Wait-Day122PermissionRestore $before $reader $clock $pause -DeadlineMs $Budget -MaxSamples 4
}
if (-not (Replay @($first,$before,$before)).restored) {
    Write-Output "$Mode rejects bounded match after real R35 first sample and two synthetic baseline readbacks"
    exit 1
}
$persist = Replay @($first)
if ($persist.restored -or $persist.samples.Count -ne 4 -or ($persist.samples[0].differences -join ',') -cne 'wifi') { exit 1 }
if ((Replay @($before,$first,$before,$first)).restored) { exit 1 }
if ((Replay @($before) -Budget 400 -ReadCost 200).restored) { exit 1 }
$missing = @{wifi=$before.wifi; airplane=$before.airplane}
if ((Replay @($missing)).restored) { exit 1 }
if (-not (Replay @($before)).restored) { exit 1 }
Write-Output "$Mode PASS: 6 fixture checks; no native rollback claim"
