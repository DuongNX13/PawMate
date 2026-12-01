param([switch]$ResumeAfterPreparationMonitorDefect,[switch]$ProbeProcessOnly)
$ErrorActionPreference='Stop'
$repo='D:/My Playground/PawMate'
$out="$repo/output-evidence/ui-v033-v034-runtime/day-122/closure-20261021-r9"
if(Test-Path -LiteralPath "$out/manifest.json"){throw 'R9 sealed and budget exhausted; no command dispatch'}
. "$PSScriptRoot/CommandMonitor.ps1"
$node=(Get-Command node.exe -ErrorAction Stop).Source
$ps=(Get-Command powershell.exe -ErrorAction Stop).Source
$authority=Get-Content -LiteralPath "$out/native-authority.json" -Raw -Encoding UTF8|ConvertFrom-Json
if(-not $authority.authorized -or $authority.max_builds -ne 1 -or $authority.max_boots -ne 1 -or $authority.max_native_entries -ne 1){throw 'Bounded authority missing'}
function Save($name,$value) {
 $file="$out/$name.json"
 if(Test-Path -LiteralPath $file){throw "Immutable $file"}
 [IO.File]::WriteAllText($file,($value|ConvertTo-Json -Depth 12),[Text.UTF8Encoding]::new($false))
}
function Run($name,$exe,[string[]]$arguments) {
 if(Test-Path -LiteralPath "$out/$name-command.json"){throw 'No repeated command'}
 $at=(Get-Date).ToUniversalTime().ToString('o')
 Save "$name-started" @{at=$at;executable=$exe;args=$arguments}
 $deadline=switch($name){'build'{1200000};'boot'{180000};'journey'{300000};default{120000}}
 $result=Invoke-Day122BoundedCommand -FilePath $exe -Arguments ($arguments -join ' ') -WorkingDirectory $repo -OutputPrefix "$out/$name-command" -ProcessTimeoutMs $deadline -DrainTimeoutMs 2000
 Write-Output "$name exit=$($result.exit_code) capture=$($result.classification)"
 if($result.classification -ne 'PASS' -or -not $result.capture_flushed -or $result.failure){throw "$name failed; no retry"}
}
if($ProbeProcessOnly) {
 Run 'monitor-probe-zero' $env:ComSpec @('/d','/c','exit','0')
 $caught=$false
 try{Run 'monitor-probe-seven' $env:ComSpec @('/d','/c','exit','7')}catch{$caught=$true}
 if(-not $caught){throw 'Nonzero probe was incorrectly accepted'}
 Save 'monitor-probe-validation' @{zero=0;nonzero=7;nonzero_rejected=$true;device_or_build_dispatched=$false}
 exit 0
}
$failure=$null;$cleanupFailure=$null
$suffix=if($ResumeAfterPreparationMonitorDefect){'-c1'}else{''}
if($ResumeAfterPreparationMonitorDefect) {
 $old=Get-Content -LiteralPath "$out/prepare-command.json" -Raw|ConvertFrom-Json
 if($null -ne $old.exit_code -or (Test-Path -LiteralPath "$out/qa-build.json") -or (Test-Path -LiteralPath "$out/owner.json")){throw 'Resume only before any build/boot after null-exit monitor defect'}
 $prepared=Get-Content -LiteralPath "$out/prepare-command.stdout.log" -Raw|ConvertFrom-Json
 if($prepared.copied -ne 1334 -or $prepared.protected_source -ne '4fcab11dde863aa92f05eddd89bddb1053d3b87b6aea7fcf64c8f0627619dd36'){throw 'Preparation artifact missing'}
 if(-not (Test-Path -LiteralPath "$out/monitor-probe-validation.json")){throw 'Corrected monitor proof required'}
}
Save "native-envelope$suffix-started" @{at=(Get-Date).ToUniversalTime().ToString('o');purpose='One native canary with finally restore; no retries';pid=$PID;resume_completed_prepare=[bool]$ResumeAfterPreparationMonitorDefect}
$env:D122_BUILD_TRANCHE='r9';$env:D122_NATIVE_TRANCHE='r9'
try {
 if(-not $ResumeAfterPreparationMonitorDefect){Run 'prepare' $node @('scripts/qa/day122-closure/isolated-build.mjs','prepare')}
 Run 'build' $node @('scripts/qa/day122-closure/isolated-build.mjs','build')
 Run 'boot' $ps @('-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File','scripts/qa/day122-closure/DeviceCanary.ps1','-Phase','Start','-EvidenceRoot',"`"$out`"")
 Run 'setup' $ps @('-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File','scripts/qa/day122-closure/DeviceCanary.ps1','-Phase','Setup','-EvidenceRoot',"`"$out`"")
 Run 'journey' $node @('scripts/qa/day122-closure/native-journey.mjs','TB-HOME-PET','360','800')
} catch {$failure=$_.Exception.Message;Write-Output "Primary failure: $failure"}
finally {
 if(Test-Path -LiteralPath "$out/owner.json") {
  try {Run 'restore-stop' $ps @('-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File','scripts/qa/day122-closure/DeviceCanary.ps1','-Phase','RestoreStop','-EvidenceRoot',"`"$out`"")}
  catch {$cleanupFailure=$_.Exception.Message;Write-Output "Cleanup failure: $cleanupFailure"}
 }
 Save "native-envelope$suffix-result" @{finished_at=(Get-Date).ToUniversalTime().ToString('o');failure=$failure;cleanup_failure=$cleanupFailure;acceptance='BLOCKED';day123='NOT_STARTED'}
}
if($failure -or $cleanupFailure){exit 1}
