param(
  [string]$Root = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path,
  [string]$ExpectedAvd = 'PawMate_API_35',
  [int]$EmulatorPid = 0
)

$ErrorActionPreference = 'Stop'
$sdk = 'C:\Users\duongnx\AppData\Local\Android\Sdk'
$adb = Join-Path $sdk 'platform-tools\adb.exe'
$output = Join-Path $Root 'output-evidence\day66'
$statePath = Join-Path $output 'emulator-runtime.json'
New-Item -ItemType Directory -Force -Path $output | Out-Null

$deviceLines = @(
  & $adb devices -l |
    Select-Object -Skip 1 |
    Where-Object { $_ -match '^emulator-\d+\s+device' }
)
if ($deviceLines.Count -ne 1) {
  throw "Expected exactly one ready emulator, found $($deviceLines.Count): $($deviceLines -join ', ')"
}

$serial = ($deviceLines[0] -split '\s+')[0]
$systemBoot = (& $adb -s $serial shell getprop sys.boot_completed).Trim()
$deviceBoot = (& $adb -s $serial shell getprop dev.bootcomplete).Trim()
$bootAnimation = (& $adb -s $serial shell getprop init.svc.bootanim).Trim()
if (($systemBoot -ne '1' -and $deviceBoot -ne '1') -or $bootAnimation -ne 'stopped') {
  throw "Emulator is not ready: sys=$systemBoot dev=$deviceBoot bootanim=$bootAnimation"
}

$properties = & $adb -s $serial shell getprop
$properties | Set-Content -LiteralPath (Join-Path $output 'emulator-getprop.raw.txt') -Encoding UTF8
(& $adb devices -l) | Set-Content -LiteralPath (Join-Path $output 'adb-devices-ready.raw.txt') -Encoding UTF8
$wmSize = (& $adb -s $serial shell wm size).Trim()
$wmDensity = (& $adb -s $serial shell wm density).Trim()
$avdName = (& $adb -s $serial shell getprop ro.boot.qemu.avd_name).Trim()
$runtime = [ordered]@{
  status = 'PASS'
  capturedAt = (Get-Date).ToString('o')
  avdName = $avdName
  serial = $serial
  emulatorPid = $EmulatorPid
  bootSignals = [ordered]@{
    sysBootCompleted = $systemBoot
    devBootComplete = $deviceBoot
    bootAnimation = $bootAnimation
  }
  apiLevel = (& $adb -s $serial shell getprop ro.build.version.sdk).Trim()
  androidRelease = (& $adb -s $serial shell getprop ro.build.version.release).Trim()
  abi = (& $adb -s $serial shell getprop ro.product.cpu.abi).Trim()
  model = (& $adb -s $serial shell getprop ro.product.model).Trim()
  manufacturer = (& $adb -s $serial shell getprop ro.product.manufacturer).Trim()
  avdProperty = $avdName
  wmSize = $wmSize
  wmDensity = $wmDensity
  coldBootFlags = @('-no-snapshot-load', '-no-snapshot-save', '-read-only')
}
$runtime | ConvertTo-Json -Depth 5 | Set-Content -LiteralPath $statePath -Encoding UTF8
$runtime | ConvertTo-Json -Depth 5

if ($runtime.avdName -ne $ExpectedAvd -or $runtime.apiLevel -ne '35' -or $runtime.abi -ne 'x86_64') {
  throw "AVD contract mismatch: expected $ExpectedAvd API 35/x86_64, got $($runtime.avdName) API $($runtime.apiLevel)/$($runtime.abi)"
}
