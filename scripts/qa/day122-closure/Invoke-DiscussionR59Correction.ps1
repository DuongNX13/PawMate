# Native touch only; accessibility hierarchy is observation, never an action.
param([ValidateSet('Fixture','Device')][string]$Mode='Fixture')
$ErrorActionPreference='Stop'
# PowerShell 7.5+ otherwise changes ISO owner timestamps into DateTime in the
# immutable shared bootstrap's receipt check. Compare the original strings.
$PSDefaultParameterValues=@{'ConvertFrom-Json:DateKind'='String'}
$repo=(Resolve-Path -LiteralPath "$PSScriptRoot/../../..").Path
$prior="$repo/output-evidence/ui-v033-v034-runtime/day-122/closure-20261118-r59-build-c1"
$r58="$repo/output-evidence/ui-v033-v034-runtime/day-122/closure-20261118-r58-c1"
$out="$repo/output-evidence/ui-v033-v034-runtime/day-122/closure-20261118-r59-c1"
$serial='emulator-5556';$pkg='com.pawmate.pawmate_mobile'
$sdk='C:/Users/duongnx/AppData/Local/Android/Sdk'
$adb="$sdk/platform-tools/adb.exe";$emu="$sdk/emulator/emulator.exe"
$avd='C:/Users/duongnx/.android/avd/PawMate_API_35.avd/config.ini'
$clone='D:/mp/PawMate/_scratch/d122-r59-c1-avd'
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
function AdmitDevice {
 if((A @('devices','-l') -inventory) -match '(?m)^emulator-5556\s' -or
    (Get-NetTCPConnection -LocalPort 5556,5557,8554 -State Listen -ErrorAction SilentlyContinue)){throw 'Serial or port already in use'}
 $resolved=& node -p 'require("node:fs").realpathSync.native(process.argv[1])' 'D:/mp/PawMate/_scratch'
 if($LASTEXITCODE -ne 0 -or [IO.Path]::GetFullPath($resolved) -ne [IO.Path]::GetFullPath("$repo/_scratch") -or
    (Test-Path -LiteralPath $clone) -or (Test-Path -LiteralPath $out)){throw 'Fresh owned clone and output required'}
}
function TimeLeft { if([DateTimeOffset]::UtcNow -ge $cutoff){throw 'Case cutoff reached; cleanup only'} }
function Bounds($node) {
 if($node.bounds -cnotmatch '^\[(\d+),(\d+)\]\[(\d+),(\d+)\]$'){throw 'Bounds missing'}
 $v=@(1..4 | ForEach-Object {[int]$Matches[$_]})
 if($v[0] -ge $v[2] -or $v[1] -ge $v[3]){throw 'Bounds empty'}
 return $v
}
function ParseNativeHierarchy([string]$raw,[string]$name) {
 if($raw -cnotmatch '^<\?xml' -or $raw -match '<!DOCTYPE'){throw "No valid XML document at $name"}
 [xml]$tree=$raw
 if(-not $tree.SelectNodes("/hierarchy//node[@package='$pkg']").Count){throw "PawMate window absent at $name"}
 return $tree
}
function Capture([string]$name,[switch]$png) {
 TimeLeft
 $remote="/data/local/tmp/d122-r59-c1-$name"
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
function LaunchStatus([string]$raw) {
 $lines=@($raw -split '\r?\n' | ForEach-Object {$_.Trim()})
 $states=@($lines | Where-Object {$_ -cmatch '^Status:'})
 return ($states.Count -eq 1 -and $states[0] -ceq 'Status: ok' -and
  -not @($lines | Where-Object {$_ -cmatch '^Error[: ]'}).Count)
}
function StatusBottom([string]$text,[int]$width) {
 $pattern="type=statusBars frame=\[0,0\]\[$width,(\d+)\] visible=true"
 $tops=@([regex]::Matches($text,$pattern)|ForEach-Object {[int]$_.Groups[1].Value}|Sort-Object -Unique)
 if($tops.Count -ne 1 -or $tops[0] -le 0){throw 'Unique visible status bar height required'}
 return $tops[0]
}
. "$PSScriptRoot/DiscussionContinuityOracle.ps1"

function NavTop([string]$text,[int]$width,[int]$height){
 $tops=@([regex]::Matches($text,"type=navigationBars frame=\[0,(\d+)\]\[$width,$height\] visible=true")|
   ForEach-Object {[int]$_.Groups[1].Value}|Sort-Object -Unique)
 if($tops.Count -ne 1 -or $tops[0] -le 0){throw 'Unique visible bottom navigation inset required'}
 $tops[0]
}
function TestDiscussionFixture {
 function AddNode($parent,$bounds,$label,$class='android.view.View',$enabled='true',$clickable='false',$scrollable='false'){
  $node=$tree.CreateElement('node')
  foreach($pair in @(@('package',$pkg),@('bounds',$bounds),@('content-desc',$label),@('class',$class),
    @('enabled',$enabled),@('clickable',$clickable),@('scrollable',$scrollable),@('focused','false'),@('text',''))){
    $node.SetAttribute($pair[0],$pair[1])
  }
  $null=$parent.AppendChild($node);$node
 }
 [xml]$tree='<hierarchy />';$root=$tree.DocumentElement
 $null=AddNode $root '[120,146][960,304]' 'Thảo luận ca tìm'
 $body=AddNode $root '[0,600][1080,2030]' '' 'android.widget.ScrollView' 'true' 'false' 'true'
 $wrapper=AddNode $root '[285,2040][855,2280]' 'Nội dung bình luận, tối đa 500 ký tự' 'android.widget.EditText'
 $null=AddNode $wrapper '[285,2040][855,2280]' '' 'android.widget.EditText' 'true' 'true'
 $null=AddNode $root '[5,2040][143,2280]' 'Đính kèm ảnh' 'android.widget.Button' 'true' 'true'
 $null=AddNode $root '[144,2040][284,2280]' 'Đính kèm video' 'android.widget.Button' 'true' 'true'
 $send=AddNode $root '[870,2040][1070,2280]' 'Gửi bình luận' 'android.widget.Button' 'false'
 $one=AddNode $body '[12,622][1000,1000]' "Chủ tin (Bạn), $DiscussionBody"
 $menu=AddNode $one '[850,650][998,800]' 'Tùy chọn bình luận' 'android.widget.Button' 'true' 'true'
 $null=AddNode $one '[500,805][700,966]' 'Trả lời' 'android.widget.Button' 'true' 'true'
 $two=AddNode $body '[12,1030][1000,2030]' "Người hỗ trợ 1, $DiscussionBody"
 $first=ReadDiscussion $tree 1080 2400 136 2328
 if(($first.full.Keys -join ',') -cne '0'){throw 'Accept full card, reject lower clipped card'}
 $one.SetAttribute('bounds','[12,600][1000,975]')
 $next=ReadDiscussion $tree 1080 2400 136 2328
 AssertDiscussionProgress $first $next
 try {AssertDiscussionProgress $first $first;throw 'FALSE_PASS'} catch {if($_.Exception.Message -cne 'No proven upward motion of a shared item'){throw}}
 $next.first=2
 try {AssertDiscussionProgress $first $next;throw 'FALSE_PASS'} catch {if($_.Exception.Message -cnotmatch '^Gap or reverse'){throw}}
 $send.SetAttribute('enabled','true')
 try {$null=ReadDiscussion $tree 1080 2400 136 2328;throw 'FALSE_PASS'} catch {if($_.Exception.Message -cne 'Send must stay disabled'){throw}}
 $send.SetAttribute('enabled','false');$one.SetAttribute('bounds','[12,622][1000,1000]')
 $menu.SetAttribute('bounds','[850,650][1003,1024]')
 try {$null=ReadDiscussion $tree 1080 2400 136 2328;throw 'FALSE_PASS'} catch {if($_.Exception.Message -cnotmatch '^Comment 0 action bounds'){throw}}
 Write-Output 'Fixture PASS: intact, clipped, upward movement, stationary rejection, gap rejection, Send state, and overflowing action'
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
 $result=@{id=$id;physical=@($w,$h);dp=@(LogicalViewport $w $h);apk_sha256=$build.apk.sha256;status='NOT_CAPTURED'}
 $stages=[Collections.Generic.List[string]]::new()
 try {
  Raw "$id-clock-start.txt" (A @('shell','date','+%s.%N'))
  $null=A @('shell','log','-p','i','-t','D122_R59',"BEGIN:${id}")
  $null=A @('shell','am','force-stop',$pkg)
  $launched=A @('shell','am','start','-W','-n',"$pkg/.MainActivity")
  Raw "$id-am-start.txt" $launched
  if(-not (LaunchStatus $launched)){throw 'QA launch not acknowledged'}
  $pidBefore=A @('shell','pidof',$pkg)
  if($pidBefore -cnotmatch '^\d+$'){throw 'Application PID not unique'}
  $result.app_pid=[int]$pidBefore
  $window=A @('shell','dumpsys','window','displays')
  Raw "$id-display.txt" $window
  $top=StatusBottom $window $w;$nav=NavTop $window $w $h
  $covered=[Collections.Generic.HashSet[string]]::new()
  $priorStage=$null
  for($i=0;$i -le 16;$i++){
   $checkpoint="$id-stage-$('{0:D2}' -f $i)"
   $tree=Capture $checkpoint -png
   $stages.Add($checkpoint)
   $stage=ReadDiscussion $tree $w $h $top $nav
   Save "$checkpoint-oracle" $stage
   if($i -eq 0 -and ($stage.first -ne 0 -or -not $stage.full.Contains('0'))){
    throw 'Start of sequence not visible with a complete owner card'
   }
   if($priorStage){AssertDiscussionProgress $priorStage $stage}
   foreach($key in $stage.full.Keys){$null=$covered.Add($key)}
   if($covered.Count -eq 12){
    if($stage.last -ne 11 -or -not $stage.full.Contains('9')){throw 'Final supporter not fully inside the last checkpoint'}
    if((A @('shell','pidof',$pkg)) -cne $pidBefore){throw 'Application PID changed across checkpoints'}
    $result.status='DISCUSSION_CAPTURED_REVIEW_REQUIRED'
    break
   }
   if($i -eq 16){throw "16-swipes budget exhausted; $($covered.Count) full comments"}
   $priorStage=$stage
   $x=[int]($w*0.56);$bodySpan=$stage.body[3]-$stage.body[1]
   $from=$stage.body[1]+[int]($bodySpan*0.77);$to=$stage.body[1]+[int]($bodySpan*0.28)
   $null=A @('shell','input','touchscreen','swipe',"$x","$from","$x","$to",'600')
  }
  $result.full_comments=@($DiscussionSequence|Where-Object {$covered.Contains("$_")})
  $null=A @('shell','log','-p','i','-t','D122_R59',"END:${id}")
  Raw "$id-clock-end.txt" (A @('shell','date','+%s.%N'))
 } catch {$result.first_failure=$_.Exception.Message;$result.stack=$_.ScriptStackTrace}
 finally {$result.stages=@($stages);$result.duration_ms=$sw.ElapsedMilliseconds;Save $id $result;$cases.Add($result)}
 Write-Host "$id $($result.status) $($result.first_failure)"
}

function ReplayFirstDiscussion {
 $first="$repo/output-evidence/ui-v033-v034-runtime/day-122/closure-20261118-r59"
 if((Get-Day122ConfigHash "$first/terminal.json") -cne '6fbdde1f90268c4b277d4dc14bee439d9ed95fda0017d4c1b2712673b229102f'){
  throw 'First failure terminal changed'
 }
 foreach($vp in @(@(360,800),@(390,844),@(430,932))){
  $id="ANDROID-P2-08-$($vp[0])x$($vp[1])"
  $w=$vp[0]*3;$h=$vp[1]*3
  $raw=Get-Content "$first/$id-stage-00.xml" -Raw -Encoding utf8
  $tree=ParseNativeHierarchy $raw $id
  $window=Get-Content "$first/$id-display.txt" -Raw -Encoding utf8
  $stage=ReadDiscussion $tree $w $h (StatusBottom $window $w) (NavTop $window $w $h)
  if($stage.first -ne 0 -or -not $stage.full.Contains('0')){throw "Replay rejects accepted owner layout: $id"}
 }
 Write-Output 'Native replay PASS: three original duplicate-wrapper checkpoints'
}
if($Mode -eq 'Fixture'){TestDiscussionFixture;ReplayFirstDiscussion;exit 0}

$build=Get-Content "$prior/apk.json" -Raw -Encoding utf8 | ConvertFrom-Json
$apk="$prior/instrumented.apk"
$sourceHash=Get-Day122ConfigHash $avd
if((Get-Day122ConfigHash $apk) -cne $build.apk.sha256 -or (Get-Item -LiteralPath $apk).Length -ne $build.apk.bytes -or
   (Get-Day122ConfigHash "$repo/$($build.gate.path)") -cne $build.gate.sha256 -or
   (Get-Day122ConfigHash "$repo/$($build.target.path)") -cne $build.target.sha256){throw 'QA artifact provenance mismatch'}
if((Get-Day122ConfigHash "$r58/terminal.json") -cne '537690811d75969333185c3b2893a78c4fb28373c67f6e830597dd60fc6b12d8'){
 throw 'R58-c1 previous device receipt changed'
}
$previous=Get-Content "$r58/terminal.json" -Raw -Encoding utf8|ConvertFrom-Json
if(-not $previous.cleanup.owned_stop.serial_absent -or -not $previous.cleanup.settings_restored){
 throw 'R58-c1 ownership or restore prerequisites missing'
}


foreach($pin in $build.fixture){
 if((Get-Day122ConfigHash "$repo/$($pin.path)") -cne $pin.sha256){throw 'Fixture source drift'}
}
$firstRun="$repo/output-evidence/ui-v033-v034-runtime/day-122/closure-20261118-r59"
$firstTerminal=Get-Content "$firstRun/terminal.json" -Raw -Encoding utf8|ConvertFrom-Json
$firstDispatch=Get-Content "$firstRun/dispatch.json" -Raw -Encoding utf8|ConvertFrom-Json
if(-not $firstTerminal.cleanup.owned_stop.serial_absent -or -not $firstTerminal.cleanup.owned_stop.ports_absent -or
   -not $firstTerminal.cleanup.settings_restored -or $firstTerminal.run_error -or
   $firstDispatch.runner_sha -cne (Get-Day122ConfigHash "$PSScriptRoot/Invoke-DiscussionR59.ps1") -or
   $firstDispatch.apk.sha256 -cne $build.apk.sha256){throw 'First run provenance or cleanup failed'}
TestDiscussionFixture
ReplayFirstDiscussion
AdmitDevice
$null=New-Item -ItemType Directory -Path $out -ErrorAction Stop
$deadline=[DateTimeOffset]::UtcNow.AddMinutes(12)
$cutoff=$deadline.AddMinutes(-3)
Save dispatch @{at=[DateTimeOffset]::UtcNow.ToString('o');deadline=$deadline.ToString('o');case_cutoff=$cutoff.ToString('o');apk=$build.apk;fixture=$build.fixture;clone=$clone;serial=$serial;
 max_boots=1;max_corrections=0;oracle_sha=(Get-Day122ConfigHash "$PSScriptRoot/DiscussionContinuityOracle.ps1");avd_source_hash=$sourceHash;runner_sha=(Get-Day122ConfigHash $PSCommandPath);
 scope='P2-08 canonical discussion 360/390/430; only native scrolling, no taps or cloud'}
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
  $before=$null;throw 'Device is not clean for native visual setup'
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
 foreach($viewport in @(@{dp='360x800';w=1080;h=2400},@{dp='390x844';w=1170;h=2532},@{dp='430x932';w=1290;h=2796})){
  TimeLeft
  $size="$($viewport.w)x$($viewport.h)"
  $null=A @('shell','wm','size',$size);$null=A @('shell','wm','density','480')
  $sizes=A @('shell','wm','size');$densities=A @('shell','wm','density')
  if($sizes -notmatch "(?m)^(Physical|Override) size: $size$" -or $densities -notmatch '(?m)^(Physical|Override) density: 480$'){throw 'Display size/density readback mismatch'}
  Save "display-$($viewport.dp)" @{size=$sizes;density=$densities}
  Case "ANDROID-P2-08-$($viewport.dp)" $viewport.w $viewport.h

 }
} catch {$runFailure=@{error=$_.Exception.Message;stack=$_.ScriptStackTrace}}
finally {
 if($owner){
  try {
   if($deviceStart){
    Raw 'logcat-final.txt' (A @('shell','logcat','-d','-T',"'$deviceStart'",'-v','epoch','-b','main,system,crash,events') 12000)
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
 $complete=@($cases | Where-Object {$_.status -ceq 'DISCUSSION_CAPTURED_REVIEW_REQUIRED' -and -not $_.first_failure}).Count
 Save 'terminal' @{at=[DateTimeOffset]::UtcNow.ToString('o');run_error=$runFailure;cleanup=$cleanup;cases_complete=$complete;
  scope='Native discussion visual capture only; assess actual PNG before disposition'}
}
if($runFailure -or $complete -ne 3 -or $cleanup.log_error -or $cleanup.restore_error -or $cleanup.stop_error -or
   -not $cleanup.settings_restored -or $cleanup.owned_stop.decision -cne 'PASS' -or
   -not $cleanup.original_avd_unchanged -or -not $cleanup.original_gate_unchanged){exit 1}
