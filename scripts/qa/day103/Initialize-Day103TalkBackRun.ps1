param(
 [Parameter(Mandatory)][ValidatePattern('^closure-[0-9-]+-r4$')][string]$RunId,
 [ValidateRange(60,480)][int]$CompletionMinutes=360
)
$ErrorActionPreference='Stop'
$root=(Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path
$run=Join-Path $root "output-evidence/ui-v033-v034-runtime/day-103/android-emulator/$RunId"
if(-not(Test-Path "$run/device-owner.json")-or-not(Test-Path "$run/final-builds.json")){throw 'Run contract missing'}
$owner=Get-Content "$run/device-owner.json" -Raw -Encoding utf8|ConvertFrom-Json -DateKind String
$build=Get-Content "$run/final-builds.json" -Raw -Encoding utf8|ConvertFrom-Json
if($owner.serial-ne 'emulator-5556'-or $owner.api-ne 36-or $owner.grpc_port-ne 8554){throw 'Wrong owned device'}
$process=Get-CimInstance Win32_Process -Filter "ProcessId=$($owner.pid)"
if(-not $process-or $process.CommandLine-ne $owner.command_line-or $process.CreationDate.ToString('o')-ne $owner.process_start_time){throw 'Owned emulator identity changed'}
$adb='C:/Users/duongnx/AppData/Local/Android/Sdk/platform-tools/adb.exe'
$state=(& $adb -s $owner.serial get-state 2>$null)-join ''
if($LASTEXITCODE-ne 0-or $state.Trim()-ne 'device'){throw 'Owned device is not online'}
$driver=Join-Path $PSScriptRoot 'grpc-touch.mjs'
$jar=Join-Path $run 'collector-build/collector.jar'
if((Get-FileHash $driver).Hash-ne $build.driver_sha256){throw 'Frozen driver hash changed'}
if((Get-FileHash $jar).Hash-ne $build.collector_sha256){throw 'Frozen collector hash changed'}
$installedPath=Join-Path $run 'collector-installed.json'
if(-not(Test-Path $installedPath)){
 $remote="/data/local/tmp/d103-$RunId-collector.jar"
 & $adb -s $owner.serial shell "test ! -e $remote"
 if($LASTEXITCODE-ne 0){throw 'Collector remote path already exists without run manifest'}
 & $adb -s $owner.serial push $jar $remote 1> "$run/collector-push.stdout.log" 2> "$run/collector-push.stderr.log"
 if($LASTEXITCODE-ne 0){throw 'Collector deployment failed'}
 $remoteHash=(((& $adb -s $owner.serial shell sha256sum $remote)-join '') -split '\s+')[0]
 if($remoteHash-ne $build.collector_sha256){throw 'Remote collector hash mismatch'}
 [ordered]@{run_id=$RunId;serial=$owner.serial;sha256=$remoteHash;remote_path=$remote;isolated=$true;verified_at=(Get-Date).ToString('o')}|ConvertTo-Json|Set-Content $installedPath -Encoding utf8
}else{
 $installed=Get-Content $installedPath -Raw -Encoding utf8|ConvertFrom-Json
 $remoteHash=(((& $adb -s $owner.serial shell sha256sum $installed.remote_path)-join '') -split '\s+')[0]
 if($remoteHash-ne $installed.sha256-or $remoteHash-ne $build.collector_sha256){throw 'Installed collector no longer matches'}
}
$budgetPath=Join-Path $run 'input-budget.json'
if(Test-Path $budgetPath){throw 'Input budget already initialized; preserve first envelope'}
[ordered]@{
 run_id=$RunId
 input_method='automated_emulator_grpc_touch'
 driver_path=$driver
 driver_sha256=(Get-FileHash $driver).Hash
 started_at=(Get-Date).ToString('o')
 deadline=(Get-Date).AddMinutes($CompletionMinutes).ToString('o')
 maximum_corrections_per_failure_class=1
 authorization='User instructed continuous completion without further approval on 2026-09-17.'
}|ConvertTo-Json|Set-Content $budgetPath -Encoding utf8
[ordered]@{run_id=$RunId;serial=$owner.serial;api=$owner.api;grpc_port=$owner.grpc_port;collector_sha256=$build.collector_sha256;driver_sha256=$build.driver_sha256;status='PASS';finished_at=(Get-Date).ToString('o')}|ConvertTo-Json|Set-Content "$run/talkback-run-initialization.json" -Encoding utf8
Write-Output 'DAY103_TALKBACK_RUN_INITIALIZED'
