# Native touch only; accessibility hierarchy is observation, never an action.
param([switch]$ValidateHierarchyFile)
$ErrorActionPreference='Stop'
# PowerShell 7.5+ otherwise changes ISO owner timestamps into DateTime in the
# immutable shared bootstrap's receipt check. Compare the original strings.
$PSDefaultParameterValues=@{'ConvertFrom-Json:DateKind'='String'}
$repo=(Resolve-Path -LiteralPath "$PSScriptRoot/../../..").Path
$prior="$repo/output-evidence/ui-v033-v034-runtime/day-122/closure-20261118-r49"
$r50="$repo/output-evidence/ui-v033-v034-runtime/day-122/closure-20261118-r50"
$r51="$repo/output-evidence/ui-v033-v034-runtime/day-122/closure-20261118-r51"
$r52="$repo/output-evidence/ui-v033-v034-runtime/day-122/closure-20261118-r52"
if(-not $ValidateHierarchyFile){throw 'Historical dispatches are sealed; specify the independently justified hierarchy-file correction'}
$out="$repo/output-evidence/ui-v033-v034-runtime/day-122/closure-20261118-r53"
$serial='emulator-5556';$pkg='com.pawmate.pawmate_mobile'
$sdk='C:/Users/duongnx/AppData/Local/Android/Sdk'
$adb="$sdk/platform-tools/adb.exe";$emu="$sdk/emulator/emulator.exe"
$avd='C:/Users/duongnx/.android/avd/PawMate_API_35.avd/config.ini'
$clone='D:/mp/PawMate/_scratch/d122-r53-avd'
$data="$clone/PawMate_API_35.avd"
. "$PSScriptRoot/DeviceBootstrap.ps1"
. "$PSScriptRoot/PermissionNetworkReadiness.ps1"
. "$PSScriptRoot/PermissionOfflineSequence.ps1"

function Save($name,$value) { Write-Day122BootstrapJson "$out/$name.json" $value }
function Raw($name,[string]$value) {
 $f=[IO.File]::Open("$out/$name",[IO.FileMode]::CreateNew)
 try{$bytes=[Text.UTF8Encoding]::new($false).GetBytes($value);$f.Write($bytes)}finally{$f.Dispose()}
}
$journal=[Collections.Generic.List[object]]::new()
function A([string[]]$command,[int]$timeout=12000,[switch]$inventory,[switch]$allowFailure) {
 $params=if($inventory){$command}else{@('-s',$serial)+$command}
 $p=[Diagnostics.Process]::new();$p.StartInfo.FileName=$adb
 $p.StartInfo.UseShellExecute=$false;$p.StartInfo.CreateNoWindow=$true
 $p.StartInfo.RedirectStandardOutput=$true;$p.StartInfo.RedirectStandardError=$true
 $p.StartInfo.StandardOutputEncoding=[Text.Encoding]::UTF8
 $p.StartInfo.StandardErrorEncoding=[Text.Encoding]::UTF8
 foreach($arg in $params){$p.StartInfo.ArgumentList.Add($arg)}
 $start=[DateTimeOffset]::UtcNow.ToString('o');$exitCode=$null;$stderr=''
 try {
  $null=$p.Start();$stdoutTask=$p.StandardOutput.ReadToEndAsync();$stderrTask=$p.StandardError.ReadToEndAsync()
  if(-not $p.WaitForExit($timeout)){$p.Kill();$null=$p.WaitForExit(1500);throw 'Owned ADB child timeout'}
  $exitCode=$p.ExitCode;$stdout=$stdoutTask.GetAwaiter().GetResult().Trim();$stderr=$stderrTask.GetAwaiter().GetResult().Trim()
  if($exitCode -ne 0 -and -not $allowFailure){throw "ADB exit ${exitCode}: $stderr"}
  $stdout
 } finally {
  $journal.Add(@{argv=$params;start=$start;finish=[DateTimeOffset]::UtcNow.ToString('o');exit_code=$exitCode;stderr=$stderr})
  $p.Dispose()
 }
}
$build=Get-Content "$prior/apk.json" -Raw -Encoding utf8 | ConvertFrom-Json
$apk="$prior/instrumented.apk"
$sourceHash=Get-Day122ConfigHash $avd
if((Get-Day122ConfigHash $apk) -cne $build.apk.sha256 -or (Get-Item -LiteralPath $apk).Length -ne $build.apk.bytes -or
   (Get-Day122ConfigHash "$repo/$($build.gate.path)") -cne $build.gate.sha256 -or
   (Get-Day122ConfigHash "$repo/$($build.target.path)") -cne $build.target.sha256){throw 'QA artifact provenance mismatch'}
