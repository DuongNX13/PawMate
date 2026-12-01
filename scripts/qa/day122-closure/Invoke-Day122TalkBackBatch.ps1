[CmdletBinding()]
param([Parameter(Mandatory)][ValidatePattern('^closure-e3-\d{8}-[a-z0-9]+$')][string]$RunId,
      [Parameter(Mandatory)][ValidatePattern('^closure-e2-\d{8}-[a-z0-9]+$')][string]$BuildId,
      [string]$CorrectFrom,
      [string]$Cases,
      [switch]$Operator,
      [switch]$Check)
$ErrorActionPreference='Stop'
$PSDefaultParameterValues=@{'ConvertFrom-Json:DateKind'='String'}
$base='D:/mp/PawMate'
$root="$base/output-evidence/ui-v033-v034-runtime/day-122"
$out="$root/$RunId";$build="$root/$BuildId"
$clone="$base/_scratch/$RunId-avd";$data="$clone/PawMate_API_35.avd"
$sdk='C:/Users/duongnx/AppData/Local/Android/Sdk';$adb="$sdk/platform-tools/adb.exe";$emu="$sdk/emulator/emulator.exe"
$avd='C:/Users/duongnx/.android/avd/PawMate_API_35.avd/config.ini'
$serial='emulator-5556';$pkg='com.pawmate.pawmate_mobile'
$tb='com.google.android.marvin.talkback';$component="$tb/$tb.TalkBackService"
$perm='android.permission.POST_NOTIFICATIONS'
. "$PSScriptRoot/DeviceBootstrap.ps1"
. "$PSScriptRoot/PermissionNetworkReadiness.ps1"
. "$PSScriptRoot/PermissionOfflineSequence.ps1"

function Adb([string]$Command){(Invoke-Day122BootstrapAdb $adb "-s $serial $Command").Trim()}
function Save([string]$name,$v){Write-Day122BootstrapJson "$out/$name.json" $v}
function State {
 @{wifi=(Adb 'shell settings get global wifi_on');airplane=(Adb 'shell settings get global airplane_mode_on')
   density=(Adb 'shell wm density');font=(Adb 'shell settings get system font_scale')
   enabled=(Adb 'shell settings get secure accessibility_enabled')
   services=(Adb 'shell settings get secure enabled_accessibility_services')
   touch=(Adb 'shell settings get secure touch_exploration_enabled')
   app=(Adb "shell pm list packages $pkg")}
}
function Permission {
 $raw=Adb "shell dumpsys package $tb"
 if($raw -notmatch 'android\.permission\.POST_NOTIFICATIONS: granted=(true|false), flags=\[([^\]]+)\]'){
  if($raw -notmatch '(?m)^\s+android\.permission\.POST_NOTIFICATIONS\s*$'){throw 'TalkBack permission state unavailable'}
  return @{granted=$false;user_set=$false;user_fixed=$false}
 }
 @{granted=$Matches[1] -ceq 'true';user_set=$Matches[2] -match '(^|\|)\s*USER_SET\s*(\||$)'
  user_fixed=$Matches[2] -match '(^|\|)\s*USER_FIXED\s*(\||$)'}
}
function SetSetting([string]$where,[string]$key,[string]$value) {
 if($value -ceq 'null'){$null=Adb "shell settings delete $where $key"}
 else {
  if($value -cnotmatch '^[a-zA-Z0-9._/:]+$'){throw 'Unsafe baseline setting'}
  $null=Adb "shell settings put $where $key $value"
 }
}
function Same($one,$two){-not @($one.Keys|Where-Object {$one[$_] -cne $two[$_]}).Count}
$originalConfig=Get-Day122ConfigHash $avd
$selection=@()
if($Operator){if($Cases){$selection=@($Cases)}}elseif($CorrectFrom -or $Cases){$selection=@($CorrectFrom,$Cases)}
$runner=if($Operator){"run-talkback-operator.mjs"}else{"run-talkback-batch.mjs"}
$windowArg=if($Operator){@()}else{@("-no-window")}
$preflight=& node "$PSScriptRoot/$runner" --check $RunId $out $build @selection
if($LASTEXITCODE -ne 0){throw 'Local contract/identity preflight failed'}
if((Invoke-Day122BootstrapAdb $adb 'devices -l') -match '(?m)^emulator-5556\s' -or
  (Get-NetTCPConnection -LocalPort 5556,5557,8554 -State Listen -ErrorAction SilentlyContinue)){throw 'Port or serial already owned'}
