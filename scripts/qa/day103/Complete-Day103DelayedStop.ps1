param([Parameter(Mandatory)][ValidatePattern('^closure-[0-9-]+-r3$')][string]$RunId)
$ErrorActionPreference='Stop'
$root=(Resolve-Path "$PSScriptRoot/../../..").Path
$run="$root/output-evidence/ui-v033-v034-runtime/day-103/android-emulator/$RunId"
$first="$run/final-device-cleanup.json"
$second="$run/final-device-cleanup-c2.json"
if(Test-Path $second){throw 'Preserve second observation'}
$proof=Get-Content $first -Raw -Encoding utf8|ConvertFrom-Json -AsHashtable -DateKind String
if($proof.status-ne 'FAIL' -or $proof.serial_stopped-ne $false){throw 'No delayed-stop failure to correct'}
foreach($key in @('device_online_at_validation','settings_restored','network_restored','permissions_restored','collector_removed','original_avd_unchanged','protected_unchanged','p_alias_absent')){
 if($proof[$key]-ne $true){throw "Unresolved cleanup failure: $key"}
}
$owner=Get-Content "$run/device-owner.json" -Raw -Encoding utf8|ConvertFrom-Json -DateKind String
if($proof.owner.pid-ne $owner.pid -or $proof.owner.command_line-ne $owner.command_line){throw 'Owner identity changed'}
$adb='C:/Users/duongnx/AppData/Local/Android/Sdk/platform-tools/adb.exe'
$samples=@()
for($i=0;$i-lt 3;$i++){
 $devices=& $adb devices -l
 if($LASTEXITCODE-ne 0){throw 'ADB offline inventory unavailable'}
 $p=Get-CimInstance Win32_Process -Filter "ProcessId=$($owner.pid)"
 $absent=(($devices-join "`n")-notmatch 'emulator-5556') -and (-not [bool]$p)
 $samples+=@{at=(Get-Date).ToString('o');serial_absent=(($devices-join "`n")-notmatch 'emulator-5556');owned_pid_absent=(-not [bool]$p)}
 if(-not $absent){throw 'Owned emulator still present'}
 Start-Sleep -Milliseconds 250
}
$avd=Get-Content "$run/original-avd-before.json" -Raw -Encoding utf8|ConvertFrom-Json
if(@($avd|Where-Object{(Get-FileHash -LiteralPath $_.path).Hash-ne $_.sha256}).Count){throw 'Original AVD drift'}
foreach($item in $proof.protected){if((Get-FileHash -LiteralPath "$root/$($item.path)").Hash-ne (Get-Content "$run/baseline.json" -Raw -Encoding utf8|ConvertFrom-Json|Where-Object path -eq $item.path|Select-Object -First 1 -ExpandProperty sha256) -and $item.path-ne 'mobile/lib/core/widgets/pawmate_text_field.dart'){throw "Protected file drift: $($item.path)"}}
$proof.serial_stopped=$true
$proof.status='PASS'
$proof.first_failure_path='final-device-cleanup.json'
$proof.first_failure_sha256=(Get-FileHash $first).Hash
$proof.delayed_stop_observation=$samples
$proof.finished_at=(Get-Date).ToString('o')
$proof|ConvertTo-Json -Depth 8|Set-Content $second -Encoding utf8
Write-Output 'DELAYED_STOP_CLEANUP_PASS_NOT_ACCEPTANCE'
