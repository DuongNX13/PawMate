param([Parameter(Mandatory)][string]$RunId)
$ErrorActionPreference='Stop'
$root=(Resolve-Path "$PSScriptRoot/../../..").Path
$run="$root/output-evidence/ui-v033-v034-runtime/day-103/android-emulator/$RunId"
$target="$run/offline-continuation-20260911.json"
if(Test-Path $target){throw 'Preserve audit evidence'}
$build=Get-Content "$run/final-builds.json" -Raw|ConvertFrom-Json
$baseline=Get-Content "$run/baseline.json" -Raw|ConvertFrom-Json
$protected=@($baseline|Where-Object {$_.path-match '^(mobile/lib/|mobile/pubspec.lock$|docs/management/gates/D103-EXIT-)'}|ForEach-Object {
 $path=$_.path;$expected=$_.sha256
 if($path-eq 'mobile/lib/core/widgets/pawmate_text_field.dart'){$expected=($build.source_files|Where-Object path -eq $path).sha256}
 @{path=$path;sha256=(Get-FileHash "$root/$path").Hash;expected=$expected;matches=(Get-FileHash "$root/$path").Hash-eq $expected}
})
$avd=Get-Content "$run/original-avd-before.json" -Raw|ConvertFrom-Json
$avdSame=@($avd|Where-Object {(Get-FileHash -LiteralPath $_.path).Hash-ne $_.sha256}).Count-eq 0
$adb='C:/Users/duongnx/AppData/Local/Android/Sdk/platform-tools/adb.exe'
$devices=(& $adb devices -l)-join "`n";if($LASTEXITCODE-ne 0){throw 'ADB inventory failed'}
$processes=@(Get-CimInstance Win32_Process|Where-Object {
 $_.Name-match '^(emulator|qemu-system.*)\.exe$'-or
 ($_.ProcessId-ne $PID-and $_.CommandLine-match '(?i)(-File\s+[^\r\n]*(Invoke-Day103GestureCanary|Invoke-Day103Collector|Record-Day103Experiment)\.ps1|node(?:\.exe)?\s+[^\r\n]*record-android-stream\.mjs)')
}|Select-Object ProcessId,ParentProcessId,Name)
$budget=Get-Content "$run/input-budget.json" -Raw|ConvertFrom-Json
$result=@{observed_at=(Get-Date).ToString('o');run_id=$RunId;device_budget_expired=[DateTimeOffset]::UtcNow-gt [DateTimeOffset]::Parse($budget.deadline);deadline=$budget.deadline;adb_devices=$devices;active_lane_processes=$processes;original_avd_unchanged=$avdSame;protected=$protected;p_alias_absent=-not(Test-Path P:/);settings_restore='UNVERIFIED_DEVICE_OFFLINE';collector_removal='UNVERIFIED_DEVICE_OFFLINE';acceptance='BLOCKED';cleanup='INCONCLUSIVE';note='No restart or new input. Original AVD hashes do not prove disposable-clone settings were restored.'}
$result|ConvertTo-Json -Depth 7|Set-Content $target -Encoding utf8
Get-Content $target
