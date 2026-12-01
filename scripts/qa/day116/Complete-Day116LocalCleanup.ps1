param([Parameter(Mandatory=$true)][string]$EvidenceDirectory)
$ErrorActionPreference='Stop'
$receipt=Get-Content -Raw -LiteralPath (Join-Path $EvidenceDirectory 'full-lint-final-r23.result.json') | ConvertFrom-Json
if($receipt.exit_code -ne 0){throw 'Final full suite is not successful'}
$out=Join-Path $EvidenceDirectory 'cleanup-observation.json'
if(Test-Path -LiteralPath $out){throw 'Cleanup observation already exists; do not overwrite'}
$completed=@()
foreach($id in @(58756,23892,29996,28056)){
  $p=Get-CimInstance Win32_Process -Filter "ProcessId=$id"
  if($p -and $p.CreationDate -lt [datetime]'2026-10-19T10:04:20+07:00' -and $p.CreationDate -gt [datetime]'2026-10-19T10:03:00+07:00'){
    throw "Owned final test process $id still exists; stop finalization"
  }
  $completed+=@{pid=$id;state='original owned process exited';pid_reused=[bool]$p}
}
$daemon=Get-CimInstance Win32_Process -Filter 'ProcessId=24668'
$daemonProof=$null
if($daemon){
  $expected=[datetimeoffset]'2026-10-19T10:03:22.261036+07:00'
  if($daemon.CreationDate.ToUniversalTime().Ticks -ne $expected.UtcTicks -or
     $daemon.CommandLine -notmatch 'org.gradle.launcher.daemon.bootstrap.GradleDaemon 9.1.0' -or
     $daemon.ExecutablePath -ne 'D:\Java\jdk-17-portable\jdk-17.0.19+10\bin\java.exe'){
    throw 'Gradle PID ownership no longer matches; do not stop unrelated runtime'
  }
  $log='C:/Users/duongnx/.gradle/daemon/9.1.0/daemon-24668.out.log'
  $text=Get-Content -Raw -LiteralPath $log
  if($text -notmatch 'currentDir=D:\\mp\\PawMate\\mobile\\android' -or $text -notmatch 'The daemon has finished executing the build.'){
    throw 'Gradle daemon lacks completed PawMate build evidence'
  }
  $daemonProof=@{pid=$daemon.ProcessId;start=$daemon.CreationDate.ToString('o');command=$daemon.CommandLine;path=$daemon.ExecutablePath;log=$log}
  Stop-Process -Id $daemon.ProcessId -ErrorAction Stop
  $process=Get-Process -Id $daemon.ProcessId -ErrorAction SilentlyContinue
  if($process){if(-not $process.WaitForExit(5000)){throw 'Owned daemon cleanup did not complete'}}
  if(Get-CimInstance Win32_Process -Filter 'ProcessId=24668'){throw 'Daemon remains or PID was reused; inspect before continuing'}
}
$remaining=@(Get-CimInstance Win32_Process | Where-Object {
  $_.Name -in @('dart.exe','dartvm.exe','flutter_tester.exe','dartaotruntime.exe') -and
  $_.CommandLine -match 'D:\\mp\\PawMate\\mobile|flutter_tools.snapshot.*test --no-pub --coverage --concurrency=1'
} | Select-Object ProcessId,CreationDate,CommandLine)
if($remaining.Count){throw 'PawMate test writer remains'}
$data=@{decision='PASS';at=(Get-Date).ToString('o');owned_processes=$remaining;completed_processes=$completed;stopped_owned_daemon=$daemonProof;
  external_writes=0;resources_created=0;settings_changed=0;
  scope='No emulator/cloud fixtures/system settings or aliases created. Stopped only the exact newly created idle Gradle daemon; final test process identities verified exited.'}
[IO.File]::WriteAllText($out,($data|ConvertTo-Json -Depth 8),[Text.UTF8Encoding]::new($false))
Write-Output ($data|ConvertTo-Json -Depth 8)
