param(
  [Parameter(Mandatory)]
  [ValidatePattern('^closure-[0-9-]+-r4$')]
  [string]$RunId,
  [ValidateRange(5556,5556)]
  [int]$Port = 5556,
  [ValidateRange(1,65535)]
  [int]$GrpcPort = 8554,
  [ValidateSet('PawMate_AVD')]
  [string]$SourceAvdName = 'PawMate_AVD'
)

$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path
$day = Join-Path $root 'output-evidence/ui-v033-v034-runtime/day-103/android-emulator'
$run = Join-Path $day $RunId
$sourceRun = Join-Path $day 'closure-20260916-1245-r3'
$sourceAvd = Join-Path $env:USERPROFILE ".android/avd/$sourceAvdName.avd"
$sourceIni = Join-Path $env:USERPROFILE ".android/avd/$sourceAvdName.ini"
$cloneName = 'PawMate_D103_API_36'
$cloneHome = Join-Path $run 'avd-home'
$cloneDir = Join-Path $cloneHome "$cloneName.avd"
$sdk = 'C:/Users/duongnx/AppData/Local/Android/Sdk'
$adb = Join-Path $sdk 'platform-tools/adb.exe'
$emulator = Join-Path $sdk 'emulator/emulator.exe'

if (Test-Path -LiteralPath $run) { throw 'Run already exists; preserve first attempt' }
if (-not (Test-Path -LiteralPath $sourceAvd)) { throw 'Source AVD missing' }
if (-not (Test-Path -LiteralPath $sourceIni)) { throw 'Source AVD ini missing' }
if (-not (Test-Path -LiteralPath $sourceRun)) { throw 'Frozen source run missing' }

$devices = & $adb devices -l
if ($LASTEXITCODE -ne 0 -or ($devices -join "`n") -match "emulator-$Port") {
  throw 'Target serial occupied or ADB unavailable'
}

New-Item -ItemType Directory -Path $run, $cloneDir -Force | Out-Null

$sourceMetadata = @(
  $sourceIni,
  (Join-Path $sourceAvd 'config.ini')
) | ForEach-Object {
  [ordered]@{
    path = $_
    bytes = (Get-Item -LiteralPath $_).Length
    sha256 = (Get-FileHash -LiteralPath $_ -Algorithm SHA256).Hash
  }
}
$sourceMetadata | ConvertTo-Json -Depth 4 | Set-Content -LiteralPath (Join-Path $run 'source-avd-before.json') -Encoding utf8
$devices | Set-Content -LiteralPath (Join-Path $run 'devices-before.txt') -Encoding utf8
git -C $root rev-parse HEAD | Set-Content -LiteralPath (Join-Path $run 'head.txt') -Encoding utf8
git -C $root status --porcelain=v1 --untracked-files=no | Set-Content -LiteralPath (Join-Path $run 'dirty-status.txt') -Encoding utf8

$frozen = Get-Content -LiteralPath (Join-Path $sourceRun 'final-builds.json') -Raw -Encoding utf8 | ConvertFrom-Json
$artifactMap = [ordered]@{
  'qa-final.apk' = 'qa-final.apk'
  'production-final.apk' = 'production-final.apk'
}
foreach ($entry in $artifactMap.GetEnumerator()) {
  $from = Join-Path $sourceRun $entry.Value
  if (-not (Test-Path -LiteralPath $from)) { throw "Frozen artifact missing: $from" }
  Copy-Item -LiteralPath $from -Destination (Join-Path $run $entry.Key)
}
Copy-Item -LiteralPath (Join-Path $sourceRun 'collector-build') -Destination (Join-Path $run 'collector-build') -Recurse

$qaHash = (Get-FileHash -LiteralPath (Join-Path $run 'qa-final.apk')).Hash
$prodHash = (Get-FileHash -LiteralPath (Join-Path $run 'production-final.apk')).Hash
$collectorHash = (Get-FileHash -LiteralPath (Join-Path $run 'collector-build/collector.jar')).Hash
if ($qaHash -ne $frozen.qa_apk_sha256 -or $prodHash -ne $frozen.production_apk_sha256 -or $collectorHash -ne $frozen.collector_sha256) {
  throw 'Frozen artifact hash mismatch'
}
$frozen | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath (Join-Path $run 'final-builds.json') -Encoding utf8

$configPath = Join-Path $sourceAvd 'config.ini'
$config = [IO.File]::ReadAllText($configPath)
$config = [regex]::Replace($config, '(?m)^\s*(avd\.id|AvdId)\s*=.*$', "avd.id=$cloneName")
$config = [regex]::Replace($config, '(?m)^\s*(avd\.name|avd\.ini\.displayname)\s*=.*$', "avd.name=$cloneName")
[IO.File]::WriteAllText((Join-Path $cloneDir 'config.ini'), $config, [Text.UTF8Encoding]::new($false))
$cloneIni = "avd.ini.encoding=UTF-8`npath=$($cloneDir.Replace('\','/'))`ntarget=android-36`n"
[IO.File]::WriteAllText((Join-Path $cloneHome "$cloneName.ini"), $cloneIni, [Text.UTF8Encoding]::new($false))

