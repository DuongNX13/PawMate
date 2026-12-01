# Native touch only; accessibility hierarchy is observation, never an action.
param([ValidateSet('Legacy','Candidate','Device')][string]$Mode='Candidate')
$ErrorActionPreference='Stop'
# PowerShell 7.5+ otherwise changes ISO owner timestamps into DateTime in the
# immutable shared bootstrap's receipt check. Compare the original strings.
$PSDefaultParameterValues=@{'ConvertFrom-Json:DateKind'='String'}
$repo=(Resolve-Path -LiteralPath "$PSScriptRoot/../../..").Path
$prior="$repo/output-evidence/ui-v033-v034-runtime/day-122/closure-20261118-r49"
$r53="$repo/output-evidence/ui-v033-v034-runtime/day-122/closure-20261118-r53"
$out="$repo/output-evidence/ui-v033-v034-runtime/day-122/closure-20261118-r54"
$serial='emulator-5556';$pkg='com.pawmate.pawmate_mobile'
$sdk='C:/Users/duongnx/AppData/Local/Android/Sdk'
$adb="$sdk/platform-tools/adb.exe";$emu="$sdk/emulator/emulator.exe"
$avd='C:/Users/duongnx/.android/avd/PawMate_API_35.avd/config.ini'
$clone='D:/mp/PawMate/_scratch/d122-r54-avd'
$data="$clone/PawMate_API_35.avd"
. "$PSScriptRoot/DeviceBootstrap.ps1"
. "$PSScriptRoot/PermissionNetworkReadiness.ps1"
. "$PSScriptRoot/PermissionOfflineSequence.ps1"
. "$PSScriptRoot/PermissionRestoreReadiness.ps1"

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
if((Get-Day122ConfigHash "$r53/terminal.json") -cne '4e030c76bc48d500e0a70329231ed68d8a3381e566bac25df39931d2c8fd1633'){
 throw 'R53 first-failure receipt changed'
}
$previous=Get-Content "$r53/terminal.json" -Raw -Encoding utf8|ConvertFrom-Json
if(-not $previous.cleanup.owned_stop.serial_absent -or -not $previous.cleanup.owned_stop.ports_absent -or
   $previous.cleanup.restore_error -cne 'Restore readback mismatch: wifi'){throw 'R53 is not the resumed baseline'}

