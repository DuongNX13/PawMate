param(
  [string]$Root = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path,
  [string]$AvdName = 'PawMate_API_35',
  [int]$TimeoutSeconds = 240
)

$ErrorActionPreference = 'Stop'
$sdk = 'C:\Users\duongnx\AppData\Local\Android\Sdk'
$adb = Join-Path $sdk 'platform-tools\adb.exe'
$emulator = Join-Path $sdk 'emulator\emulator.exe'
$output = Join-Path $Root 'output-evidence\day66'
$stdoutPath = Join-Path $output 'emulator.stdout.raw.txt'
$stderrPath = Join-Path $output 'emulator.stderr.raw.txt'
$statePath = Join-Path $output 'emulator-runtime.json'
New-Item -ItemType Directory -Force -Path $output | Out-Null

foreach ($required in @($adb, $emulator)) {
  if (-not (Test-Path -LiteralPath $required)) {
    throw "Required Android executable missing: $required"
  }
}

$connectedBefore = @(
  & $adb devices |
    Select-Object -Skip 1 |
    Where-Object { $_ -match '^emulator-\d+\s+device' }
)
if ($connectedBefore.Count -gt 0) {
  throw "Day 66 requires a fresh emulator lane; already connected: $($connectedBefore -join ', ')"
}

Remove-Item -LiteralPath $stdoutPath, $stderrPath -Force -ErrorAction SilentlyContinue
$arguments = @(
  '-avd', $AvdName,
  '-no-window',
  '-no-audio',
  '-no-boot-anim',
  '-no-snapshot-load',
  '-no-snapshot-save',
  '-read-only',
  '-gpu', 'swiftshader_indirect'
)
$startedAt = Get-Date
$process = Start-Process `
  -FilePath $emulator `
  -ArgumentList $arguments `
  -RedirectStandardOutput $stdoutPath `
  -RedirectStandardError $stderrPath `
  -WindowStyle Hidden `
  -PassThru

$serial = $null
$bootCompleted = $false
$deadline = $startedAt.AddSeconds($TimeoutSeconds)
while ((Get-Date) -lt $deadline) {
  if ($process.HasExited) {
    throw "Emulator exited before boot; PID=$($process.Id), exit=$($process.ExitCode)"
  }
  $deviceLine = & $adb devices |
    Select-Object -Skip 1 |
    Where-Object { $_ -match '^emulator-\d+\s+device' } |
    Select-Object -First 1
  if ($deviceLine) {
    $serial = ($deviceLine -split '\s+')[0]
    $systemBoot = (& $adb -s $serial shell getprop sys.boot_completed 2>$null).Trim()
    $deviceBoot = (& $adb -s $serial shell getprop dev.bootcomplete 2>$null).Trim()
    $anim = (& $adb -s $serial shell getprop init.svc.bootanim 2>$null).Trim()
    if (($systemBoot -eq '1' -or $deviceBoot -eq '1') -and $anim -eq 'stopped') {
      $bootCompleted = $true
      break
    }
  }
  Start-Sleep -Seconds 2
}

if (-not $bootCompleted -or -not $serial) {
  throw "Emulator did not reach sys.boot_completed=1 or dev.bootcomplete=1 within $TimeoutSeconds seconds."
}

$properties = & $adb -s $serial shell getprop
$properties | Set-Content -LiteralPath (Join-Path $output 'emulator-getprop.raw.txt') -Encoding UTF8
$wmSize = (& $adb -s $serial shell wm size).Trim()
$wmDensity = (& $adb -s $serial shell wm density).Trim()
$bootFinishedAt = Get-Date
$runtime = [ordered]@{
  status = 'PASS'
  avdName = $AvdName
  serial = $serial
  emulatorPid = $process.Id
  startedAt = $startedAt.ToString('o')
  bootFinishedAt = $bootFinishedAt.ToString('o')
  bootSeconds = [math]::Round(($bootFinishedAt - $startedAt).TotalSeconds, 2)
  apiLevel = (& $adb -s $serial shell getprop ro.build.version.sdk).Trim()
  androidRelease = (& $adb -s $serial shell getprop ro.build.version.release).Trim()
  abi = (& $adb -s $serial shell getprop ro.product.cpu.abi).Trim()
  model = (& $adb -s $serial shell getprop ro.product.model).Trim()
  manufacturer = (& $adb -s $serial shell getprop ro.product.manufacturer).Trim()
  avdProperty = (& $adb -s $serial shell getprop ro.boot.qemu.avd_name).Trim()
  wmSize = $wmSize
  wmDensity = $wmDensity
  coldBootFlags = @('-no-snapshot-load', '-no-snapshot-save', '-read-only')
}
$runtime | ConvertTo-Json -Depth 5 | Set-Content -LiteralPath $statePath -Encoding UTF8
$runtime | ConvertTo-Json -Depth 5

if ($runtime.apiLevel -ne '35' -or $runtime.abi -ne 'x86_64') {
  throw "AVD contract mismatch: expected API 35/x86_64, got API $($runtime.apiLevel)/$($runtime.abi)"
}
