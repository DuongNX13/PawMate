$ErrorActionPreference='Stop'
$root='D:/My Playground/PawMate'
$out=Join-Path $root 'output-evidence/ui-v033-v034-runtime/day-119/run-20261019-r1'
$target=Join-Path $out 'cleanup-observation.json'
if(Test-Path -LiteralPath $target){throw 'Fresh observation required'}
$processes=@(Get-CimInstance Win32_Process | Where-Object {
  $_.Name -match '^(dart|dartaotruntime|flutter_tester|powershell|pwsh|node|python)\.exe$' -and
  $_.CommandLine -match 'day119|day-119' -and $_.ProcessId -ne $PID
} | Select-Object ProcessId,ParentProcessId,Name,CreationDate)
$required=@('responsive-final-r1','full-coverage-r1','analyze-r2','harness-r1','harness-audit-r1','build-debug-r1')
$receipts=@($required | ForEach-Object {
  $p=Join-Path $out "$_.result.json"
  $r=Get-Content -LiteralPath $p -Raw -Encoding UTF8 | ConvertFrom-Json
  if($r.exit_code -ne 0){throw "Unfinished/failed command $_"}
  [ordered]@{name=$_;exit_code=$r.exit_code;finished_at=$r.finished_at}
})
$data=[ordered]@{
  decision=if($processes.Count -eq 0){'PASS'}else{'REVIEW_REQUIRED'}
  at=(Get-Date).ToString('o')
  method='Win32_Process scoped command observation plus all owned command receipts closed; no process killed'
  owned_processes=$processes
  completed_commands=$receipts
  external_mutations=0
  native_devices_started=0
  cloud_fixtures_created=0
  settings_changed=0
  limits='Read-only scope scan; shared Gradle/analysis infrastructure is not terminated. No claim about unrelated process ownership.'
}
[IO.File]::WriteAllText($target,($data | ConvertTo-Json -Depth 8),[Text.UTF8Encoding]::new($false))
if($processes.Count -ne 0){throw 'Potential scoped process still active; inspect before publication'}
$data | ConvertTo-Json -Depth 8
