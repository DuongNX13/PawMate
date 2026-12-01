# R48 successor of sealed Invoke-PermissionR46.ps1 (9fe34579); stable OFF before start, terminal observation added.
# Requires PowerShell 7 for Unicode source and ProcessStartInfo.ArgumentList.
$ErrorActionPreference='Stop'
$repo=(Resolve-Path -LiteralPath "$PSScriptRoot/../../..").Path
$base="$repo/output-evidence/ui-v033-v034-runtime/day-122"
$out="$base/closure-20261118-r48"
$adb='C:/Users/duongnx/AppData/Local/Android/Sdk/platform-tools/adb.exe'
$emu='C:/Users/duongnx/AppData/Local/Android/Sdk/emulator/emulator.exe'
$avd='C:/Users/duongnx/.android/avd/PawMate_API_35.avd/config.ini'
$cloneHome='D:/mp/PawMate/_scratch/d122-r48-avd'
$cloneData="$cloneHome/PawMate_API_35.avd"
$serial='emulator-5556';$pkg='com.pawmate.pawmate_mobile'
. "$PSScriptRoot/DeviceBootstrap.ps1"
. "$PSScriptRoot/PermissionHostR48.ps1"
. "$PSScriptRoot/PermissionNetworkReadiness.ps1"
. "$PSScriptRoot/PermissionOfflineSequence.ps1"
. "$PSScriptRoot/PermissionRestoreReadiness.ps1"
. "$PSScriptRoot/ForegroundPermissionGrant.ps1"
. "$PSScriptRoot/PermissionRestoreSample.ps1"
function ReadJson($name) { Read-Day122PermissionJson "$out/$name.json" }
function Save($name,$data) { Write-Day122PermissionJson "$out/$name.json" $data }
function SaveText($name,$content) {
 $f=[IO.File]::Open("$out/$name",[IO.FileMode]::CreateNew);try {$bytes=[Text.Encoding]::UTF8.GetBytes($content);$f.Write($bytes)}finally{$f.Dispose()}
}
$contract=ReadJson contract;$apk=Read-Day122PermissionJson "$base/closure-20261110-r28/apk.json"
$deadline=[DateTimeOffset]$contract.deadline
$reserve=[int]$contract.cleanup_reserve_minutes
if($contract.run -cne 'R48' -or $contract.case_id -cne 'D122-PERM-05' -or $contract.max_boots -ne 1 -or
 $contract.max_entries -ne 1 -or $contract.talkback -or $contract.max_corrections -ne 0 -or $reserve -ne 5 -or
 ($deadline - [DateTimeOffset]$contract.started_at).TotalMinutes -ne 12 -or
 [DateTimeOffset]$contract.started_at -gt [DateTimeOffset]::UtcNow -or
 $deadline.AddMinutes(-$reserve) -le [DateTimeOffset]::UtcNow -or (Test-Path "$out/dispatch.json") -or
 (ReadJson 'local-preflight').result -cne 'PASS'){throw 'R48 contract not executable'}
