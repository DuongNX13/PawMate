[CmdletBinding()]
param(
  [string]$AvdName = 'PawMate_API_35',
  [int]$TimeoutSeconds = 300
)

$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
$output = Join-Path $root 'output-evidence\day78'
$build = Get-Content -LiteralPath (
  Join-Path $output 'day78-release-build-result.json'
) -Raw -Encoding UTF8 | ConvertFrom-Json
$apk = Join-Path $root $build.artifacts.apk.path
$sdk = Join-Path $env:LOCALAPPDATA 'Android\Sdk'
$adb = Join-Path $sdk 'platform-tools\adb.exe'
$emulator = Join-Path $sdk 'emulator\emulator.exe'
$package = [string]$build.application.packageName
$component = "$package/.MainActivity"
$serial = $null
$emulatorProcess = $null
$failure = $null
$result = $null
$preexistingPackageRemoved = $false
$startedAt = Get-Date

foreach ($required in @($apk, $adb, $emulator)) {
  if (-not (Test-Path -LiteralPath $required)) {
    throw "Day 78 device prerequisite missing: $required"
  }
}
$apkInfo = Get-Item -LiteralPath $apk
$apkSha = (Get-FileHash -LiteralPath $apk -Algorithm SHA256).
  Hash.ToLowerInvariant()
if (
  $apkInfo.Length -ne [long]$build.artifacts.apk.bytes -or
  $apkSha -ne [string]$build.artifacts.apk.sha256
) {
  throw 'Day 78 exact APK size/hash contract failed before device smoke.'
}
$existingDevices = @(
  & $adb devices |
    Select-Object -Skip 1 |
    Where-Object { $_ -match '^\S+\s+device' }
)
if ($existingDevices.Count -gt 0) {
  throw 'Day 78 requires a fresh Android device lane.'
}

