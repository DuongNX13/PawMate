param(
 [Parameter(Mandatory)][string]$RunId,
 [Parameter(Mandatory)][ValidateSet('AER-02','AER-03a','AER-03b','AER-04','AER-05','AER-06','AER-07','AER-08')][string]$CaseId,
 [ValidatePattern('^c[0-9]+$')][string]$Attempt=''
)
$ErrorActionPreference='Stop'
$root=(Resolve-Path "$PSScriptRoot/../../..").Path
$run=Join-Path $root "output-evidence/ui-v033-v034-runtime/day-103/android-emulator/$RunId"
$evidenceCase=if($Attempt){"$CaseId-$Attempt"}else{$CaseId}
$out=Join-Path $run $evidenceCase
if(Test-Path $out){throw 'Preserve existing acceptance case'}
New-Item -ItemType Directory $out|Out-Null
$adb='C:/Users/duongnx/AppData/Local/Android/Sdk/platform-tools/adb.exe';$pkg='com.pawmate.pawmate_mobile'
$commands=[Collections.Generic.List[object]]::new();$seq=0;$started=(Get-Date).ToString('o');$status='BLOCKED';$reason=''
function Adb([string[]]$Arguments){
 $s=(Get-Date).ToString('o');$v=&$adb -s emulator-5556 @Arguments 2>&1;$c=$LASTEXITCODE
 $script:commands.Add([ordered]@{args=$Arguments;started_at=$s;finished_at=(Get-Date).ToString('o');exit_code=$c;stdout=($v-join"`n")})
 if($c-ne 0){throw "ADB failed: $($Arguments-join' ')"};($v-join"`n")
}
function Snapshot([string]$Name){
 $script:seq++;$remote="/sdcard/d103-$evidenceCase-$script:seq.xml";$clock=[Diagnostics.Stopwatch]::StartNew();$dump=''
 do{
  $dump=Adb @('shell','uiautomator','dump',$remote)
  if($dump-notmatch'null root|ERROR:'){break}
  Start-Sleep -Milliseconds 350
 }while($clock.Elapsed.TotalSeconds-lt5)
 if($dump-match'null root|ERROR:'){throw "Hierarchy root not ready after bounded retry: $dump"}
 $raw=Adb @('shell','cat',$remote);[IO.File]::WriteAllText((Join-Path $out "$Name.xml"),$raw,[Text.UTF8Encoding]::new($false));[xml]$raw
}
function FindNode([xml]$Tree,[string]$Pattern,[string]$Package=''){
 $nodes=@($Tree.SelectNodes('//node')|Where-Object{(-not$Package-or$_.package-eq$Package)-and($_.'content-desc'-match$Pattern-or$_.text-match$Pattern-or$_.'resource-id'-match$Pattern)})
 if($nodes.Count-ne 1){throw "Expected one node /$Pattern/ in $Package; got $($nodes.Count)"};$nodes[0]
}
function TapNode($Node){$b=@([regex]::Matches($Node.bounds,'\d+')|ForEach-Object{[int]$_.Value});Adb @('shell','input','tap',([string][int](($b[0]+$b[2])/2)),([string][int](($b[1]+$b[3])/2)))|Out-Null}
function WaitLog([string]$Pattern,[int]$Seconds){$w=[Diagnostics.Stopwatch]::StartNew();do{$log=Adb @('logcat','-d','-v','brief','-s','flutter:I','AndroidRuntime:E','ActivityManager:E','*:S');if($log-match$Pattern){return $log};Start-Sleep -Milliseconds 200}while($w.Elapsed.TotalSeconds-lt$Seconds);throw "Log deadline: $Pattern"}
function Base([bool]$Clear=$true){
 Adb @('shell','settings','put','secure','accessibility_enabled','0')|Out-Null;Adb @('shell','settings','put','secure','touch_exploration_enabled','0')|Out-Null
 Adb @('shell','settings','put','system','font_scale','1.0')|Out-Null;Adb @('shell','am','force-stop',$pkg)|Out-Null
 if($Clear){Adb @('shell','pm','clear',$pkg)|Out-Null};Adb @('logcat','-c')|Out-Null
 Adb @('shell','am','start','-n',"$pkg/.MainActivity")|Out-Null;Start-Sleep -Milliseconds 4500
 $tree=Snapshot 'launcher';TapNode (FindNode $tree '^Mở bộ chọn vị trí$' $pkg);Start-Sleep -Seconds 1;Snapshot 'picker'
}
function PermissionChoice([string]$Choice,[int]$Delay=0){
 Start-Sleep -Milliseconds 1200
 $w=[Diagnostics.Stopwatch]::StartNew();do{$tree=Snapshot 'permission';$nodes=@($tree.SelectNodes('//node')|Where-Object{$_.package-eq'com.google.android.permissioncontroller'-and($_.text-match$Choice-or$_.'content-desc'-match$Choice-or$_.'resource-id'-match$Choice)});if($nodes.Count){break};Start-Sleep -Milliseconds 200}while($w.Elapsed.TotalSeconds-lt6)
 if($nodes.Count-ne 1){throw "Permission choice not unique: $Choice ($($nodes.Count))"};if($Delay){Start-Sleep -Seconds $Delay};TapNode $nodes[0]
}
function TapGps([xml]$Picker,[string]$Permission='none',[int]$Delay=0){
 TapNode (FindNode $Picker '^Dùng khu vực hiện tại$' $pkg)
 if($Permission-eq'allow'){PermissionChoice 'permission_allow_foreground_only_button|While using the app' $Delay}
 elseif($Permission-eq'deny'){PermissionChoice 'permission_deny_button|Don.t allow' $Delay;return}
 WaitLog 'D103_LOCATION_PHASE .*acquiringPosition' 7|Out-Null
 $owner=Get-Content (Join-Path $run 'device-owner.json') -Raw -Encoding utf8|ConvertFrom-Json
 if($owner.grpc_port -gt 0){
  $gpsEvidence="gps-$evidenceCase.json"
  & node (Join-Path $PSScriptRoot 'grpc-gps.mjs') $run 10.7769 106.7009 $gpsEvidence
  if($LASTEXITCODE-ne0){throw 'gRPC GPS injection failed'}
 }else{Adb @('emu','geo','fix','106.7009','10.7769')|Out-Null}
 $log=WaitLog 'D103_PICKER_GPS_RESULT' 9
 $m=[regex]::Match($log,'D103_PICKER_GPS_RESULT\s+(\{[^\r\n]+\})');if(-not$m.Success){throw 'GPS result payload missing'};$gps=$m.Groups[1].Value|ConvertFrom-Json
 if([math]::Abs($gps.latitude-10.7769)-gt.001-or[math]::Abs($gps.longitude-106.7009)-gt.001-or$gps.acquisition_ms-gt8000){throw 'GPS result outside fixture/deadline'}
}
function ScrollAndSnapshot([string]$Name){Adb @('shell','input','swipe','950','2050','950','650','450')|Out-Null;Start-Sleep -Milliseconds 500;Snapshot $Name}
function ConfirmSelection([xml]$Tree){
 $n=@($Tree.SelectNodes('//node')|Where-Object{$_.package-eq$pkg-and$_.'content-desc'-eq'Xác nhận vị trí'})
 if($n.Count-ne1){$Tree=ScrollAndSnapshot 'confirm-visible';$n=@($Tree.SelectNodes('//node')|Where-Object{$_.package-eq$pkg-and$_.'content-desc'-eq'Xác nhận vị trí'})}
 if($n.Count-ne1){throw 'Confirm not reachable'};TapNode $n[0];Start-Sleep -Milliseconds 700;$launcher=Snapshot 'launcher-result';$result=FindNode $launcher 'RESULT: CONFIRMED' $pkg
 $latMatch=[regex]::Match($result.'content-desc','LAT:\s*(-?\d+(?:\.\d+)?)');$lonMatch=[regex]::Match($result.'content-desc','LON:\s*(-?\d+(?:\.\d+)?)')
 if(-not$latMatch.Success-or-not$lonMatch.Success-or[math]::Abs(([double]$latMatch.Groups[1].Value)-10.7769)-gt.001-or[math]::Abs(([double]$lonMatch.Groups[1].Value)-106.7009)-gt.001){throw 'Launcher result mismatch'}
}
function ManualApply([xml]$Tree){
 $fields=@()
 for($attempt=1;$attempt-le3-and$fields.Count-lt2;$attempt++){
  $Tree=ScrollAndSnapshot "manual-visible-$attempt"
  $fields=@($Tree.SelectNodes('//node')|Where-Object{$_.package-eq$pkg-and$_.class-eq'android.widget.EditText'})
 }
 if($fields.Count-lt2){throw 'Manual fields not reachable'}
 TapNode $fields[0];Adb @('shell','input','text','10.7769')|Out-Null
 Adb @('shell','input','keyevent','61')|Out-Null;Adb @('shell','input','text','106.7009')|Out-Null
 Adb @('shell','input','keyevent','4')|Out-Null;Start-Sleep -Milliseconds 500
 $Tree=Snapshot 'manual-keyboard-closed'
 $values=@($Tree.SelectNodes('//node')|Where-Object{$_.package-eq$pkg-and$_.class-eq'android.widget.EditText'}|ForEach-Object{$_.text})
 if($values.Count-lt2-or$values[0]-ne'10.7769'-or$values[1]-ne'106.7009'){throw "Manual field mismatch: $($values-join',')"}
 TapNode (FindNode $Tree '^Áp dụng tọa độ$' $pkg);Start-Sleep -Milliseconds 500
 $Tree=Snapshot 'manual-applied'
 if($Tree.OuterXml-notmatch'Đã chọn vị trí'){throw 'Manual selected state missing'}
 return $Tree
}
function Manual([xml]$Tree){ConfirmSelection (ManualApply $Tree)}
try{
 $budgetPath=Join-Path $run 'input-budget.json'
 if(Test-Path $budgetPath){$budget=Get-Content $budgetPath -Raw|ConvertFrom-Json;if([DateTimeOffset]::UtcNow.AddMinutes(4)-ge[DateTimeOffset]::Parse($budget.deadline)){throw 'Insufficient approved time'}}
 switch($CaseId){
  'AER-02'{
   Adb @('shell','cmd','location','set-location-enabled','true')|Out-Null
   Adb @('shell','settings','put','secure','accessibility_enabled','0')|Out-Null;Adb @('shell','settings','put','secure','touch_exploration_enabled','0')|Out-Null
   Adb @('shell','settings','put','system','font_scale','1.0')|Out-Null;Adb @('shell','am','force-stop',$pkg)|Out-Null;Adb @('shell','pm','clear',$pkg)|Out-Null
   Adb @('shell','pm','grant',$pkg,'android.permission.ACCESS_COARSE_LOCATION')|Out-Null;Adb @('shell','pm','grant',$pkg,'android.permission.ACCESS_FINE_LOCATION')|Out-Null
   Adb @('logcat','-c')|Out-Null;Adb @('shell','am','start','-n',"$pkg/.MainActivity")|Out-Null;Start-Sleep -Milliseconds 4500
   $launcher=Snapshot 'launcher';TapNode (FindNode $launcher '^Mở bộ chọn vị trí$' $pkg);Start-Sleep -Seconds 1;$picker=Snapshot 'picker'
   TapGps $picker
   $selected=Snapshot 'gps-selected'
   if($selected.OuterXml-notmatch'Vị trí riêng tư đang chọn'){throw 'GPS selected state missing'}
  }
  'AER-03a'{Adb @('shell','cmd','location','set-location-enabled','true')|Out-Null;$picker=Base;TapGps $picker allow;ConfirmSelection (Snapshot 'gps-selected')}
  'AER-03b'{Adb @('shell','cmd','location','set-location-enabled','true')|Out-Null;$picker=Base;TapGps $picker allow 30;ConfirmSelection (Snapshot 'gps-selected')}
  'AER-04'{Adb @('shell','cmd','location','set-location-enabled','true')|Out-Null;$picker=Base;TapGps $picker deny;WaitLog 'D103_PICKER_GPS_ERROR' 5|Out-Null;Manual (Snapshot 'denied-error')}
  'AER-05'{
   Adb @('shell','cmd','location','set-location-enabled','true')|Out-Null;$picker=Base;TapGps $picker deny;WaitLog 'D103_PICKER_GPS_ERROR' 5|Out-Null
   $picker=Snapshot 'denied-once';TapGps $picker deny;WaitLog 'D103_PICKER_GPS_ERROR' 5|Out-Null
   $pkgState=Adb @('shell','dumpsys','package',$pkg);if($pkgState-notmatch'USER_FIXED'){throw 'Denied-forever USER_FIXED not observed'};Manual (Snapshot 'denied-forever')
  }
  'AER-06'{Adb @('shell','cmd','location','set-location-enabled','false')|Out-Null;$picker=Base;TapNode (FindNode $picker '^Dùng khu vực hiện tại$' $pkg);WaitLog 'D103_PICKER_GPS_ERROR' 5|Out-Null;Manual (Snapshot 'service-disabled')}
  'AER-07'{Adb @('shell','cmd','location','set-location-enabled','true')|Out-Null;Adb @('shell','pm','grant',$pkg,'android.permission.ACCESS_COARSE_LOCATION')|Out-Null;Adb @('shell','pm','grant',$pkg,'android.permission.ACCESS_FINE_LOCATION')|Out-Null;$picker=Base $false;TapGps $picker;ConfirmSelection (Snapshot 'gps-recovered')}
  'AER-08'{
   Adb @('shell','svc','wifi','disable')|Out-Null;Adb @('shell','svc','data','disable')|Out-Null;$picker=Base
   $offlineWatch=[Diagnostics.Stopwatch]::StartNew();$offline=$null;$offlineAttempt=0
   do{$offlineAttempt++;Start-Sleep -Milliseconds 800;$offline=Snapshot "network-fallback-$offlineAttempt";if($offline.OuterXml-match'Bản đồ chưa tải được' -and $offline.OuterXml-match'Thử tải lại bản đồ'){break}}while($offlineWatch.Elapsed.TotalSeconds-lt15)
   $offlineLog=Adb @('logcat','-d','-v','threadtime');if($offlineLog-notmatch'UnknownHostException|Unable to resolve host|SocketException|Failed host lookup'){throw 'No real map network failure tied to case'}
   if($offline.OuterXml-notmatch'Bản đồ chưa tải được'){throw 'Production map fallback not visible'}
   & node (Join-Path $PSScriptRoot 'grpc-screenshot.mjs') $run (Join-Path $out 'network-offline.png');if($LASTEXITCODE-ne0){throw 'Offline screenshot failed'}
   $selected=ManualApply $offline
   Adb @('shell','svc','wifi','enable')|Out-Null;Adb @('shell','svc','data','enable')|Out-Null
   $connectWatch=[Diagnostics.Stopwatch]::StartNew();do{$connect=Adb @('shell','dumpsys','connectivity');if($connect-match'VALIDATED'){break};Start-Sleep -Milliseconds 500}while($connectWatch.Elapsed.TotalSeconds-lt15)
   if($connect-notmatch'VALIDATED'){throw 'Network did not validate after restore'}
   $selected=Snapshot 'network-restored-before-retry';$retry=@($selected.SelectNodes('//node')|Where-Object{$_.package-eq$pkg-and($_.'content-desc'-eq'Thử tải lại bản đồ'-or$_.text-eq'Thử tải lại bản đồ')})
   if($retry.Count-ne1){Adb @('shell','input','swipe','950','650','950','2050','450')|Out-Null;Start-Sleep -Milliseconds 500;$selected=Snapshot 'network-restored-top';$retry=@($selected.SelectNodes('//node')|Where-Object{$_.package-eq$pkg-and($_.'content-desc'-eq'Thử tải lại bản đồ'-or$_.text-eq'Thử tải lại bản đồ')})}
   if($retry.Count-ne1){throw 'Retry map control not reachable after manual selection'};TapNode $retry[0]
   Start-Sleep -Seconds 10;$recovered=Snapshot 'network-recovered'
   if($recovered.OuterXml-match'Bản đồ chưa tải được' -or $recovered.OuterXml-notmatch'OpenStreetMap contributors'){throw 'Production map did not remain recovered after retry'}
   & node (Join-Path $PSScriptRoot 'grpc-screenshot.mjs') $run (Join-Path $out 'network-recovered.png');if($LASTEXITCODE-ne0){throw 'Recovery screenshot failed'}
   ConfirmSelection $recovered
  }
 }
 $status='OBSERVED_REVIEW_REQUIRED'
}catch{$reason=$_.Exception.Message}
finally{
 try{Adb @('logcat','-d','-v','threadtime','-s','flutter:I','AndroidRuntime:E','ActivityManager:E','*:S')|Set-Content (Join-Path $out 'logcat.txt') -Encoding utf8;Adb @('shell','dumpsys','package',$pkg)|Set-Content (Join-Path $out 'package.txt') -Encoding utf8;Adb @('shell','dumpsys','location')|Set-Content (Join-Path $out 'location.txt') -Encoding utf8}catch{}
 $commands|ConvertTo-Json -Depth 7|Set-Content (Join-Path $out 'commands.json') -Encoding utf8
 [ordered]@{case_id=$CaseId;evidence_case=$evidenceCase;started_at=$started;finished_at=(Get-Date).ToString('o');status=$status;reason=$reason;device='emulator-5556'}|ConvertTo-Json|Set-Content (Join-Path $out 'result.json') -Encoding utf8
}
if($status-eq'BLOCKED'){$reason;exit 1}
