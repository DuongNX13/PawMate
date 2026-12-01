$ErrorActionPreference='Stop'
$out='D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-121/run-20261019-r1'
$target=Join-Path $out 'stalled-regression-process-evidence.json'
if(Test-Path -LiteralPath $target){throw 'First failure evidence already exists'}
$expected=@(
  @{id=26040;parent=24960;name='dart.exe';start='2026-10-19T17:42:25';match='flutter_tools.snapshot.*test --coverage'},
  @{id=8600;parent=26040;name='dartvm.exe';start='2026-10-19T17:42:25';match='dart'},
  @{id=35808;parent=8600;name='dartaotruntime.exe';start='2026-10-19T17:42:27';match='flutter_test_compiler.2ad13c8b'}
)
$observed=@($expected|ForEach-Object {
  $e=$_;$p=Get-CimInstance Win32_Process -Filter "ProcessId=$($e.id)"
  if(-not $p -or $p.Name -ne $e.name -or $p.ParentProcessId -ne $e.parent -or $p.CreationDate.ToString('yyyy-MM-ddTHH:mm:ss') -ne $e.start -or $p.CommandLine -notmatch $e.match){throw "Ownership mismatch $($e.id)"}
  [ordered]@{pid=$p.ProcessId;parent=$p.ParentProcessId;name=$p.Name;started_at=$p.CreationDate.ToString('o');command=$p.CommandLine;cpu=(Get-Process -Id $p.ProcessId).CPU}
})
$log=Get-Item -LiteralPath (Join-Path $out 'closure-regression-known-excluded.stdout.log')
if(((Get-Date)-$log.LastWriteTime).TotalSeconds -lt 180){throw 'Log still progressing; do not stop'}
$data=[ordered]@{at=(Get-Date).ToString('o');classification='TEST_OR_ENV_FAILURE';reason='Compiler idle and stdout unchanged beyond180seconds during concurrent Flutter commands; exact cause inferred, not established';processes=$observed;log_bytes=$log.Length;log_last_write=$log.LastWriteTime.ToString('o');product_failure_claim=$false;action='Stop only verified owned descendants, deepest first; retain wrapper to close receipt'}
[IO.File]::WriteAllText($target,($data|ConvertTo-Json -Depth 8),[Text.UTF8Encoding]::new($false))
foreach($e in @($expected[2],$expected[1],$expected[0])) {
  $p=Get-Process -Id $e.id -ErrorAction SilentlyContinue
  if($p -and $p.StartTime.ToString('yyyy-MM-ddTHH:mm:ss') -eq $e.start){Stop-Process -InputObject $p -ErrorAction Stop}
}
Write-Output 'Stopped only verified owned stalled compiler tree; no user process or service terminated'