if((Get-Day122ConfigHash "$prior/terminal.json") -cne '886a4610ba5110428a8023d35e09c2f163590ce9faa4044fec520eb5f807e8a7' -or
   (Get-Day122ConfigHash "$r50/terminal.json") -cne 'eca914b284982ebb4b32d774a5c6b07181e1924dea652e8a457ce3519075d3f1' -or
   (Get-Day122ConfigHash "$r50/logcat-final.txt") -cne '83d5e6b5de3bb3e710e433e098f01462e7e43b1fa8747eac576e91558d06e481'){throw 'Prior raw evidence changed'}
$previous=Get-Content "$r50/terminal.json" -Raw -Encoding utf8|ConvertFrom-Json
if(-not $previous.cleanup.settings_restored -or -not $previous.cleanup.owned_stop.serial_absent -or
   -not (Select-String -LiteralPath "$r50/logcat-final.txt" -SimpleMatch "Displayed $pkg/.MainActivity" -Quiet)){
 throw 'Launch correction not justified by native display evidence and verified cleanup'
}
if((Get-Day122ConfigHash "$r51/terminal.json") -cne 'a69a1aecd0bd27a73d4208771a0de29012a815906914f4d8fd6a86f097592e45' -or
   (Get-Day122ConfigHash "$r51/commands.json") -cne 'ac82102507b8268ae84dd00677b0f1502560a79e19ea6bfcf43c75c9fc3071aa'){throw 'Cold boot first failure receipt changed'}
$cold=Get-Content "$r51/terminal.json" -Raw -Encoding utf8|ConvertFrom-Json
if($cold.run_error.error -notmatch 'Network isolation unverified' -or -not $cold.cleanup.settings_restored -or
   -not $cold.cleanup.owned_stop.serial_absent){throw 'Offline correction not justified by first failure and cleanup'}
if((Get-Day122ConfigHash "$r52/terminal.json") -cne '6dae38517f0a5ab5b7513148d134ab7c118afd6a1080be0c397de3129dc1bc30' -or
   (Get-Day122ConfigHash "$r52/ANDROID-P1-03-360x800.json") -cne '31cdfeac5f9d20b2715c4f31f8de74e57f9662416979e04f5dad5828a8ac93ab'){
 throw 'Hierarchy first failure receipt changed'
}
$r52End=Get-Content "$r52/terminal.json" -Raw -Encoding utf8|ConvertFrom-Json
$r52First=Get-Content "$r52/ANDROID-P1-03-360x800.json" -Raw -Encoding utf8|ConvertFrom-Json
if($r52First.first_failure -cnotmatch 'UI hierchary dumped to:' -or -not $r52End.cleanup.owned_stop.serial_absent -or
   -not $r52End.cleanup.settings_restored){throw 'Hierarchy correction not justified by first failure and cleanup'}
if((A @('devices','-l') -inventory) -match '(?m)^emulator-5556\s' -or
   (Get-NetTCPConnection -LocalPort 5556,5557,8554 -State Listen -ErrorAction SilentlyContinue)){throw 'Serial or port already in use'}
$resolved=& node -p 'require("node:fs").realpathSync.native(process.argv[1])' 'D:/mp/PawMate/_scratch'
if($LASTEXITCODE -ne 0 -or [IO.Path]::GetFullPath($resolved) -ne [IO.Path]::GetFullPath("$repo/_scratch") -or
   (Test-Path -LiteralPath $clone) -or (Test-Path -LiteralPath "$out/dispatch.json")){throw 'Fresh owned clone required'}
$null=New-Item -ItemType Directory -Path $out -ErrorAction Stop
$deadline=[DateTimeOffset]::UtcNow.AddMinutes(12)
$cutoff=$deadline.AddMinutes(-3)
Save dispatch @{at=[DateTimeOffset]::UtcNow.ToString('o');deadline=$deadline.ToString('o');case_cutoff=$cutoff.ToString('o');apk=$build.apk;clone=$clone;serial=$serial;
 max_boots=1;max_corrections=0;correction_for='R52 AOSP hierarchy acknowledgment contains its built-in misspelling; use fresh on-device file and valid PawMate XML as oracle';
 avd_source_hash=$sourceHash;runner_sha=(Get-Day122ConfigHash $PSCommandPath);scope='D122-VIS-001 native Back triage only; no state submitted'}
