$ErrorActionPreference='Stop'
$repo='D:/My Playground/PawMate'
$out="$repo/output-evidence/ui-v033-v034-runtime/day-122/closure-20261110-r27"
. "$PSScriptRoot/CommandMonitor.ps1"
$authority=Get-Content "$out/contract.json" -Raw|ConvertFrom-Json
if(Test-Path "$out/manifest.json"){throw 'Sealed run'}
$node=(Get-Command node.exe).Source;$ps=(Get-Command powershell.exe).Source
function Save($name,$value){$p="$out/$name.json";if(Test-Path $p){throw 'Immutable receipt exists'};[IO.File]::WriteAllText($p,($value|ConvertTo-Json -Depth 12),[Text.UTF8Encoding]::new($false))}
function Run($name,$exe,$arguments,$limit){
 if((Get-Date).ToUniversalTime() -ge [DateTime]::Parse($authority.deadline).ToUniversalTime().AddMinutes(-10)){throw 'Cleanup reserve reached'}
 $r=Invoke-Day122BoundedCommand -FilePath $exe -Arguments $arguments -WorkingDirectory $repo -OutputPrefix "$out/$name-command" -ProcessTimeoutMs $limit -DrainTimeoutMs 2000
 Write-Output "$name exit=$($r.exit_code) capture=$($r.classification)"
 if($r.classification -ne 'PASS' -or $r.failure -or -not $r.capture_flushed){throw "$name failed; no native retry"}
}
$failure=$null;$cleanupFailure=$null
Save 'dispatch' @{at=(Get-Date).ToUniversalTime().ToString('o');pid=$PID;max_native_entries=7;max_corrections=0;scope='Seven corrected fixtures with native metrics and host PNG; not TalkBack proof'}
try {
 & "$PSScriptRoot/DeviceCanaryR27.ps1" -Phase Start -EvidenceRoot $out
 Run 'setup' $ps "-NoProfile -NonInteractive -ExecutionPolicy Bypass -File scripts/qa/day122-closure/DeviceCanaryR27.ps1 -Phase Setup -EvidenceRoot `"$out`"" 150000
 foreach($slug in @('dt01-360','dt01-390','dt01-430','dt02-360','dt02-430','dt08-360','dt08-430')) {
  Run $slug $node "scripts/qa/day122-closure/fixture-native-r27.mjs $slug" 320000
 }
} catch {$failure=@{message=$_.Exception.Message;stack=$_.ScriptStackTrace}}
finally {
 if(Test-Path "$out/owner.json") {
  try {
   $r=Invoke-Day122BoundedCommand -FilePath $ps -Arguments "-NoProfile -NonInteractive -ExecutionPolicy Bypass -File scripts/qa/day122-closure/DeviceCanaryR27.ps1 -Phase RestoreStop -EvidenceRoot `"$out`"" -WorkingDirectory $repo -OutputPrefix "$out/restore-stop-command" -ProcessTimeoutMs 120000 -DrainTimeoutMs 2000
   if($r.classification -ne 'PASS' -or $r.failure -or -not $r.capture_flushed){throw 'Restore/readback/stop failed'}
  } catch {$cleanupFailure=$_.Exception.Message}
 }
 Save 'envelope-result' @{at=(Get-Date).ToUniversalTime().ToString('o');failure=$failure;cleanup_failure=$cleanupFailure;day122='BLOCKED';day123='NOT_STARTED'}
}
if($failure -or $cleanupFailure){exit 1}