try {
  $emulatorProcess = Start-Process `
    -FilePath $emulator `
    -ArgumentList @(
      '-avd', $AvdName,
      '-no-window',
      '-no-audio',
      '-no-boot-anim',
      '-no-snapshot-load',
      '-no-snapshot-save',
      '-read-only',
      '-gpu', 'swiftshader_indirect'
    ) `
    -RedirectStandardOutput (Join-Path $output 'day78-emulator.stdout.raw.txt') `
    -RedirectStandardError (Join-Path $output 'day78-emulator.stderr.raw.txt') `
    -WindowStyle Hidden `
    -PassThru
  $deadline = (Get-Date).AddSeconds($TimeoutSeconds)
  $boot = ''
  while ((Get-Date) -lt $deadline) {
    if ($emulatorProcess.HasExited) {
      throw 'Day 78 emulator exited before boot.'
    }
    $line = & $adb devices |
      Select-Object -Skip 1 |
      Where-Object { $_ -match '^emulator-\d+\s+device' } |
      Select-Object -First 1
    if ($line) {
      $serial = ($line -split '\s+')[0]
      $boot = (& $adb -s $serial shell getprop sys.boot_completed 2>$null).
        Trim()
      if ($boot -eq '1') { break }
    }
    Start-Sleep -Seconds 2
  }
  if (-not $serial -or $boot -ne '1') {
    throw 'Day 78 emulator did not become ready.'
  }
  & $adb -s $serial shell settings put global window_animation_scale 0 |
    Out-Null
  & $adb -s $serial shell settings put global transition_animation_scale 0 |
    Out-Null
  & $adb -s $serial shell settings put global animator_duration_scale 0 |
    Out-Null

  $preexistingPath = @(
    & $adb -s $serial shell pm path $package 2>$null
  ) -join "`n"
  if ($preexistingPath -match '^package:') {
    $uninstall = @(& $adb -s $serial uninstall $package 2>&1)
    $uninstallExit = $LASTEXITCODE
    if ($uninstallExit -ne 0 -or ($uninstall -join "`n") -notmatch 'Success') {
      throw 'Day 78 could not remove the pre-existing AVD package.'
    }
    $preexistingPackageRemoved = $true
  }

  $previousPreference = $ErrorActionPreference
  $ErrorActionPreference = 'Continue'
  try {
    $install = @(& $adb -s $serial install -r $apk 2>&1)
    $installExit = $LASTEXITCODE
  } finally {
    $ErrorActionPreference = $previousPreference
  }
  $installText = $install -join "`n"
  [System.IO.File]::WriteAllText(
    (Join-Path $output 'day78-release-install.raw.txt'),
    "$installText`n",
    [System.Text.UTF8Encoding]::new($false)
  )
  if ($installExit -ne 0 -or $installText -notmatch 'Success') {
    throw "Day 78 release APK install failed: $installText"
  }

  & $adb -s $serial shell pm clear $package | Out-Null
  & $adb -s $serial logcat -c | Out-Null
  $launch = @(& $adb -s $serial shell am start -S -W -n $component 2>&1)
  $launchExit = $LASTEXITCODE
  $launchText = $launch -join "`n"
  [System.IO.File]::WriteAllText(
    (Join-Path $output 'day78-release-cold-start.raw.txt'),
    "$launchText`n",
    [System.Text.UTF8Encoding]::new($false)
  )
  $amStatus = if ($launchText -match 'Status:\s*(\S+)') { $Matches[1] } else { '' }
  $totalTimeMs = if ($launchText -match 'TotalTime:\s*(\d+)') {
    [int]$Matches[1]
  } else { -1 }
  $processDeadline = (Get-Date).AddSeconds(15)
  $appPid = ''
  while ((Get-Date) -lt $processDeadline) {
    $appPid = (& $adb -s $serial shell pidof $package).Trim()
    if ($appPid -match '^\d+$') { break }
    Start-Sleep -Milliseconds 500
  }
  if (
    $launchExit -ne 0 -or
    $amStatus -ne 'ok' -or
    $appPid -notmatch '^\d+$'
  ) {
    throw 'Day 78 release app did not launch into a live process.'
  }

  Start-Sleep -Seconds 2
  $remoteScreenshot = '/sdcard/day78-release-home.png'
  & $adb -s $serial shell screencap -p $remoteScreenshot | Out-Null
  & $adb -s $serial pull $remoteScreenshot (
    Join-Path $output 'day78-release-home.png'
  ) | Out-Null
  & $adb -s $serial shell uiautomator dump /sdcard/day78-release-home.xml |
    Out-Null
  & $adb -s $serial pull /sdcard/day78-release-home.xml (
    Join-Path $output 'day78-release-home.xml'
  ) | Out-Null

  $screenshot = Get-Item -LiteralPath (
    Join-Path $output 'day78-release-home.png'
  )
  $signature = [System.IO.File]::ReadAllBytes($screenshot.FullName)[0..7]
  $validPng = [BitConverter]::ToString($signature).Replace('-', '') -eq
    '89504E470D0A1A0A'
  $uiXml = Get-Content -LiteralPath (
    Join-Path $output 'day78-release-home.xml'
  ) -Raw -Encoding UTF8
  $packageVisible = $uiXml -match [regex]::Escape($package)

  $packageDump = @(& $adb -s $serial shell dumpsys package $package 2>&1) -join "`n"
  [System.IO.File]::WriteAllText(
    (Join-Path $output 'day78-release-package.raw.txt'),
    "$packageDump`n",
    [System.Text.UTF8Encoding]::new($false)
  )
  $installedVersionName = if ($packageDump -match 'versionName=([^\s]+)') {
    $Matches[1]
  } else { '' }
  $installedVersionCode = if ($packageDump -match 'versionCode=(\d+)') {
    [int]$Matches[1]
  } else { -1 }
  $debuggable = $packageDump -match '(?m)^\s*flags=.*\bDEBUGGABLE\b'

  $meminfo = @(& $adb -s $serial shell dumpsys meminfo $package 2>&1) -join "`n"
  [System.IO.File]::WriteAllText(
    (Join-Path $output 'day78-release-meminfo.raw.txt'),
    "$meminfo`n",
    [System.Text.UTF8Encoding]::new($false)
  )
  $totalPssKb = if ($meminfo -match 'TOTAL PSS:\s+(\d+)') {
    [int]$Matches[1]
  } elseif ($meminfo -match '(?m)^\s*TOTAL\s+(\d+)\s+') {
    [int]$Matches[1]
  } else { -1 }

  $logcat = @(& $adb -s $serial logcat -d -v threadtime 2>&1) -join "`n"
  [System.IO.File]::WriteAllText(
    (Join-Path $output 'day78-release-logcat.raw.txt'),
    "$logcat`n",
    [System.Text.UTF8Encoding]::new($false)
  )
  $fatalAnr = @(
    [regex]::Matches($logcat, 'FATAL EXCEPTION|ANR in|am_anr', 'IgnoreCase')
  ).Count
  $pluginErrors = @(
    [regex]::Matches(
      $logcat,
      'MissingPluginException|ClassNotFoundException|NoClassDefFoundError|integration_test',
      'IgnoreCase'
    )
  ).Count
  $credentialPatterns = @(
    [regex]::Matches(
      $logcat,
      '\bBearer\s+[A-Za-z0-9._-]{20,}|\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.',
      'IgnoreCase'
    )
  ).Count
  $checks = [ordered]@{
    exactApk = $true
    install = $installExit -eq 0 -and $installText -match 'Success'
    launch = $launchExit -eq 0 -and $amStatus -eq 'ok'
    processAlive = $appPid -match '^\d+$'
    coldStart = $totalTimeMs -ge 0 -and $totalTimeMs -le 8000
    memory = $totalPssKb -ge 0 -and $totalPssKb -le 524288
    screenshot = $validPng -and $screenshot.Length -gt 0
    uiTree = $packageVisible
    version = (
      $installedVersionName -eq [string]$build.application.versionName -and
      $installedVersionCode -eq [int]$build.application.versionCode
    )
    nonDebuggable = -not $debuggable
    fatalAnr = $fatalAnr -eq 0
    pluginErrors = $pluginErrors -eq 0
    credentialPatterns = $credentialPatterns -eq 0
  }
  $status = if ($checks.Values -notcontains $false) { 'PASS' } else { 'FAIL' }
  $result = [ordered]@{
    schemaVersion = 1
    day = 78
    status = $status
    attempt = 'FINAL_EXACT_RETEST_AFTER_D78-P1-002'
    retries = 2
    capturedAt = (Get-Date).ToString('o')
    cloudMutationAttempted = $false
    exactBuild = $build.artifacts.apk
    certificateSha256 = $build.signing.certificateSha256
    device = [ordered]@{
      serial = $serial
      avd = $AvdName
      api = (& $adb -s $serial shell getprop ro.build.version.sdk).Trim()
      abi = (& $adb -s $serial shell getprop ro.product.cpu.abi).Trim()
    }
    install = [ordered]@{
      exitCode = $installExit
      result = $installText.Trim()
      preexistingAvdPackageRemoved = $preexistingPackageRemoved
    }
    application = [ordered]@{
      packageName = $package
      versionName = $installedVersionName
      versionCode = $installedVersionCode
      debuggable = $debuggable
      processId = [int]$appPid
    }
    coldStart = [ordered]@{
      status = $amStatus
      totalTimeMs = $totalTimeMs
      thresholdMs = 8000
    }
    memory = [ordered]@{
      totalPssKb = $totalPssKb
      totalPssMiB = [math]::Round($totalPssKb / 1024, 2)
      thresholdKb = 524288
    }
    visual = [ordered]@{
      screenshot = 'output-evidence/day78/day78-release-home.png'
      screenshotBytes = $screenshot.Length
      screenshotSha256 = (Get-FileHash -LiteralPath $screenshot.FullName -Algorithm SHA256).
        Hash.ToLowerInvariant()
      validPng = $validPng
      uiTree = 'output-evidence/day78/day78-release-home.xml'
      packageVisible = $packageVisible
    }
    runtimeSanity = [ordered]@{
      fatalAnrSignatureCount = $fatalAnr
      pluginErrorSignatureCount = $pluginErrors
      credentialPatternCount = $credentialPatterns
    }
    checks = $checks
  }
  if ($status -ne 'PASS') {
    $failure = "Day 78 device checks failed: $($checks | ConvertTo-Json -Compress)"
  }
} catch {
  $failure = $_.Exception.Message
} finally {
  if ($serial) {
    & $adb -s $serial emu kill 2>$null | Out-Null
  }
  $deadline = (Get-Date).AddSeconds(45)
  while ((Get-Date) -lt $deadline) {
    $devices = @(
      & $adb devices |
        Select-Object -Skip 1 |
        Where-Object { $_ -match '^emulator-\d+\s+device' }
    )
    if ($devices.Count -eq 0) { break }
    Start-Sleep -Milliseconds 500
  }
  if ($emulatorProcess -and -not $emulatorProcess.HasExited) {
    Stop-Process -Id $emulatorProcess.Id -Force -ErrorAction SilentlyContinue
  }
  $remaining = @(
    & $adb devices |
      Select-Object -Skip 1 |
      Where-Object { $_ -match '^emulator-\d+\s+device' }
  )
  $teardown = [ordered]@{
    schemaVersion = 1
    day = 78
    status = if ($remaining.Count -eq 0) { 'PASS' } else { 'FAIL' }
    stoppedAt = (Get-Date).ToString('o')
    emulatorSerial = $serial
    emulatorPresent = $remaining.Count -gt 0
    localBackendStarted = $false
    cloudMutationAttempted = $false
  }
  [System.IO.File]::WriteAllText(
    (Join-Path $output 'day78-release-device-teardown.json'),
    "$($teardown | ConvertTo-Json -Depth 8)`n",
    [System.Text.UTF8Encoding]::new($false)
  )
}

if ($result) {
  [System.IO.File]::WriteAllText(
    (Join-Path $output 'day78-release-device-smoke.json'),
    "$($result | ConvertTo-Json -Depth 12)`n",
    [System.Text.UTF8Encoding]::new($false)
  )
  $result | ConvertTo-Json -Depth 12
}
if ($failure) { throw $failure }
