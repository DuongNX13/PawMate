param([Parameter(Mandatory)][string]$RunId)
$ErrorActionPreference='Stop'
$root=(Resolve-Path "$PSScriptRoot/../../..").Path;$out="$root/output-evidence/ui-v033-v034-runtime/day-103/android-emulator/$RunId"
if(Test-Path "$out/collector-installed.json"){throw 'Boot already finalized'}
$adb='C:/Users/duongnx/AppData/Local/Android/Sdk/platform-tools/adb.exe'
function Adb([string[]]$a){$v=& $adb -s emulator-5556 @a;if($LASTEXITCODE-ne 0){throw "ADB failed $a"};($v-join "`n").Trim()}
if((Adb @('shell','getprop','sys.boot_completed'))-ne '1'){throw 'Android not booted'}
$stable=[Diagnostics.Stopwatch]::StartNew();$samples=0
do{
 $configured=Adb @('shell','settings','get','secure','enabled_accessibility_services');$touch=Adb @('shell','settings','get','secure','touch_exploration_enabled');$bound=Adb @('shell','dumpsys','accessibility')
 if($configured-notmatch 'com.google.android.marvin.talkback'-or($touch-eq '1'-and $bound-match 'Bound services:\{Service\[label=TalkBack[,\]]')){$samples++}else{$samples=0}
 if($samples-ge 3){break};Start-Sleep -Milliseconds 300
}while($stable.Elapsed.TotalSeconds-lt 30)
if($samples-lt 3){throw 'Accessibility baseline unstable'}
$state=@{}
foreach($key in @('accessibility_enabled','enabled_accessibility_services','touch_exploration_enabled')){$state[$key]=Adb @('shell','settings','get','secure',$key)}
$state.font_scale=Adb @('shell','settings','get','system','font_scale');$state.location_enabled=Adb @('shell','cmd','location','is-location-enabled')
$state|ConvertTo-Json|Set-Content "$out/device-settings-before.json" -Encoding utf8
Adb @('shell','dumpsys','package','com.pawmate.pawmate_mobile')|Set-Content "$out/package-before.txt" -Encoding utf8
$bound|Set-Content "$out/accessibility-before.txt" -Encoding utf8
$network=@{};foreach($key in @('wifi_on','mobile_data')){$network[$key]=Adb @('shell','settings','get','global',$key)}
$network|ConvertTo-Json|Set-Content "$out/network-before.json" -Encoding utf8
Adb @('shell','dumpsys','package','com.google.android.marvin.talkback')|Set-Content "$out/talkback-version.txt" -Encoding utf8
$remote="/data/local/tmp/d103-$RunId-collector.jar"
Adb @('shell',"test ! -e $remote")|Out-Null
Adb @('push',"$out/collector-build/collector.jar",$remote)|Out-Null
$sha=(Adb @('shell','sha256sum',$remote)).Split(' ')[0]
if($sha-ne (Get-FileHash "$out/collector-build/collector.jar").Hash){throw 'Collector device hash mismatch'}
@{remote_path=$remote;sha256=$sha;isolated=$true;verified_at=(Get-Date).ToString('o')}|ConvertTo-Json|Set-Content "$out/collector-installed.json" -Encoding utf8
Write-Output 'BOOT_FINALIZED_NO_TEST_VERDICT'
