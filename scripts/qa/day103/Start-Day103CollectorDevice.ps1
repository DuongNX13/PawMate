param(
 [Parameter(Mandatory)][string]$RunId,
 [string]$RestoreFromRun='',
 [switch]$FreshClone,
 [ValidateRange(0,65535)][int]$GrpcPort=0
)
$ErrorActionPreference='Stop'
if($RunId-notmatch '^closure-[0-9-]+-r3$'){throw 'Invalid run'}
$root=(Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path
$day=Join-Path $root 'output-evidence/ui-v033-v034-runtime/day-103/android-emulator'
$out=Join-Path $day $RunId
if(Test-Path "$out/device-owner.json"){throw 'Device already attempted; preserve first failure'}
$sdk='C:/Users/duongnx/AppData/Local/Android/Sdk';$adb="$sdk/platform-tools/adb.exe"
$devices=& $adb devices -l
if($LASTEXITCODE-ne 0-or($devices-join "`n")-match 'emulator-5556'){throw 'Serial occupied or ADB unavailable'}
$cloneHome=if($FreshClone){Join-Path $out 'avd-home'}else{Join-Path $day 'lifecycle-20260907-r1/avd-working'}
$avdName=if($FreshClone){'PawMate_D103_API_35'}else{'PawMate_API_35'}
if($FreshClone){
 $cloneDir=Join-Path $cloneHome "$avdName.avd"
 if(Test-Path $cloneHome){throw 'Fresh clone path already exists; preserve first attempt'}
 New-Item -ItemType Directory -Path $cloneDir -Force|Out-Null
 $sourceConfig='C:/Users/duongnx/.android/avd/PawMate_API_35.avd/config.ini'
 $config=[IO.File]::ReadAllText($sourceConfig)
 $config=[regex]::Replace($config,'(?m)^AvdId=.*$',"AvdId=$avdName")
 $config=[regex]::Replace($config,'(?m)^avd\.ini\.displayname=.*$',"avd.ini.displayname=$avdName")
 [IO.File]::WriteAllText((Join-Path $cloneDir 'config.ini'),$config,[Text.UTF8Encoding]::new($false))
 $ini="avd.ini.encoding=UTF-8`npath=$($cloneDir.Replace('\','/'))`ntarget=android-35`n"
 [IO.File]::WriteAllText((Join-Path $cloneHome "$avdName.ini"),$ini,[Text.UTF8Encoding]::new($false))
}elseif(-not(Test-Path "$cloneHome/PawMate_API_35.avd/config.ini")){throw 'Owned clone missing'}
$original=Get-Content "$out/original-avd-before.json" -Raw|ConvertFrom-Json
if(@($original|Where-Object {(Get-FileHash -LiteralPath $_.path).Hash-ne $_.sha256}).Count){throw 'Original AVD differs; stop'}
$previous=$env:ANDROID_AVD_HOME
try{
 $env:ANDROID_AVD_HOME=$cloneHome
 # Visible native emulator is explicitly required by the approved hybrid plan.
 # Emulator 36.5.10 no longer resolves the generic `software` renderer on
 # this host (opengl32sw load failure).  Pin the bundled SwiftShader backend
 # so the owned clone reaches ADB without changing the SDK/toolchain.
 $launchArgs=@('-avd',$avdName,'-port','5556','-no-snapshot-load','-no-snapshot-save','-no-boot-anim','-gpu','swiftshader_indirect')
 if($GrpcPort-gt 0){$launchArgs+=@('-grpc',[string]$GrpcPort)}
 if($FreshClone){$launchArgs+='-wipe-data'}
 $windowStyle=if($GrpcPort-gt 0){'Hidden'}else{'Normal'}
 $p=Start-Process -FilePath "$sdk/emulator/emulator.exe" -ArgumentList $launchArgs -WindowStyle $windowStyle -RedirectStandardOutput "$out/emulator.stdout.log" -RedirectStandardError "$out/emulator.stderr.log" -PassThru
 $owned=Get-CimInstance Win32_Process -Filter "ProcessId=$($p.Id)"
 [ordered]@{run_id=$RunId;pid=$p.Id;serial='emulator-5556';started_at=(Get-Date).ToString('o');process_start_time=$owned.CreationDate.ToString('o');command_line=$owned.CommandLine;clone_path=$cloneHome;avd_home=$cloneHome;avd_name=$avdName;fresh_wipe_data=[bool]$FreshClone;mode='native window software renderer';grpc_port=$GrpcPort;user_gestures_pending=$true}|ConvertTo-Json|Set-Content "$out/device-owner.json" -Encoding utf8
}finally{$env:ANDROID_AVD_HOME=$previous}
$deadline=(Get-Date).AddSeconds(150)
while((Get-Date)-lt $deadline){
 if($p.HasExited){throw "Native emulator exited $($p.ExitCode); inspect first failure"}
 $boot=& $adb -s emulator-5556 shell getprop sys.boot_completed 2> "$out/boot.stderr.log"
 if($LASTEXITCODE-eq 0-and($boot-join '').Trim()-eq '1'){break}
 Start-Sleep -Seconds 2
}
if(($boot-join '').Trim()-ne '1'){throw 'Boot deadline exceeded; cleanup owned serial required'}
if($FreshClone){
 & $adb -s emulator-5556 install -r "$out/qa-final.apk" 1> "$out/fresh-install.stdout.log" 2> "$out/fresh-install.stderr.log"
 if($LASTEXITCODE-ne 0){throw 'Fresh clone QA install failed'}
}
if($RestoreFromRun){
 $previousRun=Join-Path $day $RestoreFromRun
 if(-not(Test-Path "$previousRun/device-settings-before.json")-or-not(Test-Path "$previousRun/network-before.json")-or-not(Test-Path "$previousRun/package-before.txt")){throw 'Previous restore contract incomplete'}
 function Device([string[]]$a){$v=& $adb -s emulator-5556 @a;if($LASTEXITCODE-ne 0){throw "Restore failed: $a"};($v-join "`n").Trim()}
 function RestoreSetting($scope,$key,$value){if($value-eq 'null'){Device @('shell','settings','delete',$scope,$key)|Out-Null}else{Device @('shell','settings','put',$scope,$key,$value)|Out-Null}}
 $old=Get-Content "$previousRun/device-settings-before.json" -Raw|ConvertFrom-Json
 foreach($key in @('enabled_accessibility_services','accessibility_enabled','touch_exploration_enabled')){RestoreSetting secure $key $old.$key}
 RestoreSetting system font_scale $old.font_scale
 Device @('shell','cmd','location','set-location-enabled',$old.location_enabled)|Out-Null
 $net=Get-Content "$previousRun/network-before.json" -Raw|ConvertFrom-Json
 Device @('shell','svc','wifi',$(if($net.wifi_on-eq '1'){'enable'}else{'disable'}))|Out-Null
 Device @('shell','svc','data',$(if($net.mobile_data-eq '1'){'enable'}else{'disable'}))|Out-Null
 $package=Get-Content "$previousRun/package-before.txt" -Raw
 foreach($perm in @('android.permission.ACCESS_FINE_LOCATION','android.permission.ACCESS_COARSE_LOCATION')){
  $m=[regex]::Match($package,[regex]::Escape($perm)+': granted=(true|false), flags=\[([^\]]*)\]');if(-not$m.Success){throw "Previous permission missing: $perm"}
  Device @('shell','pm',$(if($m.Groups[1].Value-eq 'true'){'grant'}else{'revoke'}),'com.pawmate.pawmate_mobile',$perm)|Out-Null
  foreach($flag in @('user-set','user-fixed')){Device @('shell','pm','clear-permission-flags','com.pawmate.pawmate_mobile',$perm,$flag)|Out-Null}
  foreach($flag in @('USER_SET','USER_FIXED')){if($m.Groups[2].Value.Contains($flag)){Device @('shell','pm','set-permission-flags','com.pawmate.pawmate_mobile',$perm,$flag.ToLower().Replace('_','-'))|Out-Null}}
 }
 if(Test-Path "$previousRun/collector-installed.json"){$oldCollector=Get-Content "$previousRun/collector-installed.json" -Raw|ConvertFrom-Json;if($oldCollector.remote_path-eq "/data/local/tmp/d103-$RestoreFromRun-collector.jar"){Device @('shell','rm','-f',$oldCollector.remote_path)|Out-Null}else{throw 'Previous collector path mismatch'}}
 [ordered]@{source_run=$RestoreFromRun;restored_at=(Get-Date).ToString('o');settings_null_policy='delete'}|ConvertTo-Json|Set-Content "$out/previous-clone-restore.json" -Encoding utf8
}
# sys.boot_completed may precede TalkBack binding. Never snapshot the transient
# touch-exploration=0 then compare it against a fully bound service at cleanup.
$stable=[Diagnostics.Stopwatch]::StartNew();$stableSamples=0
do{
 $configured=((& $adb -s emulator-5556 shell settings get secure enabled_accessibility_services)-join '').Trim()
 $touch=((& $adb -s emulator-5556 shell settings get secure touch_exploration_enabled)-join '').Trim()
 $bound=(& $adb -s emulator-5556 shell dumpsys accessibility)-join "`n"
 $consistent=($configured-notmatch 'com.google.android.marvin.talkback')-or ($touch-eq '1'-and $bound-match 'Bound services:\{Service\[label=TalkBack[,\]]')
 if($consistent){$stableSamples++}else{$stableSamples=0}
 if($stableSamples-ge 3){break};Start-Sleep -Milliseconds 300
}while($stable.Elapsed.TotalSeconds-lt 30)
if($stableSamples-lt 3){throw 'Accessibility baseline not stable; stop before snapshot/deploy'}
$state=[ordered]@{}
foreach($key in @('accessibility_enabled','enabled_accessibility_services','touch_exploration_enabled')){
 $state[$key]=((& $adb -s emulator-5556 shell settings get secure $key)-join '').Trim();if($LASTEXITCODE-ne 0){throw 'Snapshot failed'}
}
$state['font_scale']=((& $adb -s emulator-5556 shell settings get system font_scale)-join '').Trim()
$state['location_enabled']=((& $adb -s emulator-5556 shell cmd location is-location-enabled)-join '').Trim()
$state|ConvertTo-Json|Set-Content "$out/device-settings-before.json" -Encoding utf8
& $adb -s emulator-5556 shell dumpsys package com.pawmate.pawmate_mobile 1> "$out/package-before.txt" 2> "$out/package-before.stderr.log"
& $adb -s emulator-5556 shell dumpsys accessibility 1> "$out/accessibility-before.txt" 2> "$out/accessibility-before.stderr.log"
$remotePath="/data/local/tmp/d103-$RunId-collector.jar"
& $adb -s emulator-5556 shell "test ! -e $remotePath"
if($LASTEXITCODE-ne 0){throw 'Run collector path already exists; preserve'}
& $adb -s emulator-5556 push "$out/collector-build/collector.jar" $remotePath 1> "$out/collector-push.stdout.log" 2> "$out/collector-push.stderr.log"
if($LASTEXITCODE-ne 0){throw 'Cannot deploy collector'}
$remote=((& $adb -s emulator-5556 shell sha256sum $remotePath)-join '').Split(' ')[0]
if($remote-ne(Get-FileHash "$out/collector-build/collector.jar").Hash){throw 'Collector device hash mismatch'}
[ordered]@{sha256=$remote;remote_path=$remotePath;isolated=$true;verified_at=(Get-Date).ToString('o')}|ConvertTo-Json|Set-Content "$out/collector-installed.json" -Encoding utf8
Write-Output $(if($GrpcPort-gt 0){'BOOTED_HIDDEN_GRPC_NO_VISUAL_CONFIRMATION'}else{'BOOTED_NATIVE_WINDOW_REQUIRES_VISUAL_CONFIRMATION'})
