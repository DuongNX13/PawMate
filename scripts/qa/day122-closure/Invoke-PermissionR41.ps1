# Requires PowerShell 7 for Unicode source and ProcessStartInfo.ArgumentList.
$ErrorActionPreference='Stop'
$repo=(Resolve-Path -LiteralPath "$PSScriptRoot/../../..").Path
$base="$repo/output-evidence/ui-v033-v034-runtime/day-122"
$out="$base/closure-20261111-r41"
$adb='C:/Users/duongnx/AppData/Local/Android/Sdk/platform-tools/adb.exe'
$emu='C:/Users/duongnx/AppData/Local/Android/Sdk/emulator/emulator.exe'
$avd='C:/Users/duongnx/.android/avd/PawMate_API_35.avd/config.ini'
$cloneHome='D:/mp/PawMate/_scratch/d122-r41-avd'
$cloneData="$cloneHome/PawMate_API_35.avd"
$serial='emulator-5556';$pkg='com.pawmate.pawmate_mobile'
. "$PSScriptRoot/DeviceBootstrap.ps1"
. "$PSScriptRoot/PermissionHostR41.ps1"
. "$PSScriptRoot/PermissionNetworkReadiness.ps1"
. "$PSScriptRoot/PermissionControllerLocator.ps1"
. "$PSScriptRoot/PermissionRestoreReadiness.ps1"
. "$PSScriptRoot/PermissionDialogReadiness.ps1"
. "$PSScriptRoot/ForegroundPermissionGrant.ps1"
. "$PSScriptRoot/PermissionRestoreSample.ps1"
function ReadJson($name) { Read-Day122PermissionJson "$out/$name.json" }
function Save($name,$data) { Write-Day122PermissionJson "$out/$name.json" $data }
function SaveText($name,$content) {
 $f=[IO.File]::Open("$out/$name",[IO.FileMode]::CreateNew);try {$bytes=[Text.Encoding]::UTF8.GetBytes($content);$f.Write($bytes)}finally{$f.Dispose()}
}
$contract=ReadJson contract;$apk=Read-Day122PermissionJson "$base/closure-20261110-r28/apk.json"
$previousRun="$base/closure-20261111-r40"
$prior=Read-Day122PermissionJson "$previousRun/contract.json"
$diagnostic="$base/diagnostic-20261110-r30-permission-baseline"
$observed=Read-Day122PermissionJson "$diagnostic/baseline.json"
$deadline=[DateTimeOffset]$contract.deadline
$reserve=[int]$contract.cleanup_reserve_minutes
if($contract.case_id -cne 'D122-PERM-01' -or $contract.max_boots -ne 1 -or $contract.max_entries -ne 1 -or $contract.talkback -or
 $contract.deadline -cne $prior.deadline -or $contract.started_at -cne $prior.started_at -or $prior.case_id -cne 'D122-PERM-01' -or
 $contract.depends_on -cne 'R40' -or $reserve -ne 5 -or
 ($deadline - [DateTimeOffset]$contract.started_at).TotalMinutes -ne 12 -or
 [DateTimeOffset]$contract.started_at -gt [DateTimeOffset]::UtcNow -or
 (Test-Path "$out/dispatch.json") -or
 $deadline.AddMinutes(-$reserve) -le [DateTimeOffset]::UtcNow -or (Test-Path "$out/manifest.json") -or
 (Read-Day122PermissionJson "$previousRun/owned-stop.json").decision -cne 'PASS' -or
 (Read-Day122PermissionJson "$out/correction-regression.json").result -cne 'RED_1_GREEN_0' -or
 (Read-Day122PermissionJson "$diagnostic/owned-stop.json").decision -cne 'PASS' -or
 ($observed.r29_failed_predicates -join ',') -cne 'preinstalled_app' -or
 $contract.diagnostic_sha256 -cne (Get-Day122ConfigHash "$diagnostic/baseline.json")){throw 'R41 contract not executable'}
