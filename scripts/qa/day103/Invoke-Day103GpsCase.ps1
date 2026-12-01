param(
 [Parameter(Mandatory)][string]$RunId,
 [Parameter(Mandatory)][string]$CaseId,
 [ValidatePattern('^[a-z0-9-]+$')][string]$Attempt='first'
)
$ErrorActionPreference='Stop'
if($RunId -notmatch '^closure-[0-9-]+-r3$' -or $CaseId -notmatch '^AER-0[2-8]$'){throw 'Invalid case identity'}
$root=(Resolve-Path "$PSScriptRoot/../../..").Path
$run=Join-Path $root "output-evidence/ui-v033-v034-runtime/day-103/android-emulator/$RunId"
$out=Join-Path $run "$CaseId-$Attempt"
if(Test-Path $out){throw 'Preserve existing case evidence'}
New-Item -ItemType Directory -Path $out|Out-Null
$adb='C:/Users/duongnx/AppData/Local/Android/Sdk/platform-tools/adb.exe'
$pkg='com.pawmate.pawmate_mobile'
$commands=[Collections.Generic.List[object]]::new()
function Adb([string[]]$Arguments){
 $started=(Get-Date).ToString('o');$stdout=& $adb -s emulator-5556 @Arguments 2>&1;$code=$LASTEXITCODE
 $commands.Add([ordered]@{args=$Arguments;started_at=$started;finished_at=(Get-Date).ToString('o');exit_code=$code;stdout=($stdout-join "`n")})
 if($code-ne 0){throw "ADB nonzero: $($Arguments -join ' ')"}
 return ($stdout-join "`n")
}
function Screen {
 Adb @('shell','uiautomator','dump','/sdcard/d103-case.xml')|Out-Null
 $xml=[xml](Adb @('shell','cat','/sdcard/d103-case.xml'))
 return $xml
}
function TapLabel([string]$Label){
 $watch=[Diagnostics.Stopwatch]::StartNew();$nodes=@();$xml=$null
 do{
  $xml=Screen
  $nodes=@($xml.SelectNodes('//node')|Where-Object {$_.package-eq $pkg -and ($_.'content-desc'-eq $Label -or $_.text-eq $Label)})
  if($nodes.Count-eq 1){break}
  Start-Sleep -Milliseconds 300
 }while($watch.Elapsed.TotalSeconds-lt 6)
 if($nodes.Count-ne 1){throw "Expected unique visible label $Label, got $($nodes.Count)"}
 $bounds=@([regex]::Matches($nodes[0].bounds,'\d+')|ForEach-Object {[int]$_.Value})
 Adb @('shell','input','tap',([string][int](($bounds[0]+$bounds[2])/2)),([string][int](($bounds[1]+$bounds[3])/2)))|Out-Null
 return $xml
}
function TapLabelFromTree([xml]$Tree,[string]$Label){
 $nodes=@($Tree.SelectNodes('//node')|Where-Object {$_.package-eq $pkg -and ($_.'content-desc'-eq $Label -or $_.text-eq $Label)})
 if($nodes.Count-ne 1){throw "Expected unique label in frozen tree $Label, got $($nodes.Count)"}
 $bounds=@([regex]::Matches($nodes[0].bounds,'\d+')|ForEach-Object {[int]$_.Value})
 Adb @('shell','input','tap',([string][int](($bounds[0]+$bounds[2])/2)),([string][int](($bounds[1]+$bounds[3])/2)))|Out-Null
}
$started=(Get-Date).ToString('o');$status='BLOCKED';$reason=''
try{
 $budget=Get-Content (Join-Path $run 'input-budget.json') -Raw -Encoding UTF8|ConvertFrom-Json
 if([DateTimeOffset]::UtcNow.AddMinutes(2)-ge [DateTimeOffset]::Parse($budget.deadline)){throw 'Insufficient approved time'}
 if($CaseId-ne 'AER-02'){throw 'Only AER-02 implemented; no other case can be claimed'}
 (Adb @('shell','dumpsys','accessibility'))|Set-Content (Join-Path $out 'accessibility-before.txt') -Encoding UTF8
 Adb @('shell','settings','put','secure','accessibility_enabled','0')|Out-Null
 Adb @('shell','settings','put','secure','touch_exploration_enabled','0')|Out-Null
 Adb @('shell','settings','put','system','font_scale','1.0')|Out-Null
 Adb @('shell','am','force-stop',$pkg)|Out-Null
 Adb @('shell','pm','clear',$pkg)|Out-Null
 Adb @('shell','cmd','location','set-location-enabled','true')|Out-Null
 Adb @('shell','pm','grant',$pkg,'android.permission.ACCESS_COARSE_LOCATION')|Out-Null
 Adb @('shell','pm','grant',$pkg,'android.permission.ACCESS_FINE_LOCATION')|Out-Null
 Adb @('logcat','-c')|Out-Null
 Adb @('shell','am','start','-n',"$pkg/.MainActivity")|Out-Null
 Start-Sleep -Seconds 2
 TapLabel 'Mở bộ chọn vị trí'|Out-Null
 Start-Sleep -Seconds 1
 $before=Screen;$before.Save((Join-Path $out 'before-gps.xml'))
 # Reuse the frozen tree. A second UiAutomation connection immediately before
 # GPS caused the fresh API35 canary to ANR before location injection.
 TapLabelFromTree $before 'Dùng khu vực hiện tại'
 $phaseWatch=[Diagnostics.Stopwatch]::StartNew();$phaseObserved=$false
 while($phaseWatch.Elapsed.TotalSeconds-lt 5){
  $recent=Adb @('logcat','-d','-v','brief')
  if($recent-match 'D103_LOCATION_PHASE .*acquiringPosition'){$phaseObserved=$true;break}
  Start-Sleep -Milliseconds 200
 }
 if(-not $phaseObserved){throw 'GPS acquisition phase not observed before inject'}
 Adb @('emu','geo','fix','106.7009','10.7769')|Out-Null
 $resultWatch=[Diagnostics.Stopwatch]::StartNew();$terminal=''
 while($resultWatch.Elapsed.TotalSeconds-lt 9){
  $terminal=Adb @('logcat','-d','-v','brief')
  if($terminal-match 'D103_PICKER_GPS_RESULT' -or $terminal-match 'D103_PICKER_GPS_ERROR'){break}
  Start-Sleep -Milliseconds 200
 }
 (Adb @('logcat','-d','-v','threadtime'))|Set-Content (Join-Path $out 'logcat.txt') -Encoding UTF8
 (Adb @('shell','dumpsys','location'))|Set-Content (Join-Path $out 'location.txt') -Encoding UTF8
 $log=Get-Content (Join-Path $out 'logcat.txt') -Raw -Encoding UTF8
 $match=[regex]::Match($log,'D103_PICKER_GPS_RESULT\s+(\{[^\r\n]+\})')
 if(-not $match.Success){throw 'No production GPS result in 9-second observation'}
 $gps=$match.Groups[1].Value|ConvertFrom-Json
 if([math]::Abs($gps.latitude-10.7769)-gt 0.001 -or [math]::Abs($gps.longitude-106.7009)-gt 0.001){throw "Injected location mismatch: $($gps.latitude),$($gps.longitude)"}
 if($gps.acquisition_ms-gt 8000){throw "GPS deadline exceeded: $($gps.acquisition_ms)"}
 $after=Screen;$after.Save((Join-Path $out 'after-gps.xml'))
 & $adb -s emulator-5556 exec-out screencap -p 1> (Join-Path $out 'after-gps.png') 2> (Join-Path $out 'screencap.stderr.log')
 if($LASTEXITCODE-ne 0){throw 'Post-result screencap failed'}
 if($after.OuterXml -notmatch 'Vị trí riêng tư đang chọn' -or $after.OuterXml -notmatch '10\.7768983' -or $after.OuterXml -notmatch '106\.7009'){throw 'Selected marker/coordinate state not visible'}
 $status='OBSERVED_REVIEW_REQUIRED'
}catch{$reason=$_.Exception.Message}
finally{
 $commands|ConvertTo-Json -Depth 7|Set-Content (Join-Path $out 'commands.json') -Encoding UTF8
 [ordered]@{case_id=$CaseId;started_at=$started;finished_at=(Get-Date).ToString('o');status=$status;reason=$reason;device='emulator-5556';fixture=@{latitude=10.7769;longitude=106.7009};confirm_not_tapped=$true}|ConvertTo-Json -Depth 5|Set-Content (Join-Path $out 'result.json') -Encoding UTF8
}
if($status-eq 'BLOCKED'){Write-Output $reason;exit 1}
