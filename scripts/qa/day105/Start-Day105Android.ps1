param(
  [Parameter(Mandatory)][string]$RunPath
)

$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path
$dayRoot = (Resolve-Path (Join-Path $root 'output-evidence/ui-v033-v034-runtime/day-105/android')).Path
$resolvedRun = (Resolve-Path -LiteralPath $RunPath).Path
if (-not $resolvedRun.StartsWith($dayRoot + [IO.Path]::DirectorySeparatorChar, [StringComparison]::OrdinalIgnoreCase)) {
  throw 'RunPath must be an existing Day105 Android evidence directory.'
}

$sdk = 'C:/Users/duongnx/AppData/Local/Android/Sdk'
$adb = Join-Path $sdk 'platform-tools/adb.exe'
$emulator = Join-Path $sdk 'emulator/emulator.exe'
$serial = 'emulator-5556'
$sourceAvdDir = 'C:/Users/duongnx/.android/avd/PawMate_API_35.avd'
$sourceAvdIni = 'C:/Users/duongnx/.android/avd/PawMate_API_35.ini'
$cloneName = 'PawMate_D105_API_35'
$cloneHome = Join-Path $resolvedRun 'avd-home'
$cloneDir = Join-Path $cloneHome "$cloneName.avd"

if (Test-Path (Join-Path $resolvedRun 'device-owner.json')) {
  throw 'Device already attempted for this run; preserve first-attempt evidence.'
}
$devices = & $adb devices -l
if ($LASTEXITCODE -ne 0 -or ($devices -join "`n") -match [regex]::Escape($serial)) {
  throw 'ADB unavailable or emulator-5556 is already occupied.'
}

$sourceFiles = @(
  Join-Path $sourceAvdDir 'config.ini'
  $sourceAvdIni
)
$sourceFingerprint = @($sourceFiles | ForEach-Object {
  $item = Get-Item -LiteralPath $_
  [ordered]@{
    path = $item.FullName
    bytes = $item.Length
    last_write_utc = $item.LastWriteTimeUtc.ToString('o')
    sha256 = (Get-FileHash -LiteralPath $item.FullName -Algorithm SHA256).Hash.ToLowerInvariant()
  }
})
$sourceFingerprint | ConvertTo-Json -Depth 4 | Set-Content -LiteralPath (Join-Path $resolvedRun 'source-avd-before.json') -Encoding utf8

New-Item -ItemType Directory -Path $cloneDir -Force | Out-Null
$config = [IO.File]::ReadAllText((Join-Path $sourceAvdDir 'config.ini'))
$config = [regex]::Replace($config, '(?mi)^\s*(avd\.id|AvdId)\s*=.*$', "avd.id=$cloneName")
$config = [regex]::Replace($config, '(?mi)^\s*(avd\.name|avd\.ini\.displayname)\s*=.*$', "avd.name=$cloneName")
[IO.File]::WriteAllText((Join-Path $cloneDir 'config.ini'), $config, [Text.UTF8Encoding]::new($false))
$cloneIni = "avd.ini.encoding=UTF-8`npath=$($cloneDir.Replace('\','/'))`ntarget=android-35`n"
[IO.File]::WriteAllText((Join-Path $cloneHome "$cloneName.ini"), $cloneIni, [Text.UTF8Encoding]::new($false))

$previousAvdHome = $env:ANDROID_AVD_HOME
try {
  $env:ANDROID_AVD_HOME = $cloneHome
  $arguments = @(
    '-avd', $cloneName,
    '-port', '5556',
    '-no-snapshot-load',
    '-no-snapshot-save',
    '-no-boot-anim',
    '-gpu', 'swiftshader_indirect',
    '-wipe-data',
    '-no-window'
  )
  $process = Start-Process -FilePath $emulator -ArgumentList $arguments -WindowStyle Hidden -PassThru `
    -RedirectStandardOutput (Join-Path $resolvedRun 'emulator.stdout.log') `
    -RedirectStandardError (Join-Path $resolvedRun 'emulator.stderr.log')
  Start-Sleep -Milliseconds 300
  $owned = Get-CimInstance Win32_Process -Filter "ProcessId=$($process.Id)"
  if ($null -eq $owned) { throw 'Owned emulator process exited before ownership capture.' }
  [ordered]@{
    pid = $process.Id
    process_start_time = $owned.CreationDate.ToString('o')
    command_line = $owned.CommandLine
    serial = $serial
    clone_path = $cloneHome
    avd_name = $cloneName
    started_at = (Get-Date).ToUniversalTime().ToString('o')
  } | ConvertTo-Json -Depth 4 | Set-Content -LiteralPath (Join-Path $resolvedRun 'device-owner.json') -Encoding utf8
} finally {
  $env:ANDROID_AVD_HOME = $previousAvdHome
}

$deadline = [DateTimeOffset]::UtcNow.AddMinutes(3)
$boot = ''
while ([DateTimeOffset]::UtcNow -lt $deadline) {
  if ($process.HasExited) { throw "Owned emulator exited with code $($process.ExitCode)." }
  $boot = ((& $adb -s $serial shell getprop sys.boot_completed 2>$null) -join '').Trim()
  if ($LASTEXITCODE -eq 0 -and $boot -eq '1') { break }
  Start-Sleep -Seconds 2
}
if ($boot -ne '1') { throw 'API35 clone did not finish booting within three minutes.' }

& $adb -s $serial wait-for-device | Out-Null
& $adb -s $serial shell input keyevent 82 | Out-Null
$device = [ordered]@{
  serial = $serial
  model = ((& $adb -s $serial shell getprop ro.product.model) -join '').Trim()
  api = ((& $adb -s $serial shell getprop ro.build.version.sdk) -join '').Trim()
  release = ((& $adb -s $serial shell getprop ro.build.version.release) -join '').Trim()
  build_fingerprint = ((& $adb -s $serial shell getprop ro.build.fingerprint) -join '').Trim()
  boot_completed = $boot
  captured_at = (Get-Date).ToUniversalTime().ToString('o')
}
$device | ConvertTo-Json -Depth 3 | Set-Content -LiteralPath (Join-Path $resolvedRun 'device-baseline.json') -Encoding utf8
if ($device.api -ne '35') { throw "Unexpected Android API: $($device.api)" }

$settings = [ordered]@{
  font_scale = ((& $adb -s $serial shell settings get system font_scale) -join '').Trim()
  accessibility_enabled = ((& $adb -s $serial shell settings get secure accessibility_enabled) -join '').Trim()
  enabled_accessibility_services = ((& $adb -s $serial shell settings get secure enabled_accessibility_services) -join '').Trim()
  location_enabled = ((& $adb -s $serial shell cmd location is-location-enabled) -join '').Trim()
  wifi = ((& $adb -s $serial shell settings get global wifi_on) -join '').Trim()
}
$settings | ConvertTo-Json -Depth 3 | Set-Content -LiteralPath (Join-Path $resolvedRun 'device-settings-before.json') -Encoding utf8
Write-Output "DAY105_API35_READY serial=$serial pid=$($process.Id)"
