# Native touch only; accessibility hierarchy is observation, never an action.
param([ValidateSet('Fixture','Device','MapCorrection')][string]$Mode='Fixture')
$ErrorActionPreference='Stop'
# PowerShell 7.5+ otherwise changes ISO owner timestamps into DateTime in the
# immutable shared bootstrap's receipt check. Compare the original strings.
$PSDefaultParameterValues=@{'ConvertFrom-Json:DateKind'='String'}
$repo=(Resolve-Path -LiteralPath "$PSScriptRoot/../../..").Path
$prior="$repo/output-evidence/ui-v033-v034-runtime/day-122/closure-20261118-r57-build-c1"
$r56="$repo/output-evidence/ui-v033-v034-runtime/day-122/closure-20261118-r56-c1"
$originalRun="$repo/output-evidence/ui-v033-v034-runtime/day-122/closure-20261118-r57"
$correcting=$Mode -eq 'MapCorrection'
$out=if($correcting){"$originalRun-c1"}else{$originalRun}
$serial='emulator-5556';$pkg='com.pawmate.pawmate_mobile'
$sdk='C:/Users/duongnx/AppData/Local/Android/Sdk'
$adb="$sdk/platform-tools/adb.exe";$emu="$sdk/emulator/emulator.exe"
$avd='C:/Users/duongnx/.android/avd/PawMate_API_35.avd/config.ini'
$clone=if($correcting){'D:/mp/PawMate/_scratch/d122-r57-c1-avd'}else{'D:/mp/PawMate/_scratch/d122-r57-avd'}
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
if($Mode -ne 'Fixture'){
$build=Get-Content "$prior/apk.json" -Raw -Encoding utf8 | ConvertFrom-Json
$apk="$prior/instrumented.apk"
$sourceHash=Get-Day122ConfigHash $avd
if((Get-Day122ConfigHash $apk) -cne $build.apk.sha256 -or (Get-Item -LiteralPath $apk).Length -ne $build.apk.bytes -or
   (Get-Day122ConfigHash "$repo/$($build.gate.path)") -cne $build.gate.sha256 -or
   (Get-Day122ConfigHash "$repo/$($build.target.path)") -cne $build.target.sha256){throw 'QA artifact provenance mismatch'}
foreach($fixture in $build.fixture){
 if((Get-Day122ConfigHash "$repo/$($fixture.path)") -cne $fixture.sha256){throw 'Canonical fixture hash mismatch'}
}
if((Get-Day122ConfigHash "$r56/terminal.json") -cne '78c065a532a37e30c6c31f04f5c527e78c88bf86ee89f01dc8892d1cbffe761e'){
 throw 'R56-c1 previous device receipt changed'
}
$previous=Get-Content "$r56/terminal.json" -Raw -Encoding utf8|ConvertFrom-Json
if(-not $previous.cleanup.owned_stop.serial_absent -or -not $previous.cleanup.settings_restored){
 throw 'R56-c1 ownership or restore prerequisites missing'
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
function Nodes([xml]$tree,[string]$label) {
 $tree.SelectNodes('/hierarchy//node') | Where-Object {
  $_.package -ceq $pkg -and ($_.GetAttribute('text').Normalize() -ceq $label -or $_.GetAttribute('content-desc').Normalize() -ceq $label)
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
 $remote="/data/local/tmp/d122-r57-$name"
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
function NamedBounds([System.Xml.XmlNode]$root,[string]$label,[switch]$optional,[switch]$quick,[switch]$control) {
 $labels=@($label)
 if($quick){$labels=@("Soạn nhanh: $label", "Soạn nhanh: $label`n$label")}
 $hits=@($root.SelectNodes('.//node')|Where-Object{
  $_.package -ceq $pkg -and ($_.GetAttribute('text').Normalize() -cin $labels -or
   $_.GetAttribute('content-desc').Normalize() -cin $labels)
 })
 if(-not $hits.Count -and $optional){return}
 if($hits.Count -ne 1){throw "Expected one PawMate node for '$label'; found $($hits.Count)"}
 if($control -and $hits[0].enabled -cne 'true'){throw "Control is disabled: $label"}
 Bounds $hits[0]
}
function ReadStrip([xml]$tree,[int]$w,[int]$h,[int]$top,[bool]$map,[switch]$end) {
 $controls=[ordered]@{}
 $root=$tree
 if($map){
  $maps=@(Nodes $tree 'Bộ lọc bản đồ: Tất cả trạng thái, mọi loài, Mọi thời điểm')
  if($maps.Count -ne 1){throw 'Map filter container identity is not unique'}
  $root=$maps[0]
  $fixed=@(Bounds $root)
  $anchors=@('Chưa thấy','Đã thấy','Chó','Mèo')
  $targets=@('24 giờ','7 ngày')
  $edges=@($fixed[0],$fixed[2]);$band=@($fixed[1],$fixed[3])
  if($fixed[1] -le $top -or $fixed[3] -ge $h){throw 'Rescue strip outside viewport'}
 }else{
  $fixed=@(NamedBounds $tree 'Đính kèm ảnh hoặc video')
  $anchors=@('Đặt lịch hẹn','Hỏi về tính cách')
  $targets=@('Thủ tục nhận nuôi')
  $edges=@(0,$w);$band=@(($fixed[1]-216),$fixed[1])
  if($band[0] -le $top -or $fixed[3] -ge $h){throw 'Composer outside viewport'}
 }
 foreach($name in ($anchors+$targets)){
  $b=@(NamedBounds $root $name -optional -quick:(-not $map) -control)
  if($b.Count -eq 0){continue}
  if($b[1] -lt $band[0] -or $b[3] -gt $band[1] -or ($b[3]-$b[1]) -lt 144){
   throw "Control outside strip or below 48dp: $name"
  }
  $controls[$name]=$b
 }
 $full=$true;$last=-1
 foreach($name in $targets){
  if(-not $controls.Contains($name)){$full=$false;continue}
  $b=$controls[$name]
  # Equality at the map viewport end is expected (no trailing gap).
  # A screenshot at this checkpoint is mandatory to exclude horizontal crop.
  if($b[0] -lt $edges[0] -or $b[2] -gt $edges[1] -or $b[0] -le $last){$full=$false}
  $last=$b[2]
 }
 if($end -and -not $full){throw 'Final strip target incomplete or wrong order'}
 if($controls.Count -eq 0){throw 'No controls in the expected strip'}
 return @{fixed=$fixed;controls=$controls;full_native_bounds=$full;requires_png_review=$true}
}
function AssertHorizontalMotion($pre,$post) {
 if(($pre.fixed -join ',') -cne ($post.fixed -join ',')){throw 'Header or composer moved'}
 foreach($name in $pre.controls.Keys){
  if($post.controls.Contains($name)){
   $a=$pre.controls[$name];$b=$post.controls[$name]
   if($a[0] -gt $b[0] -and $a[1] -eq $b[1]){return $name}
  }
 }
 throw 'No matched anchor proves horizontal motion'
}
function TestStripFixture {
 function MapTree([int]$delta=0,[int]$right=1044,[string]$targetPkg=$pkg){
  [xml]"<hierarchy><node package='$pkg' text='Bộ lọc bản đồ: Tất cả trạng thái, mọi loài, Mọi thời điểm' bounds='[36,361][1044,505]'><node package='$pkg' enabled='true' text='Mèo' bounds='[$(510+$delta),361][$(670+$delta),505]'/><node package='$pkg' enabled='true' text='24 giờ' bounds='[704,361][860,505]'/><node package='$targetPkg' enabled='true' text='7 ngày' bounds='[884,361][$right,505]'/></node><node package='$pkg' enabled='true' text='Mèo' bounds='[110,900][150,967]'/><node package='$pkg' enabled='true' text='7 ngày' bounds='[700,900][850,998]'/></hierarchy>"
 }
 $good=ReadStrip (MapTree) 1080 2400 90 $true -end
 if(-not $good.full_native_bounds){throw 'Positive map fixture rejected'}
 $pre=ReadStrip (MapTree -delta 25) 1080 2400 90 $true
 if((AssertHorizontalMotion $pre $good) -cne 'Mèo'){throw 'Motion fixture rejected'}
 $chat=[xml]"<hierarchy><node package='$pkg' text='Đính kèm ảnh hoặc video' bounds='[30,2130][174,2274]'/><node package='$pkg' enabled='true' text='Soạn nhanh: Thủ tục nhận nuôi' bounds='[600,1940][1030,2084]'/></hierarchy>"
 $r=ReadStrip $chat 1080 2400 90 $false -end
 if(-not $r.full_native_bounds){throw 'Positive chat fixture rejected'}
 $negative=@(
  {ReadStrip (MapTree -right 1053) 1080 2400 90 $true -end},
  {ReadStrip (MapTree -targetPkg 'qa.other') 1080 2400 90 $true -end},
  {ReadStrip $chat 1080 2400 90 $true -end},
  {AssertHorizontalMotion $good $good}
 )
 foreach($check in $negative){
  $rejected=$false
  try{$null=& $check}catch{$rejected=$true}
  if(-not $rejected){throw 'Negative strip fixture accepted'}
 }
 Write-Output 'Fixture PASS: map, chat, motion and four rejected negative scenarios.'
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
 try {
  Raw "$id-clock-start.txt" (A @('shell','date','+%s.%N'))
  $null=A @('shell','log','-p','i','-t','D122_R57',"BEGIN:${id}")
  $null=A @('shell','am','force-stop',$pkg)
  $launched=A @('shell','am','start','-W','-n',"$pkg/.MainActivity")
  Raw "$id-am-start.txt" $launched
  if(-not (LaunchStatus $launched)){throw 'QA launch not acknowledged'}
  $pidBefore=A @('shell','pidof',$pkg)
  if($pidBefore -cnotmatch '^\d+$'){throw 'Application PID not unique'}
  $result.app_pid=[int]$pidBefore
  $window=A @('shell','dumpsys','window','displays')
  Raw "$id-display.txt" $window
  $top=StatusBottom $window $w
  $map=$id -cmatch '-P2-05-'
  $launchTree=Capture "$id-launcher"
  $control=if($map){'QA_OPEN_RESCUE_MAP'}else{'QA_OPEN_ADOPTION_CHAT'}
  $b=@(Bounds (Clickable $launchTree $control))
  if($b[0] -le 0 -or $b[2] -ge $w -or $b[1] -le $top -or $b[3] -ge $h){throw 'Launcher control outside display'}
  $x=[int](($b[0]+$b[2])/2);$y=[int](($b[1]+$b[3])/2)
  $null=A @('shell','input','touchscreen','tap',"$x","$y")
  $pre=ReadStrip (Capture "$id-before" -png) $w $h $top $map
  Save "$id-before-oracle" $pre
  $segments=@($pre.controls.Values)
  $y=[int](($segments[0][1]+$segments[0][3])/2)
  $x0=[int]($w*0.83);$x1=[int]($w*0.15)
  if($x0 -le $x1+100 -or $x0 -ge $w -or $y -le $top -or $y -ge $h){throw 'Invalid strip-bound gesture'}
  Save "$id-swipe" @{start=@($x0,$y);end=@($x1,$y);duration_ms=450}
  $null=A @('shell','input','touchscreen','swipe',"$x0","$y","$x1","$y",'450')
  $after=ReadStrip (Capture "$id-after" -png) $w $h $top $map -end
  Save "$id-after-oracle" $after
  $result.motion_anchor=AssertHorizontalMotion $pre $after
  if((A @('shell','pidof',$pkg)) -cne $pidBefore){throw 'Application PID changed across checkpoint'}
  $result.status='STRIP_CAPTURED_REVIEW_REQUIRED'
  $null=A @('shell','log','-p','i','-t','D122_R57',"END:${id}")
  Raw "$id-clock-end.txt" (A @('shell','date','+%s.%N'))
 } catch {$result.first_failure=$_.Exception.Message;$result.stack=$_.ScriptStackTrace}
 finally {$result.duration_ms=$sw.ElapsedMilliseconds;Save $id $result;$cases.Add($result)}
 Write-Host "$id $($result.status) $($result.first_failure)"
}

if($Mode -eq 'Fixture'){TestStripFixture;exit 0}
if($correcting){
 $first="$originalRun/ANDROID-P2-05-360x800-before.xml"
 if((Get-Day122ConfigHash $first) -cne '2d5c40019c1b155f51d3718a57a92247362a81213afecb94b533108e8a296d7b' -or
    (Get-Day122ConfigHash "$originalRun/terminal.json") -cne 'db0571dd6de6197ea40338edbd3aa6c7c19fd847ac57d92fd2f7388df308b30c'){
  throw 'First run provenance changed'
 }
 $firstRun=Get-Content "$originalRun/terminal.json" -Raw | ConvertFrom-Json
 if($firstRun.cases_complete -ne 2 -or -not $firstRun.cleanup.settings_restored -or
    $firstRun.cleanup.owned_stop.decision -cne 'PASS'){throw 'First run cleanup not proven'}
 $replay=ReadStrip (ParseNativeHierarchy (Get-Content $first -Raw -Encoding utf8) 'R57 replay') 1080 2400 72 $true
 if(-not ($replay.controls.Contains('Chưa thấy')) -or $replay.full_native_bounds){throw 'Map fixture replay did not isolate filters'}
}

AdmitDevice
$null=New-Item -ItemType Directory -Path $out -ErrorAction Stop
$deadline=[DateTimeOffset]::UtcNow.AddMinutes(12)
$cutoff=$deadline.AddMinutes(-3)
Save dispatch @{at=[DateTimeOffset]::UtcNow.ToString('o');deadline=$deadline.ToString('o');case_cutoff=$cutoff.ToString('o');apk=$build.apk;fixture=$build.fixture;clone=$clone;serial=$serial;
 max_boots=1;max_corrections=0;avd_source_hash=$sourceHash;runner_sha=(Get-Day122ConfigHash $PSCommandPath);
 scope='P2-05 Rescue Map 360/390/430 and P2-12 adoption chat 360/390; QA entry tap and native horizontal swipe only'}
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
  $before=$null;throw 'Device is not clean for horizontal visual setup'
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
 $viewports=@(@{dp='360x800';w=1080;h=2400},@{dp='390x844';w=1170;h=2532},@{dp='430x932';w=1290;h=2796})
 foreach($viewport in $viewports){
  TimeLeft
  $size="$($viewport.w)x$($viewport.h)"
  $null=A @('shell','wm','size',$size);$null=A @('shell','wm','density','480')
  $sizes=A @('shell','wm','size');$densities=A @('shell','wm','density')
  if($sizes -notmatch "(?m)^(Physical|Override) size: $size$" -or $densities -notmatch '(?m)^(Physical|Override) density: 480$'){throw 'Display size/density readback mismatch'}
  Save "display-$($viewport.dp)" @{size=$sizes;density=$densities}
  Case "ANDROID-P2-05-$($viewport.dp)" $viewport.w $viewport.h
  if(-not $correcting -and $viewport.dp -ne '430x932'){Case "ANDROID-P2-12-$($viewport.dp)" $viewport.w $viewport.h}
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
 $complete=@($cases | Where-Object {$_.status -ceq 'STRIP_CAPTURED_REVIEW_REQUIRED' -and -not $_.first_failure}).Count
 Save 'terminal' @{at=[DateTimeOffset]::UtcNow.ToString('o');run_error=$runFailure;cleanup=$cleanup;cases_complete=$complete;
  scope='Native horizontal visual capture only; assess actual PNG before disposition'}
}
$expected=if($correcting){3}else{5}
if($runFailure -or $complete -ne $expected -or $cleanup.log_error -or $cleanup.restore_error -or $cleanup.stop_error -or
   -not $cleanup.settings_restored -or $cleanup.owned_stop.decision -cne 'PASS' -or
   -not $cleanup.original_avd_unchanged -or -not $cleanup.original_gate_unchanged){exit 1}