function ClinicIdentity([xml]$tree) {
 $tree.SelectNodes('/hierarchy//node') | Where-Object {
  if($_.package -cne $pkg){return $false}
  $lines=@(($_.GetAttribute('content-desc').Normalize() -split '\r?\n'))
  $lines[0] -ceq 'PetHome Q7' -and $lines[-1] -ceq 'day122-back-triage'
 }
}
function ReadRadioAndDisplay([int]$remaining=12000) {
 $clock=[Diagnostics.Stopwatch]::StartNew()
 $reads=[ordered]@{
  wifi=@('settings','get','global','wifi_on');airplane=@('settings','get','global','airplane_mode_on')
  size=@('wm','size');density=@('wm','density');font=@('settings','get','system','font_scale')
  packages=@('pm','list','packages',$pkg);accessibility=@('settings','get','secure','accessibility_enabled')
 }
 $state=@{}
 foreach($key in $reads.Keys){
  $ms=[Math]::Min(2300,$remaining-[int]$clock.ElapsedMilliseconds)
  if($ms -le 0){return @{observation_error='READBACK_DEADLINE'}}
  try{$state[$key]=A (@('shell')+$reads[$key]) $ms}
  catch{if($_.Exception.Message -cne 'Owned ADB child timeout'){throw};return @{observation_error='ADB_READ_TIMEOUT'}}
 }
 return $state
}
if($Mode -ne 'Device'){
 foreach($viewport in @('360x800','430x932')){
  $priorResult=Get-Content "$r53/ANDROID-P1-11-$viewport.json" -Raw -Encoding utf8|ConvertFrom-Json
  if($priorResult.first_failure -cne 'Wrong clinic detail entry'){throw 'Wrong counterfactual fixture'}
  [xml]$tree=Get-Content "$r53/ANDROID-P1-11-$viewport-vet-0.xml" -Raw -Encoding utf8
  if($Mode -eq 'Legacy'){
   $hits=@($tree.SelectNodes('/hierarchy//node') | Where-Object {
    $_.package -ceq $pkg -and ($_.text -ceq 'PetHome Q7' -or $_.'content-desc' -ceq 'PetHome Q7')
   })
  }else{$hits=@(ClinicIdentity $tree)}
  if($hits.Count -ne 1){Write-Output "$Mode $viewport rejects recorded valid clinic";exit 1}
  $label=$hits[0].GetAttribute('content-desc')
  foreach($mutation in @(@{name='package';value='qa.wrong.window'},@{name='content-desc';value=($label -replace '^PetHome Q7','PetHome Q70')},
    @{name='content-desc';value=($label -replace 'day122-back-triage$','unowned-fixture')})){
   $node=@(ClinicIdentity $tree)[0]
   $value=$node.GetAttribute($mutation.name);$node.SetAttribute($mutation.name,$mutation.value)
   if(@(ClinicIdentity $tree).Count -ne 0){throw 'Bad identity accepted'}
   $node.SetAttribute($mutation.name,$value)
  }
  $good=@(ClinicIdentity $tree)[0];$null=$good.ParentNode.AppendChild($good.CloneNode($true))
  if(@(ClinicIdentity $tree).Count -ne 2){throw 'Duplicate fixture was not detected'}
 }
 $fixtureBefore=Get-Content "$r53/device-baseline.json" -Raw|ConvertFrom-Json -AsHashtable
 $fixtureFirst=Get-Content "$r53/restore-1.json" -Raw|ConvertFrom-Json -AsHashtable
 foreach($staysWrong in @($false,$true)){
  $ticker=@{reads=0;ms=0}
  $result=Wait-Day122PermissionRestore $fixtureBefore {param($ms)
   $ticker.reads++; $ticker.ms+=10
   if($staysWrong -or $ticker.reads -eq 1){return $fixtureFirst}
   return $fixtureBefore
  } {$ticker.ms} {param($ms) $ticker.ms+=$ms} -MaxSamples 4
  if($result.restored -eq $staysWrong -or $result.samples[0].differences -cne 'wifi'){throw 'Restore replay oracle mismatch'}
 }
 Write-Output 'Candidate PASS: 2 recorded clinic positives; wrong package, wrong name, wrong fixture and duplicate per viewport; 2 bounded Wi-Fi restore simulations.'
 exit 0
}
if((A @('devices','-l') -inventory) -match '(?m)^emulator-5556\s' -or
   (Get-NetTCPConnection -LocalPort 5556,5557,8554 -State Listen -ErrorAction SilentlyContinue)){throw 'Serial or port already in use'}
$resolved=& node -p 'require("node:fs").realpathSync.native(process.argv[1])' 'D:/mp/PawMate/_scratch'
if($LASTEXITCODE -ne 0 -or [IO.Path]::GetFullPath($resolved) -ne [IO.Path]::GetFullPath("$repo/_scratch") -or
   (Test-Path -LiteralPath $clone) -or (Test-Path -LiteralPath "$out/dispatch.json")){throw 'Fresh owned clone required'}
