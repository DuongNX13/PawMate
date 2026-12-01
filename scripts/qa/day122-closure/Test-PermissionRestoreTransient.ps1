param([ValidateSet('Legacy','Candidate')][string]$Mode='Candidate')
$ErrorActionPreference='Stop'
. "$PSScriptRoot/PermissionRestoreReadiness.ps1"
if($Mode -eq 'Candidate'){. "$PSScriptRoot/PermissionRestoreTransient.ps1"}
$run="$PSScriptRoot/../../../output-evidence/ui-v033-v034-runtime/day-122/closure-20261111-r39"
$result=Get-Content -Raw "$run/runtime-result.json" | ConvertFrom-Json
$timeoutCommand=@((Get-Content -Raw "$run/commands.json" | ConvertFrom-Json) | Where-Object {$null -eq $_.exit_code}) | Select-Object -Last 1
if($result.cleanup_errors -cnotcontains 'Settings rollback: ADB command timeout' -or
    ($timeoutCommand.args -join ' ') -cne '-s emulator-5556 shell pm list packages com.pawmate.pawmate_mobile'){
    throw 'R39 replay fixture provenance mismatch'
}
$script:baseline=Get-Content -Raw "$run/device-before.json" | ConvertFrom-Json -AsHashtable
$script:steps=@();$script:i=0;$script:elapsed=0
function Replay($steps,[int]$budget=4000) {
    $script:steps=$steps;$script:i=0;$script:elapsed=0
    $read={
        param($remaining)
        $script:elapsed+=500
        $index=[Math]::Min($script:i,$script:steps.Count-1)
        $script:i++
        switch($script:steps[$index]){
            'timeout' {throw 'ADB command timeout'}
            'fatal' {throw 'Different ADB or owner error'}
            'match' {return $script:baseline}
        }
    }
    if($Mode -eq 'Candidate'){$read=New-Day122ReadOnlyRestoreSampler $read}
    Wait-Day122PermissionRestore $script:baseline $read {$script:elapsed} {param($ms) $script:elapsed+=$ms} -DeadlineMs $budget
}
try {$sample=Replay @('timeout','match','match')} catch {if($Mode -eq 'Legacy'){Write-Output "Legacy R39 reproduced: $($_.Exception.Message)";exit 1};throw}
if(-not $sample.restored -or $sample.samples.Count -ne 3 -or
    $sample.samples[0].state.observation_error -cne 'ADB_READ_TIMEOUT'){throw 'Timeout then two exact complete readbacks expected'}
$sample=Replay @('match','timeout','match','match')
if(-not $sample.restored -or $sample.samples.Count -ne 4){throw 'Incomplete sample must reset the exact-read streak'}
$sample=Replay @('timeout') 2000
if($sample.restored -or $sample.samples.Count -gt 4){throw 'Persistent timeouts must fail within bound'}
try { $null=Replay @('fatal'); throw 'Unexpected error was swallowed' }
catch { if($_.Exception.Message -cne 'Different ADB or owner error'){throw} }
Write-Output 'Candidate PASS: 4 checks. Initial failure from R39, subsequent complete readings synthetic.'
