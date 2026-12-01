$ErrorActionPreference='Stop'
$repo='D:/My Playground/PawMate'
$out="$repo/output-evidence/ui-v033-v034-runtime/day-122/talkback-api35-preflight-20261102"
. "$PSScriptRoot/CommandMonitor.ps1"
$node=(Get-Command node.exe).Source
$ps=(Get-Command powershell.exe).Source
$adb='C:/Users/duongnx/AppData/Local/Android/Sdk/platform-tools/adb.exe'
function Save($name,$value){[IO.File]::WriteAllText("$out/$name.json",($value|ConvertTo-Json -Depth 12),[Text.UTF8Encoding]::new($false))}
$failure=$null;$cleanupFailure=$null
try {
 & "$PSScriptRoot/DeviceTalkBackPreflight.ps1" -Phase Start -EvidenceRoot $out
 $setup=Invoke-Day122BoundedCommand -FilePath $ps -Arguments "-NoProfile -NonInteractive -ExecutionPolicy Bypass -File scripts/qa/day122-closure/DeviceTalkBackPreflight.ps1 -Phase Setup -EvidenceRoot `"$out`"" -WorkingDirectory $repo -OutputPrefix "$out/setup-command" -ProcessTimeoutMs 150000 -DrainTimeoutMs 2000
 if($setup.classification -ne 'PASS' -or $setup.failure){throw 'Setup failed'}
 foreach($row in @(@('package-list','pm list packages com.google.android.marvin.talkback'),@('package-detail','dumpsys package com.google.android.marvin.talkback'),@('service-state','dumpsys accessibility'))) {
  $r=Invoke-Day122BoundedCommand -FilePath $adb -Arguments "-s emulator-5556 shell $($row[1])" -WorkingDirectory $repo -OutputPrefix "$out/$($row[0])" -ProcessTimeoutMs 15000 -DrainTimeoutMs 2000
  if($r.classification -ne 'PASS' -or $r.failure){throw "Probe failed $($row[0])"}
 }
 $packages=[IO.File]::ReadAllText("$out/package-list.stdout.log")
 $detail=[IO.File]::ReadAllText("$out/package-detail.stdout.log")
 $present=$packages -match '(?m)^package:com\.google\.android\.marvin\.talkback\s*$'
 Save 'discovery' @{at=(Get-Date).ToUniversalTime().ToString('o');serial='emulator-5556';api=35;package='com.google.android.marvin.talkback';package_present=$present;version_name=if($detail-match 'versionName=([^\s]+)'){$Matches[1]}else{$null};talkback_acceptance='NOT_RUN';builds=0;native_entries=0;classification=if($present){'PACKAGE_AVAILABLE_REQUIRES_SERVICE_AND_ACTION_PROOF'}else{'ENVIRONMENT_DEPENDENCY_MISSING_TALKBACK'}}
} catch {$failure=@{message=$_.Exception.Message;stack=$_.ScriptStackTrace}}
finally {
 if(Test-Path "$out/owner.json") {
  try {
   $r=Invoke-Day122BoundedCommand -FilePath $ps -Arguments "-NoProfile -NonInteractive -ExecutionPolicy Bypass -File scripts/qa/day122-closure/DeviceTalkBackPreflight.ps1 -Phase RestoreStop -EvidenceRoot `"$out`"" -WorkingDirectory $repo -OutputPrefix "$out/restore-stop-command" -ProcessTimeoutMs 120000 -DrainTimeoutMs 2000
   if($r.classification -ne 'PASS' -or $r.failure){throw 'Cleanup failed'}
  } catch {$cleanupFailure=$_.Exception.Message}
 }
 Save 'result' @{at=(Get-Date).ToUniversalTime().ToString('o');failure=$failure;cleanup_failure=$cleanupFailure;day122='BLOCKED';day123='NOT_STARTED'}
}
if($failure -or $cleanupFailure){exit 1}
