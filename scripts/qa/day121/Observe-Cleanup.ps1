$ErrorActionPreference='Stop'
$out='D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-121/run-20261019-r1'
$target=Join-Path $out 'cleanup-observation.json'
if(Test-Path -LiteralPath $target){throw 'Immutable observation exists'}
$names=@('closure-focused','serial-regression-known-excluded','closure-analyze','serial-build','validator-tests-final')
$receipts=@($names|ForEach-Object {
  $r=Get-Content -LiteralPath (Join-Path $out "$_.result.json") -Raw -Encoding UTF8|ConvertFrom-Json
  if($r.exit_code -ne 0){throw "Required command not successful: $_"}
  [ordered]@{name=$_;exit_code=$r.exit_code;finished_at=$r.finished_at}
})
$writers=@(Get-CimInstance Win32_Process|Where-Object {
  $_.Name -match '^(dart|dartvm|dartaotruntime|flutter_tester|powershell|pwsh|node|python)\.exe$' -and
  $_.CommandLine -match 'day121|day-121' -and $_.ProcessId -ne $PID
}|Select-Object ProcessId,ParentProcessId,Name,CreationDate)
$data=[ordered]@{at=(Get-Date).ToString('o');decision=if($writers.Count -eq 0){'PASS'}else{'REVIEW_REQUIRED'};method='Exact Day121 command receipts closed plus scoped Win32_Process observation; unrelated infrastructure untouched';owned_active_writers=$writers;receipts=$receipts;native_devices_touched=$false;settings_changed=0;cloud_writes=0;limit='Shared Gradle/analysis daemon may remain; no claim about unrelated process ownership. Verified owned stalled compiler tree was stopped separately.'}
[IO.File]::WriteAllText($target,($data|ConvertTo-Json -Depth 8),[Text.UTF8Encoding]::new($false))
$data|ConvertTo-Json -Depth 8
if($writers.Count -gt 0){throw 'Potential writer remains; cleanup not PASS'}
