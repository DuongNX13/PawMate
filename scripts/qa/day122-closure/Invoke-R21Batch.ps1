$ErrorActionPreference='Stop'
$repo='D:/My Playground/PawMate'
$out="$repo/output-evidence/ui-v033-v034-runtime/day-122/closure-20261102-r21"
if(Test-Path -LiteralPath "$out/manifest.json"){throw 'R21 sealed; no dispatch'}
. "$PSScriptRoot/CommandMonitor.ps1"
$authority=Get-Content -LiteralPath "$out/native-authority.json" -Raw -Encoding UTF8|ConvertFrom-Json
if(-not $authority.authorized -or $authority.max_builds -ne 1 -or $authority.max_boots -ne 1 -or $authority.max_native_entries -ne 1 -or $authority.max_native_corrections -ne 0){throw 'R21 authority mismatch'}
$node=(Get-Command node.exe -ErrorAction Stop).Source
$ps=(Get-Command powershell.exe -ErrorAction Stop).Source
function Save($name,$value){$file="$out/$name.json";if(Test-Path -LiteralPath $file){throw 'Immutable receipt exists'};[IO.File]::WriteAllText($file,($value|ConvertTo-Json -Depth 16),[Text.UTF8Encoding]::new($false))}
function AssertTime {if((Get-Date).ToUniversalTime() -ge [DateTime]::Parse($authority.deadline).ToUniversalTime().AddMinutes(-10)){throw 'Cleanup reserve reached; no new stage'}}
function Run($name,$exe,[string[]]$arguments,[int]$timeoutMs){
 AssertTime
 $r=Invoke-Day122BoundedCommand -FilePath $exe -Arguments ($arguments -join ' ') -WorkingDirectory $repo -OutputPrefix "$out/$name-command" -ProcessTimeoutMs $timeoutMs -DrainTimeoutMs 2000
 Write-Output "$name exit=$($r.exit_code) capture=$($r.classification)"
 if($r.classification -ne 'PASS' -or -not $r.capture_flushed -or $r.failure){throw "$name failed; stop without native retry"}
}
Save 'native-envelope-started' @{at=(Get-Date).ToUniversalTime().ToString('o');pid=$PID;deadline=$authority.deadline;new_builds=1;native_corrections=0}
$env:D122_NATIVE_TRANCHE='r21';$failure=$null;$cleanupFailure=$null
try {
 AssertTime
 & "$PSScriptRoot/DeviceCanaryR21.ps1" -Phase Start -EvidenceRoot $out
 if(-not(Test-Path -LiteralPath "$out/owner.json")){throw 'Owned boot receipt missing'}
 Save 'boot-command' @{at=(Get-Date).ToUniversalTime().ToString('o');exit_code=0;owner_receipt="$out/owner.json"}
 Run 'setup' $ps @('-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File','scripts/qa/day122-closure/DeviceCanaryR21.ps1','-Phase','Setup','-EvidenceRoot',"`"$out`"") 150000
 foreach($journey in $authority.journeys) {
  Run ($journey.ToLower()) $node @('scripts/qa/day122-closure/native-journey-r21.mjs',$journey,'360','800') 300000
 }
} catch {
 $failure=@{message=$_.Exception.Message;script_stack=$_.ScriptStackTrace;position=$_.InvocationInfo.PositionMessage}
 Write-Output "Primary failure: $($failure.message)"
} finally {
 if(Test-Path -LiteralPath "$out/owner.json") {
  try {
   $r=Invoke-Day122BoundedCommand -FilePath $ps -Arguments "-NoProfile -NonInteractive -ExecutionPolicy Bypass -File scripts/qa/day122-closure/DeviceCanaryR21.ps1 -Phase RestoreStop -EvidenceRoot `"$out`"" -WorkingDirectory $repo -OutputPrefix "$out/restore-stop-command" -ProcessTimeoutMs 120000 -DrainTimeoutMs 2000
   if($r.classification -ne 'PASS' -or -not $r.capture_flushed -or $r.failure){throw 'RestoreStop failed; retain first failure'}
  } catch {$cleanupFailure=$_.Exception.Message;Write-Output "Cleanup failure: $cleanupFailure"}
 } elseif(Test-Path -LiteralPath "$out/bootstrap-failure.json") {
  $b=Get-Content -LiteralPath "$out/bootstrap-failure.json" -Raw|ConvertFrom-Json
  if($b.spawned -and $b.cleanup.decision -ne 'PASS'){$cleanupFailure='Bootstrap rollback incomplete'}
 }
 Save 'native-envelope-result' @{at=(Get-Date).ToUniversalTime().ToString('o');failure=$failure;cleanup_failure=$cleanupFailure;day122='BLOCKED';day123='NOT_STARTED'}
}
if($failure -or $cleanupFailure){exit 1}

