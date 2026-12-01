$ErrorActionPreference='Stop'
$repo='D:/My Playground/PawMate'
$out="$repo/output-evidence/ui-v033-v034-runtime/day-122/closure-20261021-r10"
if(Test-Path -LiteralPath "$out/manifest.json"){throw 'R10 sealed; no dispatch'}
. "$PSScriptRoot/CommandMonitor.ps1"
$authority=Get-Content -LiteralPath "$out/native-authority.json" -Raw -Encoding UTF8|ConvertFrom-Json
if(-not $authority.authorized -or $authority.max_builds -ne 1 -or $authority.max_boots -ne 1 -or $authority.max_native_entries -ne 1 -or $authority.max_native_corrections -ne 0){throw 'Bounded authority missing'}
$node=(Get-Command node.exe -ErrorAction Stop).Source
$ps=(Get-Command powershell.exe -ErrorAction Stop).Source
function Save($name,$value) {
 $file="$out/$name.json";if(Test-Path -LiteralPath $file){throw 'Immutable receipt exists'}
 [IO.File]::WriteAllText($file,($value|ConvertTo-Json -Depth 12),[Text.UTF8Encoding]::new($false))
}
function AssertTime {
 if((Get-Date).ToUniversalTime() -ge [DateTime]::Parse($authority.deadline).ToUniversalTime().AddMinutes(-10)){throw 'Cleanup reserve reached; no new stage'}
}
function Run($name,$exe,[string[]]$arguments,[int]$timeoutMs) {
 AssertTime
 $result=Invoke-Day122BoundedCommand -FilePath $exe -Arguments ($arguments -join ' ') -WorkingDirectory $repo -OutputPrefix "$out/$name-command" -ProcessTimeoutMs $timeoutMs -DrainTimeoutMs 2000
 Write-Output "$name exit=$($result.exit_code) capture=$($result.classification)"
 if($result.classification -ne 'PASS' -or -not $result.capture_flushed -or $result.failure){throw "$name failed; no retry"}
}
Save 'native-envelope-started' @{at=(Get-Date).ToUniversalTime().ToString('o');pid=$PID;deadline=$authority.deadline;max_native_corrections=0}
$env:D122_BUILD_TRANCHE='r10';$env:D122_NATIVE_TRANCHE='r10'
$failure=$null;$cleanupFailure=$null
try {
 Run 'prepare' $node @('scripts/qa/day122-closure/isolated-build.mjs','prepare') 120000
 Run 'build' $node @('scripts/qa/day122-closure/isolated-build.mjs','build') 900000
 AssertTime
 # Boot phase must not create a nested redirected pipe for its long-lived child.
 # This coordinator's own streams are direct files, supplied by launch-r10.mjs.
 & "$PSScriptRoot/DeviceCanary.ps1" -Phase Start -EvidenceRoot $out
 if(-not(Test-Path -LiteralPath "$out/owner.json")){throw 'Owned boot receipt missing'}
 Save 'boot-command' @{at=(Get-Date).ToUniversalTime().ToString('o');exit_code=0;mode='IN_PROCESS_PHASE_DIRECT_FILE_COORDINATOR';owner_receipt="$out/owner.json"}
 Run 'setup' $ps @('-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File','scripts/qa/day122-closure/DeviceCanary.ps1','-Phase','Setup','-EvidenceRoot',"`"$out`"") 150000
 Run 'journey' $node @('scripts/qa/day122-closure/native-journey.mjs','TB-HOME-PET','360','800') 300000
} catch {$failure=$_.Exception.Message;Write-Output "Primary failure: $failure"}
finally {
 if(Test-Path -LiteralPath "$out/owner.json") {
  try {
   $result=Invoke-Day122BoundedCommand -FilePath $ps -Arguments "-NoProfile -NonInteractive -ExecutionPolicy Bypass -File scripts/qa/day122-closure/DeviceCanary.ps1 -Phase RestoreStop -EvidenceRoot `"$out`"" -WorkingDirectory $repo -OutputPrefix "$out/restore-stop-command" -ProcessTimeoutMs 120000 -DrainTimeoutMs 2000
   if($result.classification -ne 'PASS' -or -not $result.capture_flushed -or $result.failure){throw 'RestoreStop failed; retain first failure'}
  } catch {$cleanupFailure=$_.Exception.Message;Write-Output "Cleanup failure: $cleanupFailure"}
 }
 Save 'native-envelope-result' @{at=(Get-Date).ToUniversalTime().ToString('o');failure=$failure;cleanup_failure=$cleanupFailure;day122='BLOCKED';day123='NOT_STARTED'}
}
if($failure -or $cleanupFailure){exit 1}
