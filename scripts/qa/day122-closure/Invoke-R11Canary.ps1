$ErrorActionPreference='Stop'
$repo='D:/My Playground/PawMate'
$out="$repo/output-evidence/ui-v033-v034-runtime/day-122/closure-20261022-r11"
if(Test-Path -LiteralPath "$out/manifest.json"){throw 'R11 sealed; no dispatch'}
. "$PSScriptRoot/CommandMonitor.ps1"
$authority=Get-Content -LiteralPath "$out/native-authority.json" -Raw -Encoding UTF8|ConvertFrom-Json
if(-not $authority.authorized -or $authority.max_builds -ne 0 -or $authority.max_boots -ne 1 -or $authority.max_native_entries -ne 1 -or $authority.max_native_corrections -ne 0){throw 'R11 authority mismatch'}
$node=(Get-Command node.exe -ErrorAction Stop).Source
$ps=(Get-Command powershell.exe -ErrorAction Stop).Source
function Save($name,$value){$file="$out/$name.json";if(Test-Path -LiteralPath $file){throw 'Immutable receipt exists'};[IO.File]::WriteAllText($file,($value|ConvertTo-Json -Depth 16),[Text.UTF8Encoding]::new($false))}
function AssertTime {if((Get-Date).ToUniversalTime() -ge [DateTime]::Parse($authority.deadline).ToUniversalTime().AddMinutes(-10)){throw 'Cleanup reserve reached; no new stage'}}
function Run($name,$exe,[string[]]$arguments,[int]$timeoutMs){
 AssertTime
 $result=Invoke-Day122BoundedCommand -FilePath $exe -Arguments ($arguments -join ' ') -WorkingDirectory $repo -OutputPrefix "$out/$name-command" -ProcessTimeoutMs $timeoutMs -DrainTimeoutMs 2000
 Write-Output "$name exit=$($result.exit_code) capture=$($result.classification)"
 if($result.classification -ne 'PASS' -or -not $result.capture_flushed -or $result.failure){throw "$name failed; no retry"}
}
Save 'native-envelope-started' @{at=(Get-Date).ToUniversalTime().ToString('o');pid=$PID;deadline=$authority.deadline;new_builds=0;native_corrections=0}
$env:D122_NATIVE_TRANCHE='r11';$failure=$null;$cleanupFailure=$null
try {
 AssertTime
 & "$PSScriptRoot/DeviceCanary.ps1" -Phase Start -EvidenceRoot $out
 if(-not(Test-Path -LiteralPath "$out/owner.json")){throw 'Owned boot receipt missing'}
 Save 'boot-command' @{at=(Get-Date).ToUniversalTime().ToString('o');exit_code=0;owner_receipt="$out/owner.json"}
 Run 'setup' $ps @('-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File','scripts/qa/day122-closure/DeviceCanary.ps1','-Phase','Setup','-EvidenceRoot',"`"$out`"") 150000
 Run 'journey' $node @('scripts/qa/day122-closure/native-journey.mjs','TB-HOME-PET','360','800') 300000
} catch {
 $failure=@{message=$_.Exception.Message;script_stack=$_.ScriptStackTrace;position=$_.InvocationInfo.PositionMessage}
 Write-Output "Primary failure: $($failure.message)"
} finally {
 if(Test-Path -LiteralPath "$out/owner.json") {
  try {
   $result=Invoke-Day122BoundedCommand -FilePath $ps -Arguments "-NoProfile -NonInteractive -ExecutionPolicy Bypass -File scripts/qa/day122-closure/DeviceCanary.ps1 -Phase RestoreStop -EvidenceRoot `"$out`"" -WorkingDirectory $repo -OutputPrefix "$out/restore-stop-command" -ProcessTimeoutMs 120000 -DrainTimeoutMs 2000
   if($result.classification -ne 'PASS' -or -not $result.capture_flushed -or $result.failure){throw 'RestoreStop failed; retain first failure'}
  } catch {$cleanupFailure=$_.Exception.Message;Write-Output "Cleanup failure: $cleanupFailure"}
 } elseif(Test-Path -LiteralPath "$out/bootstrap-failure.json") {
  # Bootstrap itself always attempts owned rollback, independent of owner receipt.
  $bootstrap=Get-Content -LiteralPath "$out/bootstrap-failure.json" -Raw|ConvertFrom-Json
  if($bootstrap.spawned -and $bootstrap.cleanup.decision -ne 'PASS'){$cleanupFailure='Bootstrap rollback incomplete; retain evidence'}
 }
 Save 'native-envelope-result' @{at=(Get-Date).ToUniversalTime().ToString('o');failure=$failure;cleanup_failure=$cleanupFailure;day122='BLOCKED';day123='NOT_STARTED'}
}
if($failure -or $cleanupFailure){exit 1}
