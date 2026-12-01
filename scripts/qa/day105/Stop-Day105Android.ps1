param(
  [Parameter(Mandatory)][string]$RunPath
)

$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path
$dayRoot = (Resolve-Path (Join-Path $root 'output-evidence/ui-v033-v034-runtime/day-105/android')).Path
$resolvedRun = (Resolve-Path -LiteralPath $RunPath).Path
if (-not $resolvedRun.StartsWith($dayRoot + [IO.Path]::DirectorySeparatorChar, [StringComparison]::OrdinalIgnoreCase)) {
  throw 'RunPath must be inside the Day105 Android evidence directory.'
}

$sdk = 'C:/Users/duongnx/AppData/Local/Android/Sdk'
$adb = Join-Path $sdk 'platform-tools/adb.exe'
$owner = Get-Content -LiteralPath (Join-Path $resolvedRun 'device-owner.json') -Raw -Encoding utf8 | ConvertFrom-Json
$owned = Get-CimInstance Win32_Process -Filter "ProcessId=$($owner.pid)"
$expectedStart = [DateTimeOffset]::Parse([string]$owner.process_start_time)
$actualStart = if ($null -ne $owned) { [DateTimeOffset]$owned.CreationDate } else { [DateTimeOffset]::MinValue }
$ownershipMatches = $null -ne $owned -and
  $owned.CommandLine -eq $owner.command_line -and
  # ConvertFrom-Json normalizes ISO timestamps to whole seconds on this
  # PowerShell runtime. PID + exact command line + clone path remain the
  # primary identity; allow only sub-second serialization loss here.
  [Math]::Abs(($actualStart - $expectedStart).TotalMilliseconds) -lt 1000 -and
  $owner.serial -eq 'emulator-5556' -and
  $owner.clone_path -eq (Join-Path $resolvedRun 'avd-home')
if (-not $ownershipMatches) { throw 'Owned emulator identity no longer matches; refusing to stop another process.' }

$settingsAfter = [ordered]@{
  font_scale = ((& $adb -s $owner.serial shell settings get system font_scale) -join '').Trim()
  accessibility_enabled = ((& $adb -s $owner.serial shell settings get secure accessibility_enabled) -join '').Trim()
  enabled_accessibility_services = ((& $adb -s $owner.serial shell settings get secure enabled_accessibility_services) -join '').Trim()
  location_enabled = ((& $adb -s $owner.serial shell cmd location is-location-enabled) -join '').Trim()
  wifi = ((& $adb -s $owner.serial shell settings get global wifi_on) -join '').Trim()
}
$settingsAfter | ConvertTo-Json -Depth 3 | Set-Content -LiteralPath (Join-Path $resolvedRun 'device-settings-after.json') -Encoding utf8
$settingsBefore = Get-Content -LiteralPath (Join-Path $resolvedRun 'device-settings-before.json') -Raw -Encoding utf8 | ConvertFrom-Json
$settingsMatch = ($settingsBefore | ConvertTo-Json -Compress) -eq ($settingsAfter | ConvertTo-Json -Compress)

& $adb -s $owner.serial emu kill 1> (Join-Path $resolvedRun 'emulator-stop.stdout.log') 2> (Join-Path $resolvedRun 'emulator-stop.stderr.log')
$stopExit = $LASTEXITCODE
$deadline = [DateTimeOffset]::UtcNow.AddSeconds(30)
do {
  Start-Sleep -Milliseconds 500
  $devices = (& $adb devices) -join "`n"
} while ($devices -match [regex]::Escape($owner.serial) -and [DateTimeOffset]::UtcNow -lt $deadline)
$serialStopped = $devices -notmatch [regex]::Escape($owner.serial)

$sourceBefore = Get-Content -LiteralPath (Join-Path $resolvedRun 'source-avd-before.json') -Raw -Encoding utf8 | ConvertFrom-Json
$sourceAfter = @($sourceBefore | ForEach-Object {
  $item = Get-Item -LiteralPath $_.path
  [ordered]@{
    path = $item.FullName
    bytes = $item.Length
    last_write_utc = $item.LastWriteTimeUtc.ToString('o')
    sha256 = (Get-FileHash -LiteralPath $item.FullName -Algorithm SHA256).Hash.ToLowerInvariant()
  }
})
$sourceAfter | ConvertTo-Json -Depth 4 | Set-Content -LiteralPath (Join-Path $resolvedRun 'source-avd-after.json') -Encoding utf8
$sourceUnchanged = @($sourceBefore | ForEach-Object {
  $before = $_
  $after = $sourceAfter | Where-Object path -eq $before.path
  $null -ne $after -and $before.sha256 -eq $after.sha256 -and [int64]$before.bytes -eq [int64]$after.bytes
} | Where-Object { -not $_ }).Count -eq 0

$clonePath = [IO.Path]::GetFullPath([string]$owner.clone_path)
$expectedClone = [IO.Path]::GetFullPath((Join-Path $resolvedRun 'avd-home'))
if ($clonePath -ne $expectedClone -or -not $clonePath.StartsWith($resolvedRun + [IO.Path]::DirectorySeparatorChar, [StringComparison]::OrdinalIgnoreCase)) {
  throw 'Clone cleanup target escaped the owned run directory.'
}
if ($serialStopped -and (Test-Path -LiteralPath $clonePath)) {
  Remove-Item -LiteralPath $clonePath -Recurse -Force
}
$cloneRemoved = -not (Test-Path -LiteralPath $clonePath)
$pAliasAbsent = -not (Test-Path 'P:/')

$result = [ordered]@{
  status = if ($stopExit -eq 0 -and $serialStopped -and $settingsMatch -and $sourceUnchanged -and $cloneRemoved -and $pAliasAbsent) { 'PASS' } else { 'FAIL' }
  stop_exit_code = $stopExit
  serial_stopped = $serialStopped
  settings_unchanged = $settingsMatch
  source_avd_unchanged = $sourceUnchanged
  disposable_clone_removed = $cloneRemoved
  p_alias_absent = $pAliasAbsent
  owner = $owner
  completed_at = (Get-Date).ToUniversalTime().ToString('o')
}
$result | ConvertTo-Json -Depth 6 | Set-Content -LiteralPath (Join-Path $resolvedRun 'cleanup-validation.json') -Encoding utf8
if ($result.status -ne 'PASS') { throw 'Day105 Android cleanup validation failed.' }
Write-Output 'DAY105_ANDROID_CLEANUP_PASS'
