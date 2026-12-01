param([Parameter(Mandatory)][ValidatePattern('^closure-[0-9-]+-r3$')][string]$RunId)
$ErrorActionPreference='Stop'
$root=(Resolve-Path "$PSScriptRoot/../../..").Path
$run="$root/output-evidence/ui-v033-v034-runtime/day-103/android-emulator/$RunId"
if(Test-Path "$run/stopped-comparison-audit.json"){throw 'Preserve previous audit'}
$adb='C:/Users/duongnx/AppData/Local/Android/Sdk/platform-tools/adb.exe'
$devices=(& $adb devices -l)-join "`n"
if($LASTEXITCODE-ne 0){throw 'Cannot audit devices'}
$processes=@(Get-CimInstance Win32_Process|Where-Object {$_.Name-match '^(emulator|qemu.*|scrcpy)\.exe$'}|Select-Object ProcessId,Name)
$baseline=Get-Content "$run/baseline.json" -Raw|ConvertFrom-Json
$protected=@($baseline|Where-Object {$_.path-match '^(mobile/lib/|mobile/pubspec.lock$|docs/management/gates/D103-EXIT-)'}|ForEach-Object {@{path=$_.path;matches=(Get-FileHash (Join-Path $root $_.path)).Hash-eq $_.sha256}})
$original=Get-Content "$run/original-avd-before.json" -Raw|ConvertFrom-Json
$avdMatches=@($original|Where-Object {(Get-FileHash -LiteralPath $_.path).Hash-ne $_.sha256}).Count-eq 0
$files=@(Get-ChildItem -LiteralPath $run -File -Recurse|ForEach-Object {@{path=[IO.Path]::GetRelativePath($run,$_.FullName).Replace('\','/');bytes=$_.Length;sha256=(Get-FileHash $_.FullName).Hash}})
$files|ConvertTo-Json -Depth 4|Set-Content "$run/stopped-artifact-hashes.json" -Encoding utf8
$audit=@{
 status='BLOCKED';acceptance='NOT_RUN';audited_at=[DateTimeOffset]::UtcNow.ToString('o');devices=$devices;processes=$processes
 serial_absent=($devices-notmatch 'emulator-5556');p_alias_absent=(-not(Test-Path 'P:/'));protected=$protected;original_avd_unchanged=$avdMatches
 settings_restored='UNVERIFIED_DEVICE_OFFLINE';collector_restored='UNVERIFIED_DEVICE_OFFLINE';native_fixture_uninstalled='UNVERIFIED_DEVICE_OFFLINE'
 collector_backup_bytes=(Get-Item "$run/collector-device-before.jar").Length
 stop_reason='Recorder live-file readiness failed again after one correction. No full native OFF/ON or Flutter comparison. Input budget expired. No further device actions.'
 }
$audit|ConvertTo-Json -Depth 6|Set-Content "$run/stopped-comparison-audit.json" -Encoding utf8
Write-Output ($audit|ConvertTo-Json -Depth 6)