if($Check){$preflight;return}
if((Test-Path -LiteralPath $out) -or (Test-Path -LiteralPath $clone)){throw 'Preserve previous evidence and clone'}
$null=New-Item -ItemType Directory -Path $out
Save 'local-admission' ($preflight|ConvertFrom-Json)
$owner=$null;$before=$null;$permBefore=$null;$dirty=$false;$batchExit=$null;$failure=$null;$cleanup=@{}
try {
 $null=New-Item -ItemType Directory -Path $data
 Copy-Item -LiteralPath $avd -Destination "$data/config.ini"
 if((Get-Day122ConfigHash "$data/config.ini") -cne $originalConfig -or @(Get-ChildItem -LiteralPath $data -Force).Count -ne 1){throw 'Config-only clone was not verified'}
 [IO.File]::AppendAllText("$clone/PawMate_API_35.ini","avd.ini.encoding=UTF-8`npath=$data`ntarget=android-35`n",[Text.UTF8Encoding]::new($false))
 $priorHome=$env:ANDROID_AVD_HOME
 $emuArgs=@('-avd','PawMate_API_35','-port','5556','-read-only','-no-snapshot-load','-no-snapshot-save',
   '-gpu','swiftshader_indirect','-no-audio')+$windowArg+@('-datadir',$data)
 try {
  $env:ANDROID_AVD_HOME=$clone
  $owner=Start-Day122OwnedProcess -EvidenceRoot $out -Executable $emu -Config "$data/config.ini" -Serial $serial -Rollback {
   param($proc,$p) Stop-Day122BootstrapEmulator $proc $p $adb
  } -Arguments $emuArgs
 } finally {$env:ANDROID_AVD_HOME=$priorHome}
 $watch=[Diagnostics.Stopwatch]::StartNew()
 do {
  $boot=$null;try{$boot=Adb 'shell getprop sys.boot_completed'}catch{}
  if($boot -ne '1'){Start-Sleep -Milliseconds 800}
 } while($boot -ne '1' -and $watch.Elapsed.TotalSeconds -lt 115)
 if($boot -ne '1' -or (Adb 'shell getprop ro.build.version.sdk') -ne '35'){throw 'Owned API35 not booted'}
 $watch.Restart();$matches=0;$last=$null
 do {
  $radio=Adb 'shell settings get global wifi_on'
  $mode=Adb 'shell settings get global airplane_mode_on'
  if($radio -ceq $last -and $mode -ceq '0'){$matches++}else{$matches=1}
  $last=$radio
  if($matches -lt 3){Start-Sleep -Milliseconds 900}
 }while($matches -lt 3 -and $watch.Elapsed.TotalSeconds -lt 20)
 $candidate=State
 if($matches -lt 3 -or $candidate.wifi -cne $last -or $candidate.app -or $candidate.density -match 'Override' -or
   $candidate.services -ne 'null' -or $candidate.enabled -notin @('0','null') -or $candidate.touch -notin @('0','null')){
  throw 'Unexpected cold clone state'
 }
 $before=$candidate;$permBefore=Permission
 Save 'baseline' @{settings=$before;talkback_permission=$permBefore}
 $dirty=$true;$watch.Restart()
 $offline=Invoke-Day122OfflineSequence -DisableWifi {Adb 'shell svc wifi disable'} -EnableAirplane {Adb 'shell cmd connectivity airplane-mode enable'} `
   -ReadState {param($ms) Get-Day122OfflineReadiness (Adb 'shell dumpsys connectivity') (Adb 'shell settings get global airplane_mode_on') (Adb 'shell settings get global wifi_on')} `
   -ReadElapsedMs {$watch.ElapsedMilliseconds} -Pause {param($ms) Start-Sleep -Milliseconds $ms} -Record {param($stage,$i,$sample) Save ("offline-"+$stage+'-'+$i) $sample}
 Save 'offline' $offline
 if(-not $offline.accepted){throw 'Do not install or open app: device offline not verified'}
 $null=Adb 'shell wm density 480'
 SetSetting 'system' 'font_scale' '2.0'
 $null=Adb "shell pm grant $tb $perm"
 if(-not (Permission).granted){throw 'Test-only TalkBack notification grant unreadable'}
 SetSetting 'secure' 'enabled_accessibility_services' $component
 SetSetting 'secure' 'accessibility_enabled' '1'
 SetSetting 'secure' 'touch_exploration_enabled' '1'
 & node "$PSScriptRoot/publish-talkback-device-owner.mjs" $out $RunId
 if($LASTEXITCODE -ne 0){throw 'Frozen recorder/gesture owner receipt missing; no dispatch'}
 & node "$PSScriptRoot/$runner" --run-owned $RunId $out $build @selection
 $batchExit=$LASTEXITCODE
 if($batchExit -ne 0){throw "Batch runner exit $batchExit"}
} catch {$failure=@{error=$_.Exception.Message;script_stack=$_.ScriptStackTrace}}
finally {
 if($owner){
  if($dirty){
   try {
    if(Adb "shell pm list packages $pkg"){if((Adb "uninstall $pkg") -cne 'Success'){throw 'Package cleanup failed'}}
    SetSetting 'secure' 'enabled_accessibility_services' $before.services
    SetSetting 'secure' 'accessibility_enabled' $before.enabled
    SetSetting 'secure' 'touch_exploration_enabled' $before.touch
    SetSetting 'system' 'font_scale' $before.font
    $null=Adb 'shell wm density reset'
    $permAction=if($permBefore.granted){'grant'}else{'revoke'}
    $null=Adb "shell pm $permAction $tb $perm"
    foreach($flag in @('user-set','user-fixed')){
     $null=Adb "shell pm clear-permission-flags $tb $perm $flag"
     if($permBefore[$flag.Replace('-','_')]){$null=Adb "shell pm set-permission-flags $tb $perm $flag"}
    }
    $null=Adb 'shell cmd connectivity airplane-mode disable'
    $wifi=if($before.wifi -ceq '1'){'enable'}else{'disable'}
    $null=Adb "shell svc wifi $wifi"
    $watch.Restart();$matches=0
    do {
     # Android can re-raise accessibility_enabled while the service is still unbinding
     # (Q6 Rescue run read back 1, baseline 0), so re-apply the baseline until it sticks.
     SetSetting 'secure' 'enabled_accessibility_services' $before.services
     SetSetting 'secure' 'accessibility_enabled' $before.enabled
     SetSetting 'secure' 'touch_exploration_enabled' $before.touch
     $after=State;$permAfter=Permission
     if((Same $before $after) -and (Same $permBefore $permAfter)){$matches++}else{$matches=0}
     if($matches -lt 2){Start-Sleep -Milliseconds 550}
    }while($matches -lt 2 -and $watch.Elapsed.TotalSeconds -lt 20)
    $cleanup.settings_restored=$matches -eq 2
    Save 'restore-readback' @{settings=$after;talkback_permission=$permAfter;consecutive_exact=$matches}
   }catch{$cleanup.restore_error=$_.Exception.Message}
  }
  try {
   $plan=Get-Content -LiteralPath "$out/bootstrap-intent.json" -Encoding utf8 -Raw|ConvertFrom-Json
   $process=Get-Process -Id $owner.pid
   $actual=Get-Day122BootstrapIdentity $process $plan
   if($actual.start_time -cne $owner.start_time -or $actual.command_line -cne $owner.command_line){throw 'Owned emulator identity changed'}
   $cleanup.owned_stop=Stop-Day122BootstrapEmulator $process $plan $adb
  }catch{$cleanup.stop_error=$_.Exception.Message}
 }
 $cleanup.original_avd_unchanged=(Get-Day122ConfigHash $avd) -ceq $originalConfig
 $cleanup.original_gate_unchanged=(Get-Day122ConfigHash "$base/docs/management/gates/D122-EXIT-20261020.json") -ceq '580b1e3b4a26f91f699f9e1f960883ea751ae44c9a318d12bc0329116571a776'
 Save 'batch-terminal' @{failure=$failure;node_exit=$batchExit;cleanup=$cleanup;day122='BLOCKED';day123='NOT_STARTED'}
}
if($failure -or -not $cleanup.original_gate_unchanged -or -not $cleanup.original_avd_unchanged -or
   $cleanup.owned_stop.decision -ne 'PASS' -or ($dirty -and -not $cleanup.settings_restored)){exit 1}