$null=New-Item -ItemType Directory -Path $out -ErrorAction Stop
$deadline=[DateTimeOffset]::UtcNow.AddMinutes(12)
$cutoff=$deadline.AddMinutes(-3)
Save dispatch @{at=[DateTimeOffset]::UtcNow.ToString('o');deadline=$deadline.ToString('o');case_cutoff=$cutoff.ToString('o');apk=$build.apk;clone=$clone;serial=$serial;
 max_boots=1;max_corrections=0;correction_for='R53 exact multiline clinic identity and premature Wi-Fi readback; verify fixture identity and two consecutive exact restores';
 avd_source_hash=$sourceHash;runner_sha=(Get-Day122ConfigHash $PSCommandPath);scope='D122-VIS-001 P1-11 Write Review native Back only; no state submitted'}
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
 $remote="/data/local/tmp/d122-r54-$name"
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
function OpenScreen([string]$key,[int]$w,[int]$h) {
 $null=A @('shell','am','force-stop',$pkg)
 $launched=A @('shell','am','start','-W','-n',"$pkg/.MainActivity")
 Raw "$key-am-start.txt" $launched
 if(-not (LaunchStatus $launched)){throw 'QA launch not acknowledged; inspect raw am start response'}
 $tree=Capture "$key-launcher"
 $null=Tap (Clickable $tree 'QA_OPEN_VET')
 for($i=0;$i -le 5;$i++){
  $under=Capture "$key-vet-$i"
  if($i -eq 0 -and @(ClinicIdentity $under).Count -ne 1){throw 'Clinic identity missing or ambiguous'}
  $hits=@(Nodes $under 'Viết đánh giá' | Where-Object {$_.clickable -ceq 'true' -and $_.enabled -ceq 'true'})
  if($hits.Count -gt 1){throw 'Review entry ambiguous'}
  if($hits.Count -eq 1){
   $b=@(Bounds $hits[0]);if($b[1] -ge 160 -and $b[3] -lt ($h-310)){$null=Tap $hits[0];return}
  }
  if($i -eq 5){throw 'Review entry not reachable within the planned scroll bound'}
  $x=[int]($w/2);$from=[int]($h*0.70);$to=[int]($h*0.40)
  $null=A @('shell','input','touchscreen','swipe',"$x","$from","$x","$to",'450')
 }
}
function HasReviewHeading([xml]$tree) {
 return (@(Nodes $tree 'Viết đánh giá' | Where-Object {$_.clickable -ceq 'false'}).Count -eq 1)
}
function Expected([xml]$tree) {
 return (@(Nodes $tree 'Viết đánh giá' | Where-Object {$_.clickable -ceq 'true' -and $_.enabled -ceq 'true'}).Count -eq 1 -and
  @(Nodes $tree 'Gọi ngay' | Where-Object {$_.clickable -ceq 'true'}).Count -eq 1 -and -not (HasReviewHeading $tree))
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
function Case([string]$id,[int]$w,[int]$h) {
 $sw=[Diagnostics.Stopwatch]::StartNew()
 $result=@{id=$id;flow='review';physical=@($w,$h);dp=@(LogicalViewport $w $h);apk_sha256=$build.apk.sha256;native_touch='NOT_RUN';android_back='NOT_RUN'}
 try {
  OpenScreen $id $w $h
  $before=Capture "$id-before" -png
  if(-not (HasReviewHeading $before)){throw 'Origin screen heading missing'}
  Raw "$id-display.txt" (A @('shell','dumpsys','window','displays'))
  Raw "$id-window.txt" (A @('shell','dumpsys','window','windows'))
  $touch=Tap (Clickable $before 'Quay lại')
  $result.touch=$touch
  $after=Capture "$id-after-touch" -png
  $result.touch_review_retained=HasReviewHeading $after
  $result.native_touch=if(Expected $after){'DESTINATION_CONFIRMED'}else{'DESTINATION_NOT_CONFIRMED'}
  # This is new entry, not retrying or substituting for the in-app touch.
  OpenScreen "$id-system" $w $h
  $systemBefore=Capture "$id-before-system" -png
  if(-not (HasReviewHeading $systemBefore)){throw 'Wrong origin for system Back'}
  $null=A @('shell','input','keyevent','KEYCODE_BACK')
  $systemAfter=Capture "$id-after-system" -png
  $result.system_review_retained=HasReviewHeading $systemAfter
  $result.android_back=if(Expected $systemAfter){'DESTINATION_CONFIRMED'}else{'DESTINATION_NOT_CONFIRMED'}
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
 $before=ReadRadioAndDisplay
 if($before.observation_error){$before=$null;throw 'Baseline radio and display read failed'}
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
  Case "ANDROID-P1-11-$($viewport.dp)" $viewport.w $viewport.h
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
    $restoreClock=[Diagnostics.Stopwatch]::StartNew()
    $restore=Wait-Day122PermissionRestore $before {param($ms) ReadRadioAndDisplay $ms} `
     {$restoreClock.ElapsedMilliseconds} {param($ms) Start-Sleep -Milliseconds $ms}
    Save 'restore-readback' $restore
    $cleanup.settings_restored=$restore.restored
    if(-not $restore.restored){throw 'No two exact restore samples before deadline'}
   }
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
if($runFailure -or $complete -ne 2 -or $cleanup.log_error -or $cleanup.restore_error -or $cleanup.stop_error -or
   -not $cleanup.settings_restored -or $cleanup.owned_stop.decision -cne 'PASS' -or
   -not $cleanup.original_avd_unchanged -or -not $cleanup.original_gate_unchanged){exit 1}
