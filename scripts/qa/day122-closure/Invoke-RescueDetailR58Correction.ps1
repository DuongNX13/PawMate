# Native touch only; accessibility hierarchy is observation, never an action.
param([ValidateSet('Fixture','Device')][string]$Mode='Fixture')
$ErrorActionPreference='Stop'
# PowerShell 7.5+ otherwise changes ISO owner timestamps into DateTime in the
# immutable shared bootstrap's receipt check. Compare the original strings.
$PSDefaultParameterValues=@{'ConvertFrom-Json:DateKind'='String'}
$repo=(Resolve-Path -LiteralPath "$PSScriptRoot/../../..").Path
$prior="$repo/output-evidence/ui-v033-v034-runtime/day-122/closure-20261118-r58-build-c1"
$r57="$repo/output-evidence/ui-v033-v034-runtime/day-122/closure-20261118-r57-c1"
$out="$repo/output-evidence/ui-v033-v034-runtime/day-122/closure-20261118-r58-c1"
$serial='emulator-5556';$pkg='com.pawmate.pawmate_mobile'
$sdk='C:/Users/duongnx/AppData/Local/Android/Sdk'
$adb="$sdk/platform-tools/adb.exe";$emu="$sdk/emulator/emulator.exe"
$avd='C:/Users/duongnx/.android/avd/PawMate_API_35.avd/config.ini'
$clone='D:/mp/PawMate/_scratch/d122-r58-c1-avd'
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
 $remote="/data/local/tmp/d122-r58-c1-$name"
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
$labels=[ordered]@{
 feature='Đặc điểm nhận dạng'; featureValue='Đuôi khoang vàng, đeo vòng xanh'
 location='Khu vực nhìn thấy lần cuối'; area='Q. Tân Bình'
 privacy='Vị trí đã được làm mờ trong bán kính khoảng 500 m.'
 action='Xem khu vực ước tính Q. Tân Bình trên bản đồ'
 hintTitle='Tính cách và lưu ý'; hint='Nhút nhát khi gặp người lạ; hãy tiếp cận nhẹ nhàng.'
}
function LabelNodes([xml]$tree,[string]$label){
 $tree.SelectNodes('/hierarchy//node') | Where-Object {
  if($_.package -cne $pkg){return $false}
  $lines=@(($_.GetAttribute('content-desc').Normalize() -split '\r?\n'))
  $_.GetAttribute('text').Normalize() -ceq $label -or $label -cin $lines
 }
}
function ReadMiddle([xml]$tree,[int]$w,[int]$h,[int]$top,[bool]$withHint) {
 $title=@(LabelNodes $tree 'Chi tiết tin báo')
 $cta=@(LabelNodes $tree 'Bình luận về tin báo này')
 if($title.Count -ne 1 -or $cta.Count -ne 1 -or $cta[0].clickable -cne 'true' -or $cta[0].enabled -cne 'true'){
  throw 'Wrong detail window or fixed CTA is not actionable'
 }
 $head=@(Bounds $title[0]);$footer=@(Bounds $cta[0])
 $views=@($tree.SelectNodes("/hierarchy//node[@package='$pkg'][@class='android.widget.ScrollView'][@scrollable='true']"))
 if($views.Count -ne 1){throw 'Unique native body scroll window required'}
 $view=@(Bounds $views[0])
 $bodyTop=[Math]::Max($view[1],[Math]::Max($top,$head[3]))
 $bodyBottom=$view[3]
 if($bodyBottom -ge $footer[1]){throw 'Scroll viewport overlaps footer'}
 if($footer[1] -le $bodyTop -or $footer[3] -ge $h -or $footer[3]-$footer[1] -lt 144){
  throw 'Fixed comment CTA bounds unexpected'
 }
 $controls=[ordered]@{}
 $names=@('feature','featureValue','location','area','privacy','action')
 if($withHint){$names+=@('hintTitle','hint')}
 elseif(@(LabelNodes $tree $labels.hintTitle).Count -ne 0){throw 'Unexpected hint in canonical fixture'}
 foreach($key in $names){
  $hits=@(LabelNodes $tree $labels[$key] | Where-Object {if($key -eq 'action'){$_.clickable -ceq 'true' -and $_.enabled -ceq 'true'}else{$true}})
  if($hits.Count -eq 0){return @{accepted=$false;reason="LABEL_ABSENT: $key"}}
  if($hits.Count -ne 1){throw "Ambiguous detail label: $key"}
  $b=@(Bounds $hits[0])
  if($b[0] -le 0 -or $b[2] -ge $w -or $b[1] -le $bodyTop -or $b[3] -ge $bodyBottom){
   return @{accepted=$false;reason="BODY_CLIP: $key";bounds=$b}
  }
  $controls[$key]=$b
 }
 $feature=$controls.featureValue;$location=$controls.action
 if($feature[3] -gt $location[1]){throw 'Identifying feature overlaps location action'}
 if($withHint){
  $titleGroup=$controls.hintTitle;$hintGroup=$controls.hint
  $merged=($feature -join ',') -ceq ($titleGroup -join ',') -and ($titleGroup -join ',') -ceq ($hintGroup -join ',')
  if(-not $merged -and ($feature[3] -gt $titleGroup[1] -or $hintGroup[3] -gt $location[1])){
   throw 'Behavior tile overlaps its neighboring cards'
  }
 }
 return @{accepted=$true;controls=$controls;footer=$footer;body_top=$bodyTop;body_bottom=$bodyBottom;status_bottom=$top;with_hint=$withHint}
}
function TestMiddleFixture {
 function FixtureNode($parent,[string]$value,[string]$bounds,[bool]$action=$false){
  $element=$tree.CreateElement('node');$element.SetAttribute('content-desc',$value)
  $element.SetAttribute('bounds',$bounds);$element.SetAttribute('package',$pkg)
  $element.SetAttribute('enabled','true');$element.SetAttribute('clickable',$action.ToString().ToLowerInvariant())
  $null=$parent.AppendChild($element)
  $element
 }
 [xml]$tree='<hierarchy />'
 $root=$tree.DocumentElement
 $null=FixtureNode $root 'Chi tiết tin báo' '[300,80][800,230]'
 $null=FixtureNode $root 'Bình luận về tin báo này' '[48,2181][1032,2335]' $true
 $scroll=FixtureNode $root '' '[0,311][1080,2130]'
 $scroll.SetAttribute('class','android.widget.ScrollView');$scroll.SetAttribute('scrollable','true')
 $null=FixtureNode $root $labels.feature '[120,450][850,513]'
 $feature=FixtureNode $root $labels.featureValue '[120,535][850,607]'
 $merge=(@($labels.action,$labels.location,$labels.area,$labels.privacy) -join [Environment]::NewLine)
 $location=FixtureNode $root $merge '[48,1050][1032,1631]' $true
 if(-not (ReadMiddle $tree 1080 2400 78 $false).accepted){throw 'Canonical fixture rejected'}
 $hintTitle=FixtureNode $root $labels.hintTitle '[120,700][860,785]'
 $hint=FixtureNode $root $labels.hint '[120,806][870,993]'
 if(-not (ReadMiddle $tree 1080 2400 78 $true).accepted){throw 'Hint variant rejected'}
 try{$null=ReadMiddle $tree 1080 2400 78 $false;throw 'FALSE_PASS'}
 catch{if($_.Exception.Message -cne 'Unexpected hint in canonical fixture'){throw}}
 $hint.SetAttribute('bounds','[120,810][870,1140]')
 try{$null=ReadMiddle $tree 1080 2400 78 $true;throw 'FALSE_PASS'}
 catch{if($_.Exception.Message -cne 'Behavior tile overlaps its neighboring cards'){throw}}
 $null=$root.RemoveChild($hintTitle);$null=$root.RemoveChild($hint)
 $location.SetAttribute('bounds','[48,1810][1032,2130]')
 if((ReadMiddle $tree 1080 2400 78 $false).reason -cnotmatch '^BODY_CLIP:'){throw 'Covered location accepted'}
 $location.SetAttribute('bounds','[48,1050][1032,1631]')
 $location.SetAttribute('package','wrong.window')
 if((ReadMiddle $tree 1080 2400 78 $false).reason -cne 'LABEL_ABSENT: location'){throw 'Wrong window accepted'}
 $location.SetAttribute('package',$pkg)
 $feature.SetAttribute('bounds','[120,215][850,275]')
 if((ReadMiddle $tree 1080 2400 78 $false).reason -cne 'BODY_CLIP: featureValue'){throw 'Header clipping accepted'}
 $first="$repo/output-evidence/ui-v033-v034-runtime/day-122/closure-20261118-r58"
 foreach($id in 'ANDROID-P2-04-360x800','SUPPLEMENTAL-P2-04-HINT-360x800'){
  [xml]$initial=Get-Content "$first/$id-stage-1.xml" -Raw -Encoding UTF8
  if((ReadMiddle $initial 1080 2400 136 ($id.StartsWith('SUPPLEMENTAL'))).reason -cne 'BODY_CLIP: location'){
   throw "Original clipped capture incorrectly intercepted: $id"
  }
 }
 Write-Output 'Fixture PASS: two positive variants, five independent rejections, two native clipped replays'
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
function Case([string]$id,[int]$w,[int]$h,[bool]$withHint=$false) {
 $sw=[Diagnostics.Stopwatch]::StartNew()
 $result=@{id=$id;physical=@($w,$h);dp=@(LogicalViewport $w $h);apk_sha256=$build.apk.sha256;status='NOT_CAPTURED';with_hint=$withHint}
 try {
  Raw "$id-clock-start.txt" (A @('shell','date','+%s.%N'))
  $null=A @('shell','log','-p','i','-t','D122_R58',"BEGIN:${id}")
  $null=A @('shell','am','force-stop',$pkg)
  $launched=A @('shell','am','start','-W','-n',"$pkg/.MainActivity")
  Raw "$id-am-start.txt" $launched
  if(-not (LaunchStatus $launched)){throw 'QA launch not acknowledged'}
  $menu=Capture "$id-launcher"
  $entry=if($withHint){'QA P2-04 có lưu ý'}else{'QA P2-04 chuẩn'}
  $bounds=@(Bounds (Clickable $menu $entry))
  $menuX=[int](($bounds[0]+$bounds[2])/2);$menuY=[int](($bounds[1]+$bounds[3])/2)
  $null=A @('shell','input','touchscreen','tap',"$menuX","$menuY")
  $pidBefore=A @('shell','pidof',$pkg)
  if($pidBefore -cnotmatch '^\d+$'){throw 'Application PID not unique'}
  $result.app_pid=[int]$pidBefore
  $window=A @('shell','dumpsys','window','displays')
  Raw "$id-display.txt" $window
  $top=StatusBottom $window $w
  for($i=0;$i -le 4;$i++){
   $checkpoint="$id-stage-$i"
   $tree=Capture $checkpoint -png
   $middle=ReadMiddle $tree $w $h $top $withHint
   Save "$checkpoint-oracle" $middle
   if($middle.accepted){
    if((A @('shell','pidof',$pkg)) -cne $pidBefore){throw 'Application PID changed across checkpoint'}
    $result.status='MIDDLE_CAPTURED_REVIEW_REQUIRED'
    $result.middle=$checkpoint
    break
   }
   if($i -eq 4){throw 'Full middle detail not captured within four swipes'}
   $x=[int]($w/2);$from=[int]($h*0.67);$to=[int]($h*0.47)
   $null=A @('shell','input','touchscreen','swipe',"$x","$from","$x","$to",'450')
  }
  $null=A @('shell','log','-p','i','-t','D122_R58',"END:${id}")
  Raw "$id-clock-end.txt" (A @('shell','date','+%s.%N'))
 } catch {$result.first_failure=$_.Exception.Message;$result.stack=$_.ScriptStackTrace}
 finally {$result.duration_ms=$sw.ElapsedMilliseconds;Save $id $result;$cases.Add($result)}
 Write-Host "$id $($result.status) $($result.first_failure)"
}

if($Mode -eq 'Fixture'){TestMiddleFixture;exit 0}
$build=Get-Content "$prior/apk.json" -Raw -Encoding utf8 | ConvertFrom-Json
$apk="$prior/instrumented.apk"
$sourceHash=Get-Day122ConfigHash $avd
if((Get-Day122ConfigHash $apk) -cne $build.apk.sha256 -or (Get-Item -LiteralPath $apk).Length -ne $build.apk.bytes -or
   (Get-Day122ConfigHash "$repo/$($build.gate.path)") -cne $build.gate.sha256 -or
   (Get-Day122ConfigHash "$repo/$($build.target.path)") -cne $build.target.sha256){throw 'QA artifact provenance mismatch'}
if((Get-Day122ConfigHash "$r57/terminal.json") -cne '505d85ca6b735fadb91ea23e92a23f5ad125125acf7c89a7b3441e237192b78f'){
 throw 'R57-c1 previous device receipt changed'
}
$previous=Get-Content "$r57/terminal.json" -Raw -Encoding utf8|ConvertFrom-Json
if(-not $previous.cleanup.owned_stop.serial_absent -or -not $previous.cleanup.settings_restored){
 throw 'R57-c1 ownership or restore prerequisites missing'
}


foreach($pin in $build.fixture){
 if((Get-Day122ConfigHash "$repo/$($pin.path)") -cne $pin.sha256){throw 'Fixture source drift'}
}
$first="$repo/output-evidence/ui-v033-v034-runtime/day-122/closure-20261118-r58"
$firstTerminal=Get-Content "$first/terminal.json" -Raw -Encoding utf8|ConvertFrom-Json
if(-not $firstTerminal.cleanup.owned_stop.serial_absent -or -not $firstTerminal.cleanup.owned_stop.ports_absent -or
   -not $firstTerminal.cleanup.settings_restored -or $firstTerminal.run_error){throw 'First run ownership/cleanup failure; no correction'}
$firstDispatch=Get-Content "$first/dispatch.json" -Raw -Encoding utf8|ConvertFrom-Json
if($firstDispatch.runner_sha -cne (Get-Day122ConfigHash "$PSScriptRoot/Invoke-RescueDetailR58.ps1") -or
   $firstDispatch.apk.sha256 -cne $build.apk.sha256){throw 'First run provenance no longer matches'}
TestMiddleFixture
AdmitDevice
$null=New-Item -ItemType Directory -Path $out -ErrorAction Stop
$deadline=[DateTimeOffset]::UtcNow.AddMinutes(12)
$cutoff=$deadline.AddMinutes(-3)
Save dispatch @{at=[DateTimeOffset]::UtcNow.ToString('o');deadline=$deadline.ToString('o');case_cutoff=$cutoff.ToString('o');apk=$build.apk;fixture=$build.fixture;clone=$clone;serial=$serial;
 max_boots=1;max_corrections=0;avd_source_hash=$sourceHash;runner_sha=(Get-Day122ConfigHash $PSCommandPath);
 scope='P2-04 canonical 360/390/430 and independent synthetic hint at 360; QA launcher then scrolling, no production CTA tap'}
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
  Case "ANDROID-P2-04-$($viewport.dp)" $viewport.w $viewport.h
  if($viewport.dp -eq '360x800'){Case 'SUPPLEMENTAL-P2-04-HINT-360x800' $viewport.w $viewport.h $true}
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
 $complete=@($cases | Where-Object {$_.status -ceq 'MIDDLE_CAPTURED_REVIEW_REQUIRED' -and -not $_.first_failure}).Count
 Save 'terminal' @{at=[DateTimeOffset]::UtcNow.ToString('o');run_error=$runFailure;cleanup=$cleanup;cases_complete=$complete;
  scope='Native middle visual capture only; assess actual PNG before disposition'}
}
if($runFailure -or $complete -ne 4 -or $cleanup.log_error -or $cleanup.restore_error -or $cleanup.stop_error -or
   -not $cleanup.settings_restored -or $cleanup.owned_stop.decision -cne 'PASS' -or
   -not $cleanup.original_avd_unchanged -or -not $cleanup.original_gate_unchanged){exit 1}
