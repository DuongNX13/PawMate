param([Parameter(Mandatory=$true)][string]$EvidenceDirectory)
$ErrorActionPreference='Stop'
$r=Get-Content -Raw -LiteralPath (Join-Path $EvidenceDirectory 'state-affected-retest-r1.result.json')|ConvertFrom-Json
if($r.exit_code -ne 0){throw 'Targeted execution did not pass'}
$before=Get-Content -Raw -LiteralPath (Join-Path $EvidenceDirectory 'runtime-observation-start.json')|ConvertFrom-Json
if(-not $before.processes.Count){throw 'Missing owned runtime observation'}
$completed=@()
foreach($old in $before.processes){
  $current=Get-CimInstance Win32_Process -Filter "ProcessId=$($old.ProcessId)"
  if($current -and $current.CreationDate.ToUniversalTime().Ticks -eq ([datetimeoffset]$old.CreationDate).UtcTicks){throw 'Original owned runtime still active'}
  $completed+=@{pid=$old.ProcessId;start=$old.CreationDate;exited=$true;pid_reused=[bool]$current}
}
$ids=@($before.processes|ForEach-Object {$_.ProcessId})
$remaining=@(Get-CimInstance Win32_Process|Where-Object {
  $_.Name -in @('dart.exe','dartvm.exe','flutter_tester.exe','dartaotruntime.exe') -and
  ($_.ParentProcessId -in $ids -or $_.CommandLine -match 'D:\\mp\\PawMate\\mobile|flutter_tools.snapshot.*test --no-pub --concurrency=1')
}|Select-Object ProcessId,ParentProcessId,CreationDate,CommandLine)
if($remaining.Count){throw 'Test runtime or child remains; do not claim cleanup'}
$out=Join-Path $EvidenceDirectory 'cleanup-observation.json'
if(Test-Path -LiteralPath $out){throw 'Cleanup observation already exists'}
$result=@{decision='PASS';at=(Get-Date).ToString('o');owned_processes=$remaining;completed=$completed;settings_changed=0;external_writes=0;resources_created=0;
  scope='Owned test processes and descendants exited; no runtime killed, no emulator/cloud/system setting or alias created.'}
[IO.File]::WriteAllText($out,($result|ConvertTo-Json -Depth 7),[Text.UTF8Encoding]::new($false))
Write-Output ($result|ConvertTo-Json -Depth 7)
