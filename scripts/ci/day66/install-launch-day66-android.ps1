param(
  [string]$Root = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path,
  [string]$Serial = 'emulator-5554'
)

$ErrorActionPreference = 'Stop'
$sdk = 'C:\Users\duongnx\AppData\Local\Android\Sdk'
$adb = Join-Path $sdk 'platform-tools\adb.exe'
$output = Join-Path $Root 'output-evidence\day66'
$apk = Join-Path $output 'pawmate-day66-android-test-debug.apk'
$package = 'com.pawmate.pawmate_mobile'
$component = "$package/.MainActivity"
New-Item -ItemType Directory -Force -Path $output | Out-Null

if (-not (Test-Path -LiteralPath $apk)) {
  throw "Day 66 APK is missing: $apk"
}

$startedAt = Get-Date
$installOutput = & $adb -s $Serial install -r -t $apk 2>&1
$installExit = $LASTEXITCODE
$installOutput | Set-Content -LiteralPath (Join-Path $output 'adb-install.raw.txt') -Encoding UTF8
if ($installExit -ne 0 -or ($installOutput -join "`n") -notmatch 'Success') {
  throw "adb install failed with exit $installExit`: $($installOutput -join ' | ')"
}

$packagePath = (& $adb -s $Serial shell pm path $package 2>&1).Trim()
if ($LASTEXITCODE -ne 0 -or $packagePath -notmatch '^package:') {
  throw "Package path verification failed: $packagePath"
}

$clearOutput = & $adb -s $Serial shell pm clear $package 2>&1
if ($LASTEXITCODE -ne 0 -or ($clearOutput -join "`n") -notmatch 'Success') {
  throw "Package clear failed: $($clearOutput -join ' | ')"
}
& $adb -s $Serial logcat -c
if ($LASTEXITCODE -ne 0) {
  throw 'Unable to clear logcat before cold start.'
}

$launchOutput = & $adb -s $Serial shell am start -S -W -n $component 2>&1
$launchExit = $LASTEXITCODE
$launchOutput | Set-Content -LiteralPath (Join-Path $output 'adb-cold-start.raw.txt') -Encoding UTF8
if ($launchExit -ne 0 -or ($launchOutput -join "`n") -notmatch 'Status:\s*ok') {
  throw "Cold start failed with exit $launchExit`: $($launchOutput -join ' | ')"
}

Start-Sleep -Seconds 4
$pidText = (& $adb -s $Serial shell pidof $package 2>&1).Trim()
if ($LASTEXITCODE -ne 0 -or $pidText -notmatch '^\d+$') {
  throw "Application process is not alive: $pidText"
}

$activityDump = & $adb -s $Serial shell dumpsys activity activities
$activityDump | Set-Content -LiteralPath (Join-Path $output 'dumpsys-activity.raw.txt') -Encoding UTF8
if (($activityDump -join "`n") -notmatch [regex]::Escape($package)) {
  throw 'PawMate is not present in the activity stack after launch.'
}

$packageDump = & $adb -s $Serial shell dumpsys package $package
$packageDump | Set-Content -LiteralPath (Join-Path $output 'dumpsys-package.raw.txt') -Encoding UTF8

$remoteScreenshot = '/sdcard/day66-app-shell.png'
$remoteUi = '/sdcard/day66-app-shell.xml'
& $adb -s $Serial shell screencap -p $remoteScreenshot
if ($LASTEXITCODE -ne 0) {
  throw 'Unable to capture the app-shell screenshot.'
}
& $adb -s $Serial pull $remoteScreenshot (Join-Path $output 'day66-app-shell.png') | Out-Null
if ($LASTEXITCODE -ne 0) {
  throw 'Unable to pull the app-shell screenshot.'
}
& $adb -s $Serial shell uiautomator dump $remoteUi | Out-Null
if ($LASTEXITCODE -ne 0) {
  throw 'Unable to capture the app-shell UI hierarchy.'
}
& $adb -s $Serial pull $remoteUi (Join-Path $output 'day66-app-shell.xml') | Out-Null
if ($LASTEXITCODE -ne 0) {
  throw 'Unable to pull the app-shell UI hierarchy.'
}
& $adb -s $Serial shell rm -f $remoteScreenshot $remoteUi

$logcat = & $adb -s $Serial logcat -d -v threadtime --pid=$pidText
$logcat | Set-Content -LiteralPath (Join-Path $output 'logcat-app-shell.raw.txt') -Encoding UTF8
$fatalMatches = @(
  $logcat |
    Select-String -Pattern 'FATAL EXCEPTION|AndroidRuntime.*FATAL|ANR in|Application Not Responding'
)

$finishedAt = Get-Date
$result = [ordered]@{
  status = if ($fatalMatches.Count -eq 0) { 'PASS' } else { 'FAIL' }
  testOnly = $true
  serial = $Serial
  package = $package
  component = $component
  apk = $apk
  startedAt = $startedAt.ToString('o')
  finishedAt = $finishedAt.ToString('o')
  install = [ordered]@{
    exitCode = $installExit
    result = ($installOutput -join "`n").Trim()
    packagePath = $packagePath
  }
  coldStart = [ordered]@{
    exitCode = $launchExit
    processId = [int]$pidText
    activityStatus = (($launchOutput | Select-String 'Status:').Line -join '').Trim()
    totalTimeMs = [int](($launchOutput | Select-String 'TotalTime:').Line -replace '.*TotalTime:\s*', '')
    waitTimeMs = [int](($launchOutput | Select-String 'WaitTime:').Line -replace '.*WaitTime:\s*', '')
  }
  screenshot = 'output-evidence/day66/day66-app-shell.png'
  uiHierarchy = 'output-evidence/day66/day66-app-shell.xml'
  fatalLogcatMatches = $fatalMatches.Count
}
$result | ConvertTo-Json -Depth 6 | Set-Content -LiteralPath (Join-Path $output 'android-install-launch-result.json') -Encoding UTF8
$result | ConvertTo-Json -Depth 6

if ($fatalMatches.Count -gt 0) {
  throw "Fatal Android runtime signatures found: $($fatalMatches.Count)"
}
