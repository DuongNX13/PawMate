param([Parameter(Mandatory)][string]$RunId)
$ErrorActionPreference='Stop'
$root=(Resolve-Path "$PSScriptRoot/../../..").Path
$run="$root/output-evidence/ui-v033-v034-runtime/day-103/android-emulator/$RunId"
if(Test-Path "$run/final-device-cleanup.json"){throw 'Preserve closure'}
$owner=Get-Content "$run/device-owner.json" -Raw|ConvertFrom-Json -DateKind String
if($owner.serial-ne 'emulator-5556'){throw 'Unexpected serial'}
$p=Get-CimInstance Win32_Process -Filter "ProcessId=$($owner.pid)"
$startMatches=$p -and [Math]::Abs((([DateTimeOffset]$p.CreationDate)-[DateTimeOffset]::Parse([string]$owner.process_start_time)).TotalMilliseconds)-le 1
$expectedClone=(Join-Path $run 'avd-home')
if(-not $p-or $p.CommandLine-ne $owner.command_line-or $owner.clone_path-ne $expectedClone-or -not $startMatches){throw 'Cannot verify process ownership/start time/clone'}
$adb='C:/Users/duongnx/AppData/Local/Android/Sdk/platform-tools/adb.exe'
function Adb([string[]]$a){$v=& $adb -s emulator-5556 @a;if($LASTEXITCODE-ne 0){throw "Cleanup failed: $a"};($v-join "`n").Trim()}
$active=Adb @('shell','ps','-A','-o','ARGS')
if($active-match 'Day103AccessibilityDump|screenrecord'){throw 'Capture writer active; finish it before cleanup'}
Adb @('logcat','-d','-b','all','-v','threadtime')|Set-Content "$run/final-device-logcat.txt" -Encoding utf8
$settings=Get-Content "$run/device-settings-before.json" -Raw|ConvertFrom-Json
function RestoreSetting($scope,$key,$value){if($value-eq 'null'){Adb @('shell','settings','delete',$scope,$key)|Out-Null}else{Adb @('shell','settings','put',$scope,$key,$value)|Out-Null}}
foreach($key in @('enabled_accessibility_services','accessibility_enabled','touch_exploration_enabled')){RestoreSetting secure $key $settings.$key}
RestoreSetting system font_scale $settings.font_scale
Adb @('shell','cmd','location','set-location-enabled',$settings.location_enabled)|Out-Null
$network=Get-Content "$run/network-before.json" -Raw|ConvertFrom-Json
Adb @('shell','svc','wifi',$(if($network.wifi_on-eq '1'){'enable'}else{'disable'}))|Out-Null
Adb @('shell','svc','data',$(if($network.mobile_data-eq '1'){'enable'}else{'disable'}))|Out-Null
# Restore permission grant and Android user-set/user-fixed flags from snapshot.
$before=Get-Content "$run/package-before.txt" -Raw
function PermissionSnapshot([string]$packageDump,[string]$permission){
 $m=[regex]::Match($packageDump,[regex]::Escape($permission)+': granted=(true|false), flags=\[([^\]]*)\]')
 if($m.Success){return @{granted=$m.Groups[1].Value;flags=$m.Groups[2].Value}}
 # A newly installed app lists requested permissions but may have no runtime
 # permission entry until the first decision. That is denied with no flags.
 if($packageDump -match '(?m)^\s+'+[regex]::Escape($permission)+'\s*$'){
  return @{granted='false';flags=''}
 }
 throw "Cannot restore permission without requested-permission snapshot: $permission"
}
foreach($perm in @('android.permission.ACCESS_FINE_LOCATION','android.permission.ACCESS_COARSE_LOCATION')){
 $snapshot=PermissionSnapshot $before $perm
 Adb @('shell','pm',$(if($snapshot.granted-eq 'true'){'grant'}else{'revoke'}),'com.pawmate.pawmate_mobile',$perm)|Out-Null
 foreach($flag in @('user-set','user-fixed')){Adb @('shell','pm','clear-permission-flags','com.pawmate.pawmate_mobile',$perm,$flag)|Out-Null}
 foreach($flag in @('USER_SET','USER_FIXED')){if($snapshot.flags.Contains($flag)){Adb @('shell','pm','set-permission-flags','com.pawmate.pawmate_mobile',$perm,$flag.ToLower().Replace('_','-'))|Out-Null}}
}
$installed=Get-Content "$run/collector-installed.json" -Raw|ConvertFrom-Json
if($installed.remote_path-ne "/data/local/tmp/d103-$RunId-collector.jar"){throw 'Unexpected collector path'}
Adb @('shell','rm','-f',$installed.remote_path)|Out-Null
$observed=@{}
foreach($key in @('enabled_accessibility_services','accessibility_enabled','touch_exploration_enabled')){$observed[$key]=Adb @('shell','settings','get','secure',$key)}
$observed.font_scale=Adb @('shell','settings','get','system','font_scale');$observed.location_enabled=Adb @('shell','cmd','location','is-location-enabled')
$same=@($observed.Keys|Where-Object {$observed[$_]-ne $settings.$_}).Count-eq 0
Adb @('shell','dumpsys','package','com.pawmate.pawmate_mobile')|Set-Content "$run/package-after.txt" -Encoding utf8
$networkAfter=@{wifi_on=Adb @('shell','settings','get','global','wifi_on');mobile_data=Adb @('shell','settings','get','global','mobile_data')}
$networkSame=($networkAfter.wifi_on-eq [string]$network.wifi_on-and $networkAfter.mobile_data-eq [string]$network.mobile_data)
$afterPackage=Get-Content "$run/package-after.txt" -Raw
$permissionSame=$true
foreach($perm in @('android.permission.ACCESS_FINE_LOCATION','android.permission.ACCESS_COARSE_LOCATION')){
 $beforePermission=PermissionSnapshot $before $perm
 $afterPermission=PermissionSnapshot $afterPackage $perm
 if($beforePermission.granted-ne$afterPermission.granted){$permissionSame=$false;continue}
 foreach($flag in @('USER_SET','USER_FIXED')){if($beforePermission.flags.Contains($flag)-ne$afterPermission.flags.Contains($flag)){$permissionSame=$false}}
}
& $adb -s emulator-5556 shell ls $installed.remote_path 1> "$run/collector-exists.stdout.log" 2> "$run/collector-exists.stderr.log"
$collectorRemoved=$LASTEXITCODE-ne 0
Adb @('emu','kill')|Out-Null
$clock=[Diagnostics.Stopwatch]::StartNew()
do{$devices=(& $adb devices -l)-join '';if($devices-notmatch 'emulator-5556'){break};Start-Sleep -Milliseconds 250}while($clock.Elapsed.TotalSeconds-lt 15)
$baselinePath=if(Test-Path "$run/baseline.json"){"$run/baseline.json"}else{Join-Path (Split-Path $run -Parent) 'closure-20260916-1245-r3/baseline.json'}
$baseline=Get-Content $baselinePath -Raw|ConvertFrom-Json
$approved=Get-Content "$run/final-builds.json" -Raw|ConvertFrom-Json
$checks=@($baseline|Where-Object {$_.path-match '^(mobile/lib/|mobile/pubspec.lock$|docs/management/gates/D103-EXIT-)'}|ForEach-Object{
 $expected=$_.sha256
 if($_.path-eq 'mobile/lib/core/widgets/pawmate_text_field.dart'){$expected=($approved.source_files|Where-Object path -eq 'mobile/lib/core/widgets/pawmate_text_field.dart').sha256}
 @{path=$_.path;matches=(Get-FileHash "$root/$($_.path)").Hash-eq $expected}
})
$avdPath=if(Test-Path "$run/original-avd-before.json"){"$run/original-avd-before.json"}else{"$run/source-avd-before.json"}
$avd=Get-Content $avdPath -Raw|ConvertFrom-Json
$avdSame=@($avd|Where-Object{(Get-FileHash -LiteralPath $_.path).Hash-ne $_.sha256}).Count-eq 0
$result=@{device_online_at_validation=$true;settings_restored=$same;settings_after=$observed;settings_null_policy='delete';network_restored=$networkSame;network_after=$networkAfter;permissions_restored=$permissionSame;collector_removed=$collectorRemoved;protected=$checks;protected_unchanged=(-not @($checks|Where-Object {-not $_.matches}).Count);original_avd_unchanged=$avdSame;serial_stopped=$devices-notmatch 'emulator-5556';p_alias_absent=-not(Test-Path P:/);owner=@{pid=$owner.pid;start_time=$owner.process_start_time;command_line=$owner.command_line;serial=$owner.serial;clone_path=$owner.clone_path};scope='Owned disposable clone; original AVD untouched. Test app data intentionally cleared by cases, not claimed restored.';finished_at=(Get-Date).ToString('o')}
$result.status=if($same-and $networkSame-and $permissionSame-and $collectorRemoved-and $avdSame-and $result.serial_stopped-and $result.p_alias_absent-and $result.protected_unchanged){'PASS'}else{'FAIL'}
$result|ConvertTo-Json -Depth 6|Set-Content "$run/final-device-cleanup.json" -Encoding utf8
if($result.status-ne 'PASS'){throw 'Cleanup incomplete'}
Write-Output 'DEVICE_CLEANUP_PASS_NOT_ACCEPTANCE'