function TimeLeft { if([DateTimeOffset]::UtcNow -ge $cutoff){throw 'Case cutoff reached; cleanup only'} }
function Nodes([xml]$tree,[string]$label) {
 $tree.SelectNodes('/hierarchy//node') | Where-Object {
  $_.package -ceq $pkg -and ($_.text -ceq $label -or $_.'content-desc' -ceq $label)
 }
}
function Bounds($node) {
 if($node.bounds -cnotmatch '^\[(\d+),(\d+)\]\[(\d+),(\d+)\]$'){throw 'Bounds missing'}
 $v=@(1..4 | ForEach-Object {[int]$Matches[$_]})
 if($v[0] -ge $v[2] -or $v[1] -ge $v[3]){throw 'Bounds empty'}
 return $v
}
function Clickable([xml]$tree,[string]$label) {
 $hits=@(Nodes $tree $label | Where-Object {$_.clickable -ceq 'true' -and $_.enabled -ceq 'true'})
 if($hits.Count -ne 1){throw "Expected one enabled native control: $label; found $($hits.Count)"}
 $hits[0]
}
function ParseNativeHierarchy([string]$raw,[string]$name) {
 if($raw -cnotmatch '^<\?xml' -or $raw -match '<!DOCTYPE'){throw "No valid XML document at $name"}
 [xml]$tree=$raw
 if(-not $tree.SelectNodes("/hierarchy//node[@package='$pkg']").Count){throw "PawMate window absent at $name"}
 return $tree
}
function Capture([string]$name,[switch]$png) {
 TimeLeft
 $remote="/data/local/tmp/d122-r53-$name"
 $null=A @('shell','rm','-f',"$remote.xml","$remote.png")
 try {
  $dump=A @('shell','uiautomator','dump',"$remote.xml") 9000
  Raw "$name.uiautomator.txt" $dump
  $raw=A @('shell','cat',"$remote.xml")
  Raw "$name.xml" $raw
  $tree=ParseNativeHierarchy $raw $name
  if($png){
   $null=A @('shell','screencap','-p',"$remote.png")
   $null=A @('pull',"$remote.png","$out/$name.png")
   if((Get-Item -LiteralPath "$out/$name.png").Length -lt 1024){throw "Empty image at $name"}
  }
  return $tree
 } finally {$null=A @('shell','rm','-f',"$remote.xml","$remote.png")}
}
function Tap($node) {
 TimeLeft
 $v=@(Bounds $node);$x=[int][Math]::Floor(($v[0]+$v[2])/2);$y=[int][Math]::Floor(($v[1]+$v[3])/2)
 $null=A @('shell','input','touchscreen','tap',"$x","$y")
 return @{x=$x;y=$y;bounds=$v}
}
function LaunchStatus([string]$raw) {
 $lines=@($raw -split '\r?\n' | ForEach-Object {$_.Trim()})
 $states=@($lines | Where-Object {$_ -cmatch '^Status:'})
 return ($states.Count -eq 1 -and $states[0] -ceq 'Status: ok' -and
  -not @($lines | Where-Object {$_ -cmatch '^Error[: ]'}).Count)
}
function OpenScreen([string]$key,[string]$flow,[int]$w,[int]$h) {
 $null=A @('shell','am','force-stop',$pkg)
 $launched=A @('shell','am','start','-W','-n',"$pkg/.MainActivity")
 Raw "$key-am-start.txt" $launched
 if(-not (LaunchStatus $launched)){throw 'QA launch not acknowledged; inspect raw am start response'}
 $tree=Capture "$key-launcher"
 $null=Tap (Clickable $tree $(if($flow -eq 'register'){'QA_OPEN_REGISTER'}else{'QA_OPEN_VET'}))
 if($flow -eq 'review'){
  for($i=0;$i -le 5;$i++){
   $under=Capture "$key-vet-$i"
   if(-not @(Nodes $under 'PetHome Q7').Count -and $i -eq 0){throw 'Wrong clinic detail entry'}
   $hits=@(Nodes $under 'Viết đánh giá' | Where-Object {$_.clickable -ceq 'true' -and $_.enabled -ceq 'true'})
   if($hits.Count -gt 1){throw 'Review entry ambiguous'}
   if($hits.Count -eq 1){
    $b=@(Bounds $hits[0]);if($b[1] -ge 100 -and $b[3] -lt ($h-150)){$null=Tap $hits[0];return}
   }
   if($i -eq 5){throw 'Review entry not reachable within the planned scroll bound'}
   $x=[int]($w/2);$from=[int]($h*0.70);$to=[int]($h*0.40)
   $null=A @('shell','input','touchscreen','swipe',"$x","$from","$x","$to",'450')
  }
 }
}
function Expected([xml]$tree,[string]$flow,[string]$gesture) {
 if($flow -eq 'register'){
  $label=if($gesture -eq 'touch'){'QA_LOGIN_DESTINATION'}else{'QA_OPEN_REGISTER'}
  return (@(Nodes $tree $label).Count -eq 1 -and -not @(Nodes $tree 'Tạo tài khoản').Count)
 }
 return (@(Nodes $tree 'Viết đánh giá' | Where-Object {$_.clickable -ceq 'true'}).Count -eq 1 -and
  -not @(Nodes $tree 'Viết đánh giá' | Where-Object {$_.clickable -ceq 'false'}).Count)
}
function LogicalViewport([int]$w,[int]$h) {
 return @(($w/3),($h/3))
}
function ColdWifiReadiness($samples) {
 if($samples.Count -lt 3 -or $samples[-1].ms -lt 10000){return $false}
 $tail=@($samples[-3..-1]);$last=$tail[-1].wifi
 return ($last -cmatch '^[01]$' -and $tail[-1].ms-$tail[0].ms -ge 1000 -and
  @($tail | Where-Object {$_.wifi -cne $last -or $_.airplane -cne '0'}).Count -eq 0)
}
function Case([string]$id,[string]$flow,[int]$w,[int]$h) {
 $sw=[Diagnostics.Stopwatch]::StartNew()
 $result=@{id=$id;flow=$flow;physical=@($w,$h);dp=@(LogicalViewport $w $h);apk_sha256=$build.apk.sha256;native_touch='NOT_RUN';android_back='NOT_RUN'}
 try {
  OpenScreen $id $flow $w $h
  $before=Capture "$id-before" -png
  $heading=if($flow -eq 'register'){'Tạo tài khoản'}else{'Viết đánh giá'}
  if(-not @(Nodes $before $heading | Where-Object {$_.clickable -ceq 'false'}).Count){throw 'Origin screen heading missing'}
  Raw "$id-display.txt" (A @('shell','dumpsys','window','displays'))
  Raw "$id-window.txt" (A @('shell','dumpsys','window','windows'))
  $touch=Tap (Clickable $before 'Quay lại')
  $result.touch=$touch
  $after=Capture "$id-after-touch" -png
  $result.native_touch=if(Expected $after $flow 'touch'){'DESTINATION_CONFIRMED'}else{'DESTINATION_NOT_CONFIRMED'}
  # This is new entry, not retrying or substituting for the in-app touch.
  OpenScreen "$id-system" $flow $w $h
  $systemBefore=Capture "$id-before-system" -png
  if(-not @(Nodes $systemBefore $heading | Where-Object {$_.clickable -ceq 'false'}).Count){throw 'Wrong origin for system Back'}
  $null=A @('shell','input','keyevent','KEYCODE_BACK')
  $systemAfter=Capture "$id-after-system" -png
  $result.android_back=if(Expected $systemAfter $flow 'system'){'DESTINATION_CONFIRMED'}else{'DESTINATION_NOT_CONFIRMED'}
 } catch {$result.first_failure=$_.Exception.Message;$result.stack=$_.ScriptStackTrace}
 finally {$result.duration_ms=$sw.ElapsedMilliseconds;Save $id $result;$cases.Add($result)}
 Write-Host "$id $($result.native_touch) $($result.android_back) $($result.first_failure)"
}