foreach($pin in @($contract.runner_sources)+@($contract.r40_publication,$contract.r39_publication,$contract.r37_publication,$contract.original_gate,$contract.launcher)){
 $file=Join-Path $repo $pin.path
 if((Get-Item -LiteralPath $file).Length -ne $pin.bytes -or (Get-Day122ConfigHash $file) -cne $pin.sha256){throw "Source or receipt drift: $($pin.path)"}
}
$apkFile="$base/closure-20261110-r28/permission-qa.apk"
if((Get-Day122ConfigHash $apkFile) -ne $apk.apk.sha256 -or (Get-Item $apkFile).Length -ne $apk.apk.bytes -or
 (Get-Day122ConfigHash $avd) -ne $contract.avd.sha256){throw 'APK or AVD drift'}
$journal=[Collections.Generic.List[object]]::new();$checkpoints=[Collections.Generic.List[object]]::new();$seq=0
function InvokeAdb([string[]]$argv,[int]$timeoutMs=12000,[switch]$allowFailure) {
 $p=[Diagnostics.Process]::new();$p.StartInfo.FileName=$adb
 $p.StartInfo.UseShellExecute=$false;$p.StartInfo.CreateNoWindow=$true
 $p.StartInfo.RedirectStandardOutput=$true;$p.StartInfo.RedirectStandardError=$true
 $p.StartInfo.StandardOutputEncoding=[Text.Encoding]::UTF8;$p.StartInfo.StandardErrorEncoding=[Text.Encoding]::UTF8
 foreach($a in $argv){$p.StartInfo.ArgumentList.Add($a)}
 $start=[DateTimeOffset]::UtcNow;$code=$null;$stdout='';$stderr=''
 try {
  $null=$p.Start();$ot=$p.StandardOutput.ReadToEndAsync();$et=$p.StandardError.ReadToEndAsync()
  if(-not $p.WaitForExit($timeoutMs)){$p.Kill();$null=$p.WaitForExit(1500);throw 'ADB command timeout'}
  $code=$p.ExitCode;$stdout=$ot.GetAwaiter().GetResult().Trim();$stderr=$et.GetAwaiter().GetResult().Trim()
  if($code -ne 0 -and -not $allowFailure){throw "ADB exit $code : $stderr"}
  return [pscustomobject]@{stdout=$stdout;stderr=$stderr;code=$code}
 } finally {
  $journal.Add(@{args=$argv;started_at=$start.ToString('o');finished_at=[DateTimeOffset]::UtcNow.ToString('o');exit_code=$code;stderr=$stderr})
  $p.Dispose()
 }
}
function A([string[]]$argsList,[int]$timeout=12000) { (InvokeAdb (@('-s',$serial)+$argsList) $timeout).stdout }
function AssertTime { if([DateTimeOffset]::UtcNow -ge $deadline.AddMinutes(-$reserve)){throw 'Cleanup reserve reached'} }
function Snapshot([string]$name) {
 AssertTime
 $script:seq++
 $watch=[Diagnostics.Stopwatch]::StartNew();$capture=$null
 for($attempt=0;$attempt -lt 3;$attempt++){
  AssertTime
  $remote="/data/local/tmp/d122-r41-$script:seq-$attempt"
  $dump=InvokeAdb @('-s',$serial,'shell','uiautomator','dump',"$remote.xml") 12000
  Save "$name.uiautomator-$attempt" @{code=$dump.code;stdout=$dump.stdout;stderr=$dump.stderr;elapsed_ms=$watch.ElapsedMilliseconds}
  if(-not (Test-Day122SnapshotRootPending $dump.code $dump.stderr)){
   if($dump.stderr -match '\bERROR:'){throw "Unexpected Android capture failure at ${name}: $($dump.stderr)"}
   $capture=$remote;break
  }
  if($watch.Elapsed.TotalSeconds -ge 12){break}
  Start-Sleep -Milliseconds 350
 }
 if(-not $capture){throw "Android accessibility root never ready at $name; no action repeated"}
 # AOSP's diagnostic text can be misspelled; require actual current XML content.
 $raw=A @('shell','cat',"$remote.xml")
 $xml=Read-Day122PermissionHierarchy $raw
 SaveText "$name.xml" $raw
 $null=A @('shell','screencap','-p',"$remote.png")
 $null=A @('pull',"$remote.png","$out/$name.png")
 $null=A @('shell','rm',"$remote.xml","$remote.png")
 $file=Get-Item -LiteralPath "$out/$name.png"
 if($file.Length -lt 1024){throw 'Empty screenshot'}
 $checkpoints.Add(@{name=$name;at=[DateTimeOffset]::UtcNow.ToString('o');packages=@($xml.SelectNodes('//node')|ForEach-Object {$_.package}|Sort-Object -Unique);bytes=$file.Length})
 return $xml
}
function Nodes([xml]$tree,[string]$label,[string]$package=$pkg) {
 $tree.SelectNodes('//node') | Where-Object { $_.package -ceq $package -and ($_.text -ceq $label -or $_.'content-desc' -ceq $label) }
}
function Unique([object[]]$nodes,[string]$description) {
 if($nodes.Count -ne 1){throw "Expected exactly one $description, found $($nodes.Count)"};return $nodes[0]
}
function Tap($node) {
 if($node.enabled -ne 'true' -or $node.bounds -notmatch '^\[(\d+),(\d+)\]\[(\d+),(\d+)\]$'){throw 'Invalid/disabled node'}
 $x=[int]( ([int]$Matches[1]+[int]$Matches[3])/2 );$y=[int]( ([int]$Matches[2]+[int]$Matches[4])/2 )
 if($x -le 0 -or $y -le 0 -or $x -ge $script:width -or $y -ge $script:height){throw 'Target bounds outside display'}
 $null=A @('shell','input','tap',"$x","$y")
}
function Scroll([int]$from,[int]$to) {
 $x=[int]($script:width*.93);$y0=[int]($script:height*$from/100);$y1=[int]($script:height*$to/100)
 $null=A @('shell','input','swipe',"$x","$y0","$x","$y1",'420')
}
function FindVisible([xml]$tree,[string]$label,[string]$stage,[int]$maxScroll=3) {
 for($i=0;$i -le $maxScroll;$i++){
  $nodes=@(Nodes $tree $label)
  if($nodes.Count){return Unique $nodes $label}
  if($i -lt $maxScroll){Scroll 82 52;$tree=Snapshot "$stage-scroll-$i"}
 }
 throw "No visible $label after bounded scroll"
}
function ManualFields([xml]$tree) {
 # UiAutomator may omit Flutter's native hint from XML. Require all three
 # visible, vertically disjoint inputs in the production form order, and
 # cross-check the label when present. The paired PNG must confirm the labels.
 $fields=@($tree.SelectNodes('//node')|Where-Object {$_.package -ceq $pkg -and $_.class -eq 'android.widget.EditText' -and $_.enabled -eq 'true'})
 if($fields.Count -ne 3){return}
 $previous=-1
 for($i=0;$i -lt 3;$i++) {
  $field=$fields[$i]
  if($field.bounds -notmatch '^\[(\d+),(\d+)\]\[(\d+),(\d+)\]$' -or [int]$Matches[2] -lt $previous -or [int]$Matches[4] -le [int]$Matches[2]){throw 'Manual field geometry ambiguous'}
  $previous=[int]$Matches[4]
  $expected=@('Vĩ độ','Kinh độ','Địa chỉ gợi nhớ (không bắt buộc)')[$i]
  foreach($attribute in @('hint','content-desc')){
   $known=$field.GetAttribute($attribute);if($known -and $known -cne $expected){throw 'Manual field label/order mismatch'}
  }
 }
 return $fields
}
function PermissionState([string]$name) {
 $sw=[Diagnostics.Stopwatch]::StartNew();$samples=[Collections.Generic.List[object]]::new();$index=0
 do {
  AssertTime
  $dump=A @('shell','dumpsys','package',$pkg) 3500
  SaveText "$name-sample-$index.txt" $dump
  $state=Read-Day122LocationPermission $dump $pkg
  $samples.Add(@{index=$index;elapsed_ms=$sw.ElapsedMilliseconds;explicit_rows=($null -ne $state)})
  if($null -ne $state){
   SaveText "$name.txt" $dump
   Save "$name-observation" @{samples=$samples.ToArray();state=$state}
   return $state
  }
  $index++;Start-Sleep -Milliseconds 400
 } while($sw.ElapsedMilliseconds -lt 12000)
 Save "$name-observation" @{samples=$samples.ToArray();state=$null;reason='PERMISSION_ROWS_NOT_OBSERVED'}
 throw "User 0 location permission rows not observed at $name"
}
function Logs([string]$name) {
 $log=A @('logcat','-d','-v','threadtime','-T',$script:deviceStart)
 SaveText "$name.log" $log
 return $log
}
function ReadRestoreState([Diagnostics.Stopwatch]$Watch,[int]$Budget) {
 $keys=[ordered]@{
  wifi=@('shell','settings','get','global','wifi_on')
  airplane=@('shell','settings','get','global','airplane_mode_on')
  location_enabled=@('shell','cmd','location','is-location-enabled')
  location_mode=@('shell','settings','get','secure','location_mode')
  font=@('shell','settings','get','system','font_scale')
  packages=@('shell','pm','list','packages',$pkg)
 }
 $state=@{}
 foreach($key in $keys.Keys) {
  $remaining=$Budget-$Watch.ElapsedMilliseconds
  if($remaining -lt 1){throw "Restore read budget exhausted before $key"}
  $state[$key]=A $keys[$key] ([Math]::Min(2000,$remaining))
 }
 return $state
}
function GrantOnce {
 $watch=[Diagnostics.Stopwatch]::StartNew();$node=$null
 for($i=0;$i -lt 3 -and $watch.ElapsedMilliseconds -lt 24000;$i++){
  $name="system-permission-$i"
  $state=Get-Day122ForegroundGrant (Snapshot $name) $pkg
  Save "dialog-state-$i" @{state=$state.state;package=$state.package;reason=$state.reason;checkpoint=$name;elapsed_ms=$watch.ElapsedMilliseconds}
  if($watch.ElapsedMilliseconds -ge 24000){break}
  if($state.state -ceq 'READY'){$node=$state.node;break}
  if($state.state -cne 'PENDING'){throw "Unexpected permission window: $($state.reason)"}
 }
 if(-not $node){throw 'Active precise permission grant not ready; GPS not repeated'}
 $ownerPackage=$node.GetAttribute('package')
 Save 'grant-target' @{package=$ownerPackage;resource_id=$node.GetAttribute('resource-id');bounds=$node.GetAttribute('bounds');checkpoint=$name;at=[DateTimeOffset]::UtcNow.ToString('o');precise_checked=$true}
 Tap $node
 return $ownerPackage
}
function AppTrace([int]$AppPid) {
 A @('logcat','-d','-v','threadtime','-T',$script:deviceStart,"--pid=$AppPid",'flutter:I','*:S') 1800
}
function WaitTrace([int]$AppPid,[string]$Stage,[scriptblock]$Match,[int]$MaxMs) {
 $clock=[Diagnostics.Stopwatch]::StartNew();$last=''
 try {
  while($clock.ElapsedMilliseconds -lt $MaxMs) {
   AssertTime
   $last=AppTrace $AppPid
   $entries=@(Read-Day122PermissionTrace $last $AppPid)
   if(@($entries | Where-Object {$_.event -ceq 'ERROR'}).Count){throw 'Production location service returned an error'}
   if(& $Match $entries){return $entries}
   Start-Sleep -Milliseconds 120
  }
  throw "No production trace at $Stage"
 } finally {SaveText "$Stage.log" $last}
}
$owner=$null;$process=$null;$plan=$null;$before=$null;$installed=$false;$verdict='NOT_RUN';$failure=$null;$cleanupErrors=[Collections.Generic.List[string]]::new();$primary=$null
Save dispatch @{case_id=$contract.case_id;at=[DateTimeOffset]::UtcNow.ToString('o');pid=$PID;apk_sha256=$apk.apk.sha256}
try {
 $list=(InvokeAdb @('devices','-l')).stdout
 if($list -match '(?m)^emulator-5556\s' -or (Get-NetTCPConnection -LocalPort 5556,5557,8554 -ErrorAction SilentlyContinue | Where-Object {$_.State -in @('Listen','Established')})){throw 'Device or ports occupied'}
 $code='require("node:fs").realpathSync.native(process.argv[1])'
 $resolved=& node -p $code 'D:/mp/PawMate/_scratch'
 if($LASTEXITCODE -ne 0 -or [IO.Path]::GetFullPath($resolved) -ne [IO.Path]::GetFullPath("$repo/_scratch") -or (Test-Path -LiteralPath $cloneHome)){throw 'Disposable clone location not proven'}
 $null=New-Item -ItemType Directory -Path $cloneData
 Copy-Item -LiteralPath $avd -Destination "$cloneData/config.ini"
 if((Get-Day122ConfigHash "$cloneData/config.ini") -cne $contract.avd.sha256 -or @(Get-ChildItem -LiteralPath $cloneData -Force).Count -ne 1){throw 'Clone is not config-only'}
 Write-Day122PermissionJson "$cloneHome/clone-identity.json" @{original_config=$avd;config="$cloneData/config.ini";config_sha256=$contract.avd.sha256;copied_userdata=$false;serial=$serial}
 $ini="avd.ini.encoding=UTF-8`npath=$cloneData`ntarget=android-35`n"
 $handle=[IO.File]::Open("$cloneHome/PawMate_API_35.ini",[IO.FileMode]::CreateNew)
 try {$handle.Write([Text.Encoding]::UTF8.GetBytes($ini))}finally{$handle.Dispose()}
 $plan=@{executable=[IO.Path]::GetFullPath($emu);args=@('-avd','PawMate_API_35','-port','5556','-read-only','-no-snapshot-load','-no-snapshot-save','-gpu','swiftshader_indirect','-no-audio','-no-window','-datadir',$cloneData);config="$cloneData/config.ini";
  config_hash=$contract.avd.sha256;serial=$serial;parent_pid=$PID;at=[DateTimeOffset]::UtcNow.ToString('o');clone_data=$cloneData;avd_home=$cloneHome}
 Save 'bootstrap-intent' $plan
 $originalHome=$env:ANDROID_AVD_HOME
 try {
  $env:ANDROID_AVD_HOME=$cloneHome
  $process=Start-Process -FilePath $plan.executable -ArgumentList $plan.args -WindowStyle Hidden -PassThru -RedirectStandardOutput "$out/emulator.stdout.log" -RedirectStandardError "$out/emulator.stderr.log"
 } finally {$env:ANDROID_AVD_HOME=$originalHome}
 $owner=Get-Day122BootstrapIdentity $process $plan
 Save 'owner' $owner
 Assert-Day122PermissionReceipt $owner (ReadJson 'owner')
 $boot=[Diagnostics.Stopwatch]::StartNew();$ready=$false
 while($boot.Elapsed.TotalSeconds -lt 115) {
  $state=InvokeAdb @('-s',$serial,'shell','getprop','sys.boot_completed') 10000 -allowFailure
  if($state.code -eq 0 -and $state.stdout -eq '1'){$ready=$true;break};Start-Sleep -Milliseconds 900
 }
 if(-not $ready -or (A @('shell','getprop','ro.build.version.sdk')) -ne '35'){throw 'API35 boot not verified'}
 $null=Get-Day122PermissionOwner $plan $owner
 if((A @('shell','settings','get','secure','accessibility_enabled')) -eq '1' -or (A @('shell','settings','get','secure','touch_exploration_enabled')) -eq '1'){throw 'Unexpected accessibility session; do not mutate it'}
 $before=@{wifi=(A @('shell','settings','get','global','wifi_on'));airplane=(A @('shell','settings','get','global','airplane_mode_on'));
  location_enabled=(A @('shell','cmd','location','is-location-enabled'));location_mode=(A @('shell','settings','get','secure','location_mode'));
  font=(A @('shell','settings','get','system','font_scale'));packages=(A @('shell','pm','list','packages',$pkg))}
 Save 'baseline-observed-before-write' $before
 if($before.packages -match "(?m)^package:$([regex]::Escape($pkg))$" -or $before.wifi -notmatch '^[01]$' -or $before.airplane -notmatch '^[01]$' -or $before.location_enabled -notmatch '^(true|false)$'){throw 'Baseline not reversible'}
 Save 'device-before' $before
 $null=A @('shell','cmd','connectivity','airplane-mode','enable');$null=A @('shell','svc','wifi','disable')
 $offline=[Diagnostics.Stopwatch]::StartNew();$consecutive=0;$accepted=$false
 for($i=0;$i -lt 10 -and $offline.Elapsed.TotalSeconds -lt 20;$i++){
  AssertTime
  $network=A @('shell','dumpsys','connectivity') 3500
  $airplane=A @('shell','settings','get','global','airplane_mode_on') 3500
  $wifi=A @('shell','settings','get','global','wifi_on') 3500
  $reading=Get-Day122OfflineReadiness $network $airplane $wifi
  Save "offline-sample-$i" @{at=[DateTimeOffset]::UtcNow.ToString('o');elapsed_ms=$offline.ElapsedMilliseconds;sample=$reading}
  if($reading.ready){$consecutive++}else{$consecutive=0}
  if($consecutive -ge 2){$accepted=$true;break}
  Start-Sleep -Milliseconds 500
 }
 SaveText 'network-off.txt' $network
 Save 'offline-admission' @{accepted=$accepted;consecutive_ready=$consecutive;last_sample=$reading;elapsed_ms=$offline.ElapsedMilliseconds}
 if(-not $accepted){throw "No-cloud isolation not verified: $($reading.failed_checks -join ',')"}
 $null=A @('shell','cmd','location','set-location-enabled','true')
 if((A @('shell','cmd','location','is-location-enabled')) -ne 'true'){throw 'Location service did not enable'}
 $null=A @('shell','settings','put','system','font_scale','1.0')
 $size=A @('shell','wm','size');if($size -notmatch '(?m)(\d+)x(\d+)\s*$'){throw 'Unknown display size'}
 $script:width=[int]$Matches[1];$script:height=[int]$Matches[2]
 $script:deviceStart=A @('shell','date','+%m-%d\ %H:%M:%S.000')
 AssertTime
 $finalIsolation=Get-Day122OfflineReadiness (A @('shell','dumpsys','connectivity') 3500) (A @('shell','settings','get','global','airplane_mode_on') 3500) (A @('shell','settings','get','global','wifi_on') 3500)
 Save 'offline-before-install' $finalIsolation
 if(-not $finalIsolation.ready){throw 'Offline state drift before APK install'}
 $installed=$true # install is a write with possibly unknown outcome; reconcile in finally.
 if((A @('install','--no-streaming',$apkFile) 60000) -notmatch 'Success'){throw 'APK install not confirmed'}
 $remote=A @('shell','pm','path',$pkg)
 if($remote -notmatch '^package:(/[^\r\n]+/base\.apk)$'){throw 'Package path not unique'}
 $digest=A @('shell','sha256sum',$Matches[1]);if($digest -notmatch "^$($apk.apk.sha256)\s"){throw 'Installed APK does not match pinned build'}
 Save 'installed' @{sha256=$apk.apk.sha256;path=$remote;api=35;serial=$serial;size=$size;density=(A @('shell','wm','density'));device_log_start=$script:deviceStart}
 $null=A @('shell','am','start','-W','-n',"$pkg/.MainActivity")
 $appPid=A @('shell','pidof',$pkg)
 if($appPid -notmatch '^\d+$'){throw 'Launcher PID not unique'}
 Save 'launcher-pid' @{pid=[int]$appPid;package=$pkg;device_log_start=$script:deviceStart;serial=$serial}
 $tree=Snapshot 'launcher-before';$null=Unique @(Nodes $tree 'RESULT: NONE') 'uncommitted launcher result'
 $clean=PermissionState 'permission-before'
 foreach($v in $clean.Values){if($v.granted -or $v.flags -match '\bUSER_(SET|FIXED)\b'){throw 'Permission not fresh'}}
 Tap (Unique @(Nodes $tree 'Mở bộ chọn vị trí') 'launcher CTA')
 $tree=Snapshot 'picker-before';$null=Unique @(Nodes $tree 'Chọn khu vực thất lạc') 'picker heading'
 Tap (FindVisible $tree 'Dùng khu vực hiện tại' 'gps')
 $controller=GrantOnce
 $phases=@(WaitTrace $appPid 'acquiring' {param($e) @($e | Where-Object {$_.event -ceq 'PHASE' -and $_.data.phase -ceq 'acquiringPosition'}).Count -gt 0} 5000)
 if((($phases | ForEach-Object {$_.data.phase}) -join ',') -cne 'checkingService,awaitingPermission,acquiringPosition' -or
    @($phases | Where-Object {$_.event -cne 'PHASE' -or $_.data.request -ne 1}).Count){throw 'Unexpected pre-injection trace'}
 AssertTime
 $injectAt=[DateTimeOffset]::UtcNow.ToString('o')
 $injectReply=A @('emu','geo','fix','106.7009','10.7769') 2000
 Save 'gps-injection' @{at=$injectAt;device_acquiring_at=$phases[-1].at;reply=$injectReply;fixture=@(10.7769,106.7009)}
 if($injectReply -cne 'OK'){throw 'Emulator did not acknowledge GPS fixture'}
 $observedGps=@(WaitTrace $appPid 'gps-result' {param($e) @($e | Where-Object {$_.event -ceq 'GPS'}).Count -gt 0} 9000)
 $gps=@($observedGps | Where-Object {$_.event -ceq 'GPS'})
 if($gps.Count -ne 1 -or -not (Test-Day122GpsFixture $gps[0].data)){throw 'Production GPS result not equal to timely injected fixture'}
 $granted=PermissionState 'permission-after-grant'
 foreach($v in $granted.Values){if(-not $v.granted -or $v.flags -match '\bUSER_FIXED\b'){throw 'Precise foreground grant not persisted'}}
 $tree=Snapshot 'gps-selected'
 $null=FindVisible $tree 'Đã chọn vị trí. Kiểm tra ghim trước khi xác nhận.' 'gps-selected-state'
 $log=AppTrace $appPid
 SaveText 'before-confirm.log' $log
 $beforeConfirm=@(Read-Day122PermissionTrace $log $appPid)
 if(($beforeConfirm.event -join ',') -cne 'PHASE,PHASE,PHASE,GPS'){throw 'Unexpected service trace or prior commit'}
 Tap (FindVisible $tree 'Xác nhận vị trí' 'confirm')
 $tree=Snapshot 'launcher-confirmed'
 $summary=Unique @($tree.SelectNodes('//node') | Where-Object {
  $_.package -ceq $pkg -and ($_.'content-desc' -cmatch '^RESULT: CONFIRMED LAT: ' -or $_.text -cmatch '^RESULT: CONFIRMED LAT: ')
 }) 'launcher Confirm outcome'
 $label=if($summary.'content-desc'){$summary.'content-desc'}else{$summary.text}
 $result=@(WaitTrace $appPid 'confirmed-result' {param($e) @($e | Where-Object {$_.event -ceq 'CONFIRMED'}).Count -gt 0} 3000)
 $fixture=$gps[0].data
 if(($result.event -join ',') -cne 'PHASE,PHASE,PHASE,GPS,CONFIRMED' -or
    [Math]::Abs($result[-1].data.latitude-$fixture.latitude) -gt 0.000001 -or
    [Math]::Abs($result[-1].data.longitude-$fixture.longitude) -gt 0.000001 -or
    $label -cnotmatch '^RESULT: CONFIRMED LAT: (-?\d+\.\d+) LON: (-?\d+\.\d+)$' -or
    [Math]::Abs([double]::Parse($Matches[1],[cultureinfo]::InvariantCulture)-$fixture.latitude) -gt 0.000001 -or
    [Math]::Abs([double]::Parse($Matches[2],[cultureinfo]::InvariantCulture)-$fixture.longitude) -gt 0.000001){throw 'Confirm did not persist the one GPS outcome'}
 $verdict='ORACLES_OBSERVED_REVIEW_REQUIRED'
 $primary=@{system_package=$controller;permissions_before=$clean;permissions_after_grant=$granted;gps=$fixture;launcher_result=$label;no_confirmation_before_tap=$true}
} catch {
 $failure=@{message=$_.Exception.Message;script_stack=$_.ScriptStackTrace;at=[DateTimeOffset]::UtcNow.ToString('o')};$verdict='BLOCKED'
 try { Save 'first-failure' $failure } catch { $cleanupErrors.Add("Failure receipt: $($_.Exception.Message)") }
} finally {
 if($owner) {
  if($script:deviceStart){try {$log=Logs 'case-logcat';SaveText 'location-after.txt' (A @('shell','dumpsys','location'))} catch {$cleanupErrors.Add("Diagnostics: $($_.Exception.Message)")}}
  if($installed) {
   try {
    $inventory=A @('shell','pm','list','packages',$pkg)
    if($inventory -match "(?m)^package:$([regex]::Escape($pkg))$") {if((A @('uninstall',$pkg) 25000) -ne 'Success'){throw 'Uninstall not verified'}}
    if((A @('shell','pm','list','packages',$pkg)) -ne $before.packages){throw 'Package baseline not restored'}
   }catch{$cleanupErrors.Add("Package rollback: $($_.Exception.Message)")}
  }
  if($before -and (Test-Path "$out/device-before.json")) {
   try {
    $null=A @('shell','cmd','location','set-location-enabled',$before.location_enabled)
    $null=A @('shell','cmd','connectivity','airplane-mode',$(if($before.airplane -eq '1'){'enable'}else{'disable'}))
    $null=A @('shell','svc','wifi',$(if($before.wifi -eq '1'){'enable'}else{'disable'}))
    if($before.font -eq 'null'){$null=A @('shell','settings','delete','system','font_scale')}else{$null=A @('shell','settings','put','system','font_scale',$before.font)}
    $restoreBudget=12000;$restoreClock=[Diagnostics.Stopwatch]::StartNew();$script:restoreIndex=0
    $result=Wait-Day122PermissionRestore $before {
     param($remaining)
     $state=Invoke-Day122ReadOnlyRestoreSample {param($ms) ReadRestoreState $restoreClock $restoreBudget} $remaining
     Save "restore-sample-$script:restoreIndex" @{state=$state;remaining_at_start_ms=$remaining;at=[DateTimeOffset]::UtcNow.ToString('o')}
     $script:restoreIndex++
     $state
    } {$restoreClock.ElapsedMilliseconds} {param($ms) Start-Sleep -Milliseconds $ms} -DeadlineMs $restoreBudget
    Save 'restore-observation' $result
    $after=if($result.samples.Count){$result.samples[-1].state}else{@{observation_error='NO_READBACK'}}
    Save 'device-after' $after
    if(-not $result.restored){throw "State restore did not converge: $(@(Get-Day122RestoreDifferences $before $after) -join ',')"}
   }catch{$cleanupErrors.Add("Settings rollback: $($_.Exception.Message)")}
  }
 }
 if($process){
  try {
   if(-not $owner){$owner=Get-Day122BootstrapIdentity $process $plan}
   $stopped=Stop-Day122PermissionOwner $plan $owner $adb
   Save 'owned-stop' $stopped
  }catch{$cleanupErrors.Add("Owner cleanup: $($_.Exception.Message)")}
 }
 if((Get-Day122ConfigHash $avd) -cne $contract.avd.sha256){$cleanupErrors.Add('Original AVD config drift')}
 try {Save 'commands' ($journal.ToArray())}catch{$cleanupErrors.Add("Commands receipt: $($_.Exception.Message)")}
 try {Save 'checkpoints' ($checkpoints.ToArray())}catch{$cleanupErrors.Add("Checkpoints receipt: $($_.Exception.Message)")}
 Save 'runtime-result' @{case_id=$contract.case_id;finished_at=[DateTimeOffset]::UtcNow.ToString('o');verdict=$verdict;failure=$failure;oracles=$primary;
  cleanup_errors=@($cleanupErrors.ToArray());owner_started=($null -ne $owner);apk_sha256=$apk.apk.sha256;full_day122=$false;talkback=$false}
}
if($failure -or $cleanupErrors.Count){Write-Output ($failure|ConvertTo-Json -Compress);Write-Output ($cleanupErrors -join '; ');exit 1}
Write-Output 'Observed R41 foreground grant/GPS outcomes; visual/log/provenance review required'
exit 0