foreach($pin in @($contract.runner_sources)+@($contract.r46_publication,$contract.r46_replay,$contract.r47_publication,$contract.original_gate,$contract.launcher)){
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
  $remote="/data/local/tmp/d122-r48-$script:seq-$attempt"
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
function AppTrace([int]$AppPid) {
 A @('logcat','-d','-v','threadtime','-T',$script:deviceStart,"--pid=$AppPid",'flutter:I','*:S') 1800
}
function WaitRecoveryTrace([int]$AppPid,[string]$Stage,[string]$Event,[int]$MaxMs) {
 $clock=[Diagnostics.Stopwatch]::StartNew();$last=''
 try {
  while($clock.ElapsedMilliseconds -lt $MaxMs) {
   AssertTime
   $last=AppTrace $AppPid
   $entries=@(Read-Day122PermissionTrace $last $AppPid)
   if(@($entries | Where-Object {$_.event -ceq 'ERROR'}).Count -ne 1){throw 'Unexpected service error during recovery'}
   if($entries[-1].event -ceq $Event -and ($Event -cne 'PHASE' -or $entries[-1].data.phase -ceq 'acquiringPosition')){return $entries}
   Start-Sleep -Milliseconds 120
  }
  throw "No recovery trace at $Stage"
 } finally {SaveText "$Stage.log" $last}
}
function Read-OffState([string]$Name) {
 AssertTime
 $uptime=A @('shell','cat','/proc/uptime') 2000
 $enabled=A @('shell','cmd','location','is-location-enabled') 2000
 $dump=A @('shell','dumpsys','location') 3000
 SaveText "$Name.location.txt" $dump
 $match=$enabled -ceq 'false' -and $dump -match '(?m)^[ ]+Location Setting: false[ \t]*\r?$' -and $dump -notmatch '(?m)^[ ]+enabled=true[ \t]*\r?$'
 Save $Name @{uptime=$uptime;location_enabled=$enabled;providers_disabled=$match;at=[DateTimeOffset]::UtcNow.ToString('o')}
 if(-not $match){throw "Android service OFF not proven at $Name"}
}
function Observe-OffRequest([int]$AppPid,[Diagnostics.Stopwatch]$Action) {
 $samples=[Collections.Generic.List[object]]::new()
 $last='';$window=@();$early=$false;$terminal=$false;$entries=@();$acquiringSeenAt=$null
 try {
  while($Action.ElapsedMilliseconds -lt 18000) {
   AssertTime
   $last=AppTrace $AppPid
   $entries=@(Read-Day122PermissionTrace $last $AppPid)
   $terminal=@($entries | Where-Object {$_.event -in 'ERROR','GPS'}).Count -gt 0
   if($null -eq $acquiringSeenAt -and @($entries | Where-Object {$_.event -ceq 'PHASE' -and $_.data.phase -ceq 'acquiringPosition'}).Count) {
    $acquiringSeenAt=$Action.ElapsedMilliseconds
   }
   $samples.Add(@{elapsed_ms=$Action.ElapsedMilliseconds;trace=$entries;terminal=$terminal})
   if(-not $early -and ($terminal -or $Action.ElapsedMilliseconds -ge 1800)) {
    $early=$true
    $earlyWindow=A @('shell','dumpsys','window','windows') 2500
    $window=@(($earlyWindow -split '\r?\n')|Where-Object {$_ -match '\bm(CurrentFocus|FocusedApp)='})
    Save 'first-off-focus' @{elapsed_ms=$Action.ElapsedMilliseconds;focused=$window}
   }
   if($terminal -or ($null -ne $acquiringSeenAt -and ($Action.ElapsedMilliseconds - $acquiringSeenAt) -ge 8500) -or
     ($null -eq $acquiringSeenAt -and $Action.ElapsedMilliseconds -ge 10000)){break}
   Start-Sleep -Milliseconds 200
  }
  # Last read after reaching the observation boundary, even if no terminal was seen.
  if(-not $terminal){
   $last=AppTrace $AppPid
   $entries=@(Read-Day122PermissionTrace $last $AppPid)
   $terminal=@($entries | Where-Object {$_.event -in 'ERROR','GPS'}).Count -gt 0
   if($null -eq $acquiringSeenAt -and @($entries | Where-Object {$_.event -ceq 'PHASE' -and $_.data.phase -ceq 'acquiringPosition'}).Count) {
    $acquiringSeenAt=$Action.ElapsedMilliseconds
   }
   $samples.Add(@{elapsed_ms=$Action.ElapsedMilliseconds;trace=$entries;terminal=$terminal})
  }
  $elapsed=$Action.ElapsedMilliseconds
  $focus=A @('shell','dumpsys','window','windows') 2500
  $window=@(($focus -split '\r?\n')|Where-Object {$_ -match '\bm(CurrentFocus|FocusedApp)='})
  return @{events=$entries;terminal=$terminal;elapsed_ms=$elapsed;window=$window;
   acquisition_observation_ms=$(if($null -ne $acquiringSeenAt){$elapsed-$acquiringSeenAt}else{$null})}
 } finally {
  Save 'off-observation' @{samples=$samples.ToArray();elapsed_ms=$Action.ElapsedMilliseconds;pid=$AppPid}
  SaveText 'off-request-trace.log' $last
 }
}
function SetTestLocation([string]$Phase,[string]$Enabled) {
 AssertTime
 $null=A @('shell','cmd','location','set-location-enabled',$Enabled)
 $observed=A @('shell','cmd','location','is-location-enabled')
 Save "service-$Phase" @{expected=$Enabled;observed=$observed;at=[DateTimeOffset]::UtcNow.ToString('o')}
 if($observed -cne $Enabled){throw "Location did not reach $Enabled at $Phase"}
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
 Assert-Day122R48CloneShape $plan.clone_data $plan.config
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
 if($before.packages -match "(?m)^package:$([regex]::Escape($pkg))$" -or $before.wifi -notmatch '^[01]$' -or $before.airplane -cne '0' -or $before.location_enabled -notmatch '^(true|false)$'){throw 'Baseline not reversible or airplane already enabled'}
 Save 'device-before' $before
 $offline=[Diagnostics.Stopwatch]::StartNew()
 $offlineBudget=20000
 function OfflineRead([string[]]$command) {
  AssertTime
  $remaining=$offlineBudget-$offline.ElapsedMilliseconds
  if($remaining -le 0){throw 'Offline read budget exhausted'}
  A $command ([Math]::Min(3500,$remaining))
 }
 $admission=Invoke-Day122OfflineSequence -DisableWifi {
  AssertTime
  $null=A @('shell','svc','wifi','disable') 3500
 } -EnableAirplane {
  AssertTime
  $remaining=$offlineBudget-$offline.ElapsedMilliseconds
  if($remaining -le 0){throw 'Offline write budget exhausted'}
  $null=A @('shell','cmd','connectivity','airplane-mode','enable') ([Math]::Min(3500,$remaining))
 } -ReadState {
  param($remaining)
  $script:offlineConnectivity=OfflineRead @('shell','dumpsys','connectivity')
  $airplane=OfflineRead @('shell','settings','get','global','airplane_mode_on')
  $wifi=OfflineRead @('shell','settings','get','global','wifi_on')
  Get-Day122OfflineReadiness $script:offlineConnectivity $airplane $wifi
 } -ReadElapsedMs {$offline.ElapsedMilliseconds} -Pause {param($ms) Start-Sleep -Milliseconds $ms} -Record {
  param($stage,$index,$entry)
  $entry.at=[DateTimeOffset]::UtcNow.ToString('o')
  $prefix=if($stage -ceq 'WIFI_SETTLED_BEFORE_AIRPLANE'){'wifi-before-airplane'}else{'offline-sample'}
  Save "$prefix-$index" $entry
 } -DeadlineMs $offlineBudget
 SaveText 'network-off.txt' $script:offlineConnectivity
 Save 'offline-admission' $admission
 if(-not $admission.accepted){throw "No-cloud isolation not verified at $($admission.stage)"}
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
 $clean=PermissionState 'permission-before'
 foreach($v in $clean.Values){if($v.granted -or $v.flags -match '\bUSER_(SET|FIXED)\b'){throw 'Permission not fresh'}}
 # The pre-grant isolates the system service condition. It is not a permission UI oracle.
 foreach($permission in 'ACCESS_COARSE_LOCATION','ACCESS_FINE_LOCATION') {
  $null=A @('shell','pm','grant',$pkg,"android.permission.$permission")
 }
 $granted=PermissionState 'permission-setup-granted'
 foreach($v in $granted.Values){if(-not $v.granted){throw 'Location permission setup failed'}}
 SetTestLocation 'off' 'false'
 $null=Read-OffState 'cold-off-first'
 Start-Sleep -Milliseconds 1200
 $null=Read-OffState 'cold-off-second'
 $null=A @('shell','am','start','-W','-n',"$pkg/.MainActivity")
 $appPid=A @('shell','pidof',$pkg)
 if($appPid -notmatch '^\d+$'){throw 'Launcher PID not unique'}
 Save 'launcher-pid' @{pid=[int]$appPid;package=$pkg;device_log_start=$script:deviceStart;serial=$serial}
 $tree=Snapshot 'launcher-before';$null=Unique @(Nodes $tree 'RESULT: NONE') 'uncommitted launcher result'
 Tap (Unique @(Nodes $tree 'Mở bộ chọn vị trí') 'launcher CTA')
 $tree=Snapshot 'picker-before';$null=Unique @(Nodes $tree 'Chọn khu vực thất lạc') 'picker heading'
 $target=FindVisible $tree 'Dùng khu vực hiện tại' 'gps-service-off' 0
 $null=Read-OffState 'pre-action-off'
 if(@(Read-Day122PermissionTrace (AppTrace $appPid) $appPid).Count){throw 'Pre-action trace is not empty'}
 $action=[Diagnostics.Stopwatch]::StartNew()
 Tap $target
 $observed=Observe-OffRequest $appPid $action
 $null=Read-OffState 'post-action-off'
 $tree=Snapshot 'picker-service-off'
 if((A @('shell','pidof',$pkg) 2500) -cne $appPid){throw 'App PID changed during one OFF request'}
 $copy='Định vị đang tắt. Hãy chọn trên bản đồ hoặc nhập tọa độ.'
 $matchingLabel=@(Nodes $tree $copy).Count -eq 1
 $events=@($observed.events)
 $correct=($events.event -join ',') -ceq 'PHASE,ERROR' -and $events[-1].data.kind -ceq 'serviceDisabled' -and $matchingLabel
 Save 'off-outcome' @{pid=[int]$appPid;budget_ms=18000;observed_ms=$observed.elapsed_ms;trace=$events;expected_label_visible=$matchingLabel;
  acquisition_observation_ms=$observed.acquisition_observation_ms;
  acceptance_branch_ready=$correct;window=$observed.window;classification=$(if($correct){'EXPECTED_OFF_ERROR'}elseif($observed.terminal){'UNEXPECTED_OFF_TERMINAL'}else{'NO_OFF_TERMINAL_OBSERVED'})}
 if(-not $correct){throw 'PERM-05 OFF behavior differs from exact contract; no additional writes to app'}
 $lat='10.55';$lon='106.55'
 for($i=0;$i -le 4;$i++) {
  $fields=@(ManualFields $tree);if($fields.Count -eq 3){break}
  if($i -eq 4){throw 'Manual fields not reachable'}
  Scroll 83 55;$tree=Snapshot "manual-scroll-$i"
 }
 $a=$fields[0];$b=$fields[1]
 if($a.text -notin @('','Vĩ độ') -or $b.text -notin @('','Kinh độ')){throw 'Manual fields not initially blank'}
 Tap $a;$null=A @('shell','input','text',$lat);$null=A @('shell','input','keyevent','4')
 $tree=Snapshot 'manual-after-lat';$fields=@(ManualFields $tree)
 if($fields.Count -ne 3 -or $fields[0].text -cne $lat -or $fields[1].text -notin @('','Kinh độ')){throw 'First input did not update only latitude'}
 Tap $fields[1]
 $null=A @('shell','input','text',$lon);$null=A @('shell','input','keyevent','4')
 $tree=Snapshot 'manual-keyboard-closed'
 $fields=@(ManualFields $tree)
 if($fields.Count -ne 3 -or $fields[0].text -cne $lat -or $fields[1].text -cne $lon){throw 'Manual values not verified by field position'}
 Tap (FindVisible $tree 'Áp dụng tọa độ' 'apply')
 $tree=Snapshot 'manual-applied'
 $null=Unique @(Nodes $tree 'Đã chọn vị trí. Kiểm tra ghim trước khi xác nhận.') 'selected state'
 $log=AppTrace $appPid
 SaveText 'before-manual-confirm.log' $log
 $events=@(Read-Day122PermissionTrace $log $appPid)
 if(($events.event -join ',') -cne 'PHASE,ERROR' -or $events[-1].data.kind -cne 'serviceDisabled'){throw 'Unexpected service trace or prior commit'}
 Tap (FindVisible $tree 'Xác nhận vị trí' 'confirm')
 $tree=Snapshot 'launcher-manual-confirmed';$null=Unique @(Nodes $tree "RESULT: CONFIRMED LAT: $lat LON: $lon") 'exact manual outcome'
 SetTestLocation 'on' 'true'
 $recoveredPermission=PermissionState 'permission-after-service-on'
 foreach($v in $recoveredPermission.Values){if(-not $v.granted){throw 'Permission drift during service toggle'}}
 Tap (Unique @(Nodes $tree 'Mở bộ chọn vị trí') 'reopen picker without restart')
 $tree=Snapshot 'picker-reopened'
 Tap (FindVisible $tree 'Dùng khu vực hiện tại' 'gps-service-on')
 $phases=@(WaitRecoveryTrace $appPid 'recovery-acquiring' 'PHASE' 5000)
 if(($phases.event -join ',') -cne 'PHASE,ERROR,CONFIRMED,PHASE,PHASE'){throw 'Unexpected recovery trace before injection'}
 $injectAt=[DateTimeOffset]::UtcNow.ToString('o')
 $reply=A @('emu','geo','fix','106.7009','10.7769') 2000
 Save 'gps-injection' @{at=$injectAt;device_acquiring_at=$phases[-1].at;reply=$reply;fixture=@(10.7769,106.7009)}
 if($reply -cne 'OK'){throw 'Emulator did not acknowledge GPS fixture'}
 $trace=@(WaitRecoveryTrace $appPid 'recovery-result' 'GPS' 9000)
 $gps=$trace[-1].data
 if(-not (Test-Day122GpsFixture $gps)){throw 'Recovered production GPS is late or differs from injected fixture'}
 $tree=Snapshot 'recovery-selected'
 $null=FindVisible $tree 'Đã chọn vị trí. Kiểm tra ghim trước khi xác nhận.' 'recovery-selected-state'
 $log=AppTrace $appPid
 SaveText 'before-gps-confirm.log' $log
 if((@(Read-Day122PermissionTrace $log $appPid).event -join ',') -cne 'PHASE,ERROR,CONFIRMED,PHASE,PHASE,GPS'){throw 'Unexpected recovery commit before Confirm'}
 Tap (FindVisible $tree 'Xác nhận vị trí' 'confirm-recovered')
 $tree=Snapshot 'launcher-gps-confirmed'
 $resultLabel=Unique @($tree.SelectNodes('//node') | Where-Object {
  $_.package -ceq $pkg -and ($_.'content-desc' -cmatch '^RESULT: CONFIRMED LAT: ' -or $_.text -cmatch '^RESULT: CONFIRMED LAT: ')
 }) 'launcher recovered outcome'
 $label=if($resultLabel.'content-desc'){$resultLabel.'content-desc'}else{$resultLabel.text}
 if($label -cnotmatch '^RESULT: CONFIRMED LAT: (-?\d+\.\d+) LON: (-?\d+\.\d+)$' -or
    [Math]::Abs([double]::Parse($Matches[1],[cultureinfo]::InvariantCulture)-$gps.latitude) -gt 0.000001 -or
    [Math]::Abs([double]::Parse($Matches[2],[cultureinfo]::InvariantCulture)-$gps.longitude) -gt 0.000001 -or
    (A @('shell','pidof',$pkg)) -cne $appPid){throw 'Launcher GPS result or PID did not match'}
 $verdict='ORACLES_OBSERVED_REVIEW_REQUIRED'
 $primary=@{permissions_before=$clean;permissions_setup=$granted;permissions_after_service_on=$recoveredPermission;blank_fields=$true;manual_fixture=@($lat,$lon);gps=$gps;launcher_result=$label;same_pid=$true;no_confirmation_before_tap=$true}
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
Write-Output 'Observed R48 service OFF/manual and service ON/GPS outcomes; visual/log/provenance review required'
exit 0