$owner=$null;$before=$null;$installRequested=$false;$runFailure=$null;$cleanup=@{}
$cases=[Collections.Generic.List[object]]::new()
try {
 $null=New-Item -ItemType Directory -Path $data
 Copy-Item -LiteralPath $avd -Destination "$data/config.ini"
 if((Get-Day122ConfigHash "$data/config.ini") -cne $sourceHash -or @(Get-ChildItem -LiteralPath $data -Force).Count -ne 1){throw 'AVD clone is not config-only'}
 [IO.File]::AppendAllText("$clone/PawMate_API_35.ini","avd.ini.encoding=UTF-8`npath=$data`ntarget=android-35`n",[Text.UTF8Encoding]::new($false))
 $arguments=@('-avd','PawMate_API_35','-port','5556','-read-only','-no-snapshot-load','-no-snapshot-save','-gpu','swiftshader_indirect','-no-audio','-no-window','-datadir',$data)
 $homeBefore=$env:ANDROID_AVD_HOME
 try {
  $env:ANDROID_AVD_HOME=$clone
  $owner=Start-Day122OwnedProcess -EvidenceRoot $out -Executable $emu -Arguments $arguments -Config "$data/config.ini" -Serial $serial -Rollback {
   param($proc,$plan) Stop-Day122BootstrapEmulator $proc $plan $adb
  }
 } finally {$env:ANDROID_AVD_HOME=$homeBefore}
 $watch=[Diagnostics.Stopwatch]::StartNew();$ready=$false
 do {
  if((A @('shell','getprop','sys.boot_completed') 5000 -allowFailure) -ceq '1'){$ready=$true;break}
  Start-Sleep -Milliseconds 800
 } while($watch.Elapsed.TotalSeconds -lt 115)
 if(-not $ready -or (A @('shell','getprop','ro.build.version.sdk')) -cne '35'){throw 'API35 boot not ready'}
 $deviceStart=A @('shell','date','+%m-%d\ %H:%M:%S.000')
 $watch.Restart();$radios=[Collections.Generic.List[object]]::new()
 do {
  $radios.Add(@{wifi=(A @('shell','settings','get','global','wifi_on') 3000);
   airplane=(A @('shell','settings','get','global','airplane_mode_on') 3000);ms=$watch.ElapsedMilliseconds})
  if(ColdWifiReadiness $radios){break}
  Start-Sleep -Milliseconds 900
 } while($watch.Elapsed.TotalMilliseconds -lt 20000)
 $radioReady=ColdWifiReadiness $radios
 Save 'cold-wifi-observation' @{ready=$radioReady;samples=@($radios)}
 if(-not $radioReady){throw 'Cold boot radio baseline did not stabilize before writes'}
 $before=@{wifi=(A @('shell','settings','get','global','wifi_on'));airplane=(A @('shell','settings','get','global','airplane_mode_on'));
  size=(A @('shell','wm','size'));density=(A @('shell','wm','density'));font=(A @('shell','settings','get','system','font_scale'));
  packages=(A @('shell','pm','list','packages',$pkg));accessibility=(A @('shell','settings','get','secure','accessibility_enabled'))}
 Save 'device-baseline' $before
 if($before.wifi -cne $radios[-1].wifi -or $before.airplane -cne '0' -or $before.accessibility -eq '1' -or $before.packages -or
  $before.size -match 'Override' -or $before.density -match 'Override' -or $before.font -notmatch '^(null|1(\.0+)?)$'){
  $before=$null;throw 'Device is not clean for native Back setup'
 }
 $watch.Restart()
 $offline=Invoke-Day122OfflineSequence -DisableWifi {$null=A @('shell','svc','wifi','disable') 3500} `
  -EnableAirplane {$null=A @('shell','cmd','connectivity','airplane-mode','enable') 3500} `
  -ReadState {param($ms) Get-Day122OfflineReadiness (A @('shell','dumpsys','connectivity') 3500) `
   (A @('shell','settings','get','global','airplane_mode_on') 3500) (A @('shell','settings','get','global','wifi_on') 3500)} `
  -ReadElapsedMs {$watch.ElapsedMilliseconds} -Pause {param($ms) Start-Sleep -Milliseconds $ms} `
  -Record {param($stage,$index,$entry) $journal.Add(@{stage=$stage;index=$index;entry=$entry})} -DeadlineMs 20000
 Save 'offline' $offline
 if(-not $offline.accepted){throw 'Network isolation unverified; do not install'}
 $installRequested=$true
 if((A @('install','--no-streaming',$apk) 60000) -cnotmatch 'Success'){throw 'Install not acknowledged'}
 $remote=A @('shell','pm','path',$pkg)
 if($remote -cnotmatch '^package:(/[^\r\n]+/base\.apk)$'){throw 'Installed package path not unique'}
 $remoteDigest=A @('shell','sha256sum',$Matches[1])
 if(($remoteDigest -split ' ')[0] -cne $build.apk.sha256){throw 'Installed APK hash does not match'}
 Save 'installed' @{hash=$build.apk.sha256;device_digest=$remoteDigest;device_clock=$deviceStart;api=35;serial=$serial}
 foreach($viewport in @(@{dp='360x800';w=1080;h=2400},@{dp='430x932';w=1290;h=2796})){
  TimeLeft
  $size="$($viewport.w)x$($viewport.h)"
  $null=A @('shell','wm','size',$size);$null=A @('shell','wm','density','480')
  $sizes=A @('shell','wm','size');$densities=A @('shell','wm','density')
  if($sizes -notmatch "(?m)^(Physical|Override) size: $size$" -or $densities -notmatch '(?m)^(Physical|Override) density: 480$'){throw 'Display size/density readback mismatch'}
  Save "display-$($viewport.dp)" @{size=$sizes;density=$densities}
  Case "ANDROID-P1-03-$($viewport.dp)" 'register' $viewport.w $viewport.h
  Case "ANDROID-P1-11-$($viewport.dp)" 'review' $viewport.w $viewport.h
 }
} catch {$runFailure=@{error=$_.Exception.Message;stack=$_.ScriptStackTrace}}
finally {
 if($owner){
  try {
   if($deviceStart){
    Raw 'logcat-final.txt' (A @('shell','logcat','-d','-T',"'$deviceStart'",'-v','threadtime') 12000)
   }
  }catch{$cleanup.log_error=$_.Exception.Message}
  try {
   if($installRequested -and (A @('shell','pm','list','packages',$pkg))){
    if((A @('uninstall',$pkg) 25000) -cne 'Success'){throw 'Uninstall not acknowledged'}
   }
   if($before){
    $null=A @('shell','wm','size','reset');$null=A @('shell','wm','density','reset')
    $null=A @('shell','cmd','connectivity','airplane-mode','disable')
    $null=A @('shell','svc','wifi',$(if($before.wifi -eq '1'){'enable'}else{'disable'}))
    foreach($i in 1..2){
     $after=@{wifi=(A @('shell','settings','get','global','wifi_on'));airplane=(A @('shell','settings','get','global','airplane_mode_on'));
      size=(A @('shell','wm','size'));density=(A @('shell','wm','density'));font=(A @('shell','settings','get','system','font_scale'));
      packages=(A @('shell','pm','list','packages',$pkg));accessibility=(A @('shell','settings','get','secure','accessibility_enabled'))}
     Save "restore-$i" $after
     foreach($key in $before.Keys){if([string]$before[$key] -cne [string]$after[$key]){throw "Restore readback mismatch: $key"}}
    }
   }
   $cleanup.settings_restored=[bool]$before
  }catch{$cleanup.restore_error=$_.Exception.Message}
  try {
   $plan=Get-Content "$out/bootstrap-intent.json" -Raw -Encoding utf8 | ConvertFrom-Json
   $process=Get-Process -Id $owner.pid -ErrorAction Stop
   $actual=Get-Day122BootstrapIdentity $process $plan
   if($actual.start_time -cne $owner.start_time -or $actual.command_line -cne $owner.command_line){throw 'No stop: owner changed'}
   $cleanup.owned_stop=Stop-Day122BootstrapEmulator $process $plan $adb
   $cleanup.owned_stop.Remove('settings_changed')
  }catch{$cleanup.stop_error=$_.Exception.Message}
 }
 $cleanup.original_avd_unchanged=(Get-Day122ConfigHash $avd) -ceq $sourceHash
 $cleanup.original_gate_unchanged=(Get-Day122ConfigHash "$repo/$($build.gate.path)") -ceq $build.gate.sha256
 Save 'commands' @($journal)
 $complete=@($cases | Where-Object {$_.native_touch -cne 'NOT_RUN' -and $_.android_back -cne 'NOT_RUN' -and -not $_.first_failure}).Count
 Save 'terminal' @{at=[DateTimeOffset]::UtcNow.ToString('o');run_error=$runFailure;cleanup=$cleanup;cases_complete=$complete;
  scope='Evidence capture only; severity requires raw visual and native-insets review'}
}
if($runFailure -or $complete -ne 4 -or $cleanup.log_error -or $cleanup.restore_error -or $cleanup.stop_error -or
   -not $cleanup.settings_restored -or $cleanup.owned_stop.decision -cne 'PASS' -or
   -not $cleanup.original_avd_unchanged -or -not $cleanup.original_gate_unchanged){exit 1}