$previousAvdHome = $env:ANDROID_AVD_HOME
try {
  $env:ANDROID_AVD_HOME = $cloneHome
  $arguments = @(
    '-avd', $cloneName,
    '-port', [string]$Port,
    '-no-snapshot-load', '-no-snapshot-save', '-no-boot-anim',
    '-no-window', '-crash-report-mode', 'never', '-no-metrics',
    '-wipe-data', '-gpu', 'swiftshader_indirect',
    '-grpc', [string]$GrpcPort
  )
  $process = Start-Process -FilePath $emulator -ArgumentList $arguments -WindowStyle Hidden -PassThru `
    -RedirectStandardOutput (Join-Path $run 'emulator.stdout.log') `
    -RedirectStandardError (Join-Path $run 'emulator.stderr.log')
  $owned = Get-CimInstance Win32_Process -Filter "ProcessId=$($process.Id)"
  [ordered]@{
    run_id = $RunId
    pid = $process.Id
    process_start_time = $owned.CreationDate.ToString('o')
    command_line = $owned.CommandLine
    serial = "emulator-$Port"
    source_avd = $sourceAvdName
    clone_name = $cloneName
    clone_path = $cloneHome
    api = 36
    grpc_port = $GrpcPort
    started_at = (Get-Date).ToString('o')
  } | ConvertTo-Json -Depth 4 | Set-Content -LiteralPath (Join-Path $run 'device-owner.json') -Encoding utf8
} finally {
  $env:ANDROID_AVD_HOME = $previousAvdHome
}

$deadline = (Get-Date).AddSeconds(180)
$boot = ''
while ((Get-Date) -lt $deadline) {
  if ($process.HasExited) { throw "Owned emulator exited $($process.ExitCode)" }
  $boot = ((& $adb -s "emulator-$Port" shell getprop sys.boot_completed 2>$null) -join '').Trim()
  if ($LASTEXITCODE -eq 0 -and $boot -eq '1') { break }
  Start-Sleep -Seconds 2
}
if ($boot -ne '1') { throw 'Boot deadline exceeded' }

& $adb -s "emulator-$Port" install -r (Join-Path $run 'qa-final.apk') 1> (Join-Path $run 'install.stdout.log') 2> (Join-Path $run 'install.stderr.log')
if ($LASTEXITCODE -ne 0) { throw 'QA install failed' }

$installedPath = ((& $adb -s "emulator-$Port" shell pm path com.pawmate.pawmate_mobile) -join '').Trim() -replace '^package:', ''
if (-not $installedPath) { throw 'Installed package path missing' }
& $adb -s "emulator-$Port" pull $installedPath (Join-Path $run 'installed-qa.apk') 1> (Join-Path $run 'pull.stdout.log') 2> (Join-Path $run 'pull.stderr.log')
if ($LASTEXITCODE -ne 0) { throw 'Installed APK pull failed' }
if ((Get-FileHash -LiteralPath (Join-Path $run 'installed-qa.apk')).Hash -ne $qaHash) { throw 'Installed APK hash mismatch' }

$settings = [ordered]@{}
foreach ($key in @('accessibility_enabled','enabled_accessibility_services','touch_exploration_enabled')) {
  $settings[$key] = ((& $adb -s "emulator-$Port" shell settings get secure $key) -join '').Trim()
}
$settings.font_scale = ((& $adb -s "emulator-$Port" shell settings get system font_scale) -join '').Trim()
$settings.location_enabled = ((& $adb -s "emulator-$Port" shell cmd location is-location-enabled) -join '').Trim()
$settings | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $run 'device-settings-before.json') -Encoding utf8

$network = [ordered]@{}
foreach ($key in @('wifi_on','mobile_data')) {
  $network[$key] = ((& $adb -s "emulator-$Port" shell settings get global $key) -join '').Trim()
}
$network | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $run 'network-before.json') -Encoding utf8

& $adb -s "emulator-$Port" shell dumpsys package com.google.android.marvin.talkback 1> (Join-Path $run 'talkback-package.txt') 2> (Join-Path $run 'talkback-package.stderr.log')
& $adb -s "emulator-$Port" shell dumpsys package com.pawmate.pawmate_mobile 1> (Join-Path $run 'package-before.txt') 2> (Join-Path $run 'package-before.stderr.log')

[ordered]@{
  run_id = $RunId
  status = 'READY_FOR_CANARY'
  source_run = Split-Path $sourceRun -Leaf
  frozen_source_sha256 = $frozen.source_sha256
  qa_apk_sha256 = $qaHash
  production_apk_sha256 = $prodHash
  collector_sha256 = $collectorHash
  serial = "emulator-$Port"
  api = 36
  created_at = (Get-Date).ToString('o')
  day104 = 'NOT_STARTED'
} | ConvertTo-Json -Depth 4 | Set-Content -LiteralPath (Join-Path $run 'run.json') -Encoding utf8

Write-Output "ALTERNATE_AVD_READY $run"
