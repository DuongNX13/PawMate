param([Parameter(Mandatory)][ValidatePattern('^closure-[0-9-]+-r3$')][string]$RunId)
$ErrorActionPreference='Stop'
$root=(Resolve-Path "$PSScriptRoot/../../..").Path;$run="$root/output-evidence/ui-v033-v034-runtime/day-103/android-emulator/$RunId"
if(Test-Path "$run/tranche-cleanup.json"){throw 'Preserve closure'}
$adb='C:/Users/duongnx/AppData/Local/Android/Sdk/platform-tools/adb.exe'
$owner=Get-Content "$run/resume-owner.json" -Raw|ConvertFrom-Json
$process=Get-CimInstance Win32_Process -Filter "ProcessId=$($owner.pid)"
if(-not $process-or $process.CommandLine-notmatch 'emulator.*-avd PawMate_API_35.*-port 5556'){throw 'Cannot establish owned emulator'}
$settings=Get-Content "$run/device-settings-before.json" -Raw|ConvertFrom-Json
function Adb([string[]]$Arguments){$value=& $adb -s emulator-5556 @Arguments;if($LASTEXITCODE-ne 0){throw "ADB cleanup failed $Arguments"};return ($value-join "`n").Trim()}
Adb @('logcat','-d','-b','all','-v','threadtime')|Set-Content "$run/final-device-logcat.txt" -Encoding utf8
foreach($key in @('enabled_accessibility_services','accessibility_enabled','touch_exploration_enabled')){Adb @('shell','settings','put','secure',$key,$settings.$key)|Out-Null}
Adb @('shell','settings','put','system','font_scale',$settings.font_scale)|Out-Null
Adb @('shell','cmd','location','set-location-enabled',$settings.location_enabled)|Out-Null
Adb @('shell','am','force-stop','com.pawmate.qa.inputfixture')|Out-Null
Adb @('uninstall','com.pawmate.qa.inputfixture')|Out-Null
$installed=Get-Content "$run/collector-installed.json" -Raw|ConvertFrom-Json
if($installed.isolated){
 if($installed.remote_path-ne "/data/local/tmp/d103-$RunId-collector.jar"){throw 'Unexpected isolated path'}
 Adb @('shell','rm',$installed.remote_path)|Out-Null
}else{Adb @('push',"$run/collector-device-before.jar",'/data/local/tmp/d103-collector.jar')|Out-Null}
$observed=[ordered]@{}
foreach($key in @('enabled_accessibility_services','accessibility_enabled','touch_exploration_enabled')){$observed[$key]=Adb @('shell','settings','get','secure',$key)}
$observed['font_scale']=Adb @('shell','settings','get','system','font_scale');$observed['location_enabled']=Adb @('shell','cmd','location','is-location-enabled')
$settingsMatch=@($observed.Keys|Where-Object {$observed[$_]-ne $settings.$_}).Count-eq 0
if($installed.isolated){Adb @('shell',"test ! -e $($installed.remote_path)")|Out-Null;$collectorMatch=$true}
else{$remoteHash=(Adb @('shell','sha256sum','/data/local/tmp/d103-collector.jar')).Split(' ')[0];$collectorMatch=$remoteHash-eq (Get-FileHash "$run/collector-device-before.jar").Hash}
Adb @('emu','kill')|Out-Null
$timer=[Diagnostics.Stopwatch]::StartNew()
do{$devices=& $adb devices -l;if(($devices-join '')-notmatch 'emulator-5556'){break};Start-Sleep -Milliseconds 250}while($timer.Elapsed.TotalSeconds-lt 15)
$baseline=Get-Content "$run/baseline.json" -Raw|ConvertFrom-Json
$protected=@($baseline|Where-Object {$_.path -match '^(mobile/lib/|mobile/pubspec.lock$|docs/management/gates/D103-EXIT-)'}|ForEach-Object{@{path=$_.path;matches=(Get-FileHash (Join-Path $root $_.path)).Hash-eq $_.sha256}})
$avd=Get-Content "$run/original-avd-before.json" -Raw|ConvertFrom-Json
$avdMatch=@($avd|Where-Object {(Get-FileHash -LiteralPath $_.path).Hash-ne $_.sha256}).Count-eq 0
$noSerial=($devices-join '')-notmatch 'emulator-5556'
$result=[ordered]@{scope='current input tranche only; not final Day103 provenance acceptance';settings_restored=$settingsMatch;settings_after=$observed;collector_restored=$collectorMatch;native_fixture_uninstalled=$true;serial_stopped=$noSerial;original_avd_unchanged=$avdMatch;protected=$protected;p_alias_absent=(-not(Test-Path 'P:/'));finished_at=(Get-Date).ToString('o')}
$result.status=if($settingsMatch-and $collectorMatch-and $noSerial-and $avdMatch-and -not @($protected|Where-Object {-not $_.matches}).Count){'PASS'}else{'FAIL'}
$result|ConvertTo-Json -Depth 6|Set-Content "$run/tranche-cleanup.json" -Encoding utf8
if($result.status-ne 'PASS'){throw 'Cleanup incomplete'}
Write-Output 'CURRENT_TRANCHE_CLEANUP_PASS_NOT_DAY103_ACCEPTANCE'
