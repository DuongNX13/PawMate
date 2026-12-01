param(
 [Parameter(Mandatory)][ValidatePattern('^closure-[0-9-]+-r[34]$')][string]$RunId,
 [Parameter(Mandatory)][ValidatePattern('^[a-zA-Z0-9_-]+$')][string]$Case,
 [Parameter(Mandatory)][string]$Package,
 [Parameter(Mandatory)][string]$ExpectedScreen,
 [Parameter(Mandatory)][string]$RecipeFile,
 [ValidateSet('ON','OFF')][string]$Collector='ON',
 [ValidateRange(10,150)][int]$JourneySeconds=120
)
$ErrorActionPreference='Stop'
. "$PSScriptRoot/Day103Checkpoint.ps1"
. "$PSScriptRoot/Get-Day103ScrollCoordinates.ps1"
$root=(Resolve-Path "$PSScriptRoot/../../..").Path;$day=Join-Path $root 'output-evidence/ui-v033-v034-runtime/day-103/android-emulator';$run="$day/$RunId";$out="$run/$Case"
if($Package-notmatch '^[a-zA-Z0-9_.]+$'){throw 'Invalid package'}
if(Test-Path $out){throw 'Preserve canary evidence'}
New-Item -ItemType Directory $out|Out-Null
$adb='C:/Users/duongnx/AppData/Local/Android/Sdk/platform-tools/adb.exe'
$actions=Get-Content -LiteralPath $RecipeFile -Raw|ConvertFrom-Json
$budget=Get-Content "$run/input-budget.json" -Raw|ConvertFrom-Json -DateKind String
if([DateTimeOffset]::UtcNow.AddSeconds(240)-ge [DateTimeOffset]::Parse($budget.deadline)){throw 'Insufficient approved input and cleanup time'}
$driverPath=switch($budget.input_method){
 'automated_native_gesture' {"$PSScriptRoot/native-gesture.mjs"}
 'automated_emulator_grpc_touch' {"$PSScriptRoot/grpc-touch.mjs"}
 default {throw "Unsupported frozen input method: $($budget.input_method)"}
}
if((Get-FileHash $driverPath).Hash-ne $budget.driver_sha256){throw 'Frozen driver changed'}
$phase='PREPARED';$record=$null;$observe=$null;$result='BLOCKED';$reason='';$sequence=0;$actionTrace=@()
function State([string]$Value){$script:phase=$Value;@{state=$Value;at=(Get-Date).ToString('o')}|ConvertTo-Json -Compress|Add-Content "$out/states.jsonl" -Encoding utf8}
function Adb([string[]]$Arguments){$value=& $adb -s emulator-5556 @Arguments;if($LASTEXITCODE-ne 0){throw "adb failed: $Arguments"};return ($value-join "`n")}
function DeviceUptimeMs {
 $value=((Adb @('shell','cat','/proc/uptime')) -split '\s+')[0]
 return [long]([double]::Parse($value,[Globalization.CultureInfo]::InvariantCulture)*1000)
}
function WaitExit($Process,[int]$Milliseconds){
 $clock=[Diagnostics.Stopwatch]::StartNew()
 while(-not $Process.WaitForExit(250)){if($clock.ElapsedMilliseconds-ge $Milliseconds){return $false}}
 return $true
}
function StartWorker([string]$Script,[string[]]$Arguments,[string]$Name){
 $i=[Diagnostics.ProcessStartInfo]::new((Get-Command pwsh).Source);$i.UseShellExecute=$false;$i.CreateNoWindow=$true;$i.RedirectStandardOutput=$true;$i.RedirectStandardError=$true
 foreach($arg in @('-NoProfile','-File',$Script)+$Arguments){$i.ArgumentList.Add($arg)}
 $p=[Diagnostics.Process]::Start($i)
 return @{process=$p;stdout=$p.StandardOutput.ReadToEndAsync();stderr=$p.StandardError.ReadToEndAsync();name=$Name}
}
function FinishWorker($Worker,[int]$Timeout){
 if(-not(WaitExit $Worker.process $Timeout)){throw "Worker deadline $($Worker.name)"}
 $Worker.stdout.Result|Set-Content "$out/$($Worker.name).stdout.log" -Encoding utf8;$Worker.stderr.Result|Set-Content "$out/$($Worker.name).stderr.log" -Encoding utf8
 if($Worker.process.ExitCode-ne 0){throw "Worker nonzero $($Worker.name)"}
}
$remote="/data/local/tmp/d103-$RunId-$Case-observer"
function CurrentTree {
 # Collector atomically replaces this fixed path every 500 ms. One read per
 # poll avoids the previous ls+cat ADB burst while preserving complete XML.
 try{return [xml](Adb @('shell','cat',"$remote/screen.xml"))}catch{return $null}
}
function WaitTree([string]$Label,[bool]$Focus,[long]$After,[string]$TargetPackage=$Package,[string]$Role='',[bool]$Actionable=$false,[int]$Limit=5000,$ExpectedAction=$null){
 $clock=[Diagnostics.Stopwatch]::StartNew()
 while($clock.ElapsedMilliseconds-lt $Limit){
  if($Collector-eq 'OFF'){
   $script:checkpointSequence++
   $checkpointCase="$Case-off-check-$checkpointSequence"
   & "$PSScriptRoot/Invoke-Day103Collector.ps1" -RunId $RunId -Case $checkpointCase -ExpectedPackage $TargetPackage|Out-Null
   $tree=[xml](Get-Content "$run/$checkpointCase/device/screen.xml" -Raw)
  }else{$tree=CurrentTree}
  if($tree){
   $ownerCase=if($Collector-eq 'OFF'){$checkpointCase}else{"$Case-observer"}
   try {
    $valueObservation=($null-ne $ExpectedAction-and $null-ne $ExpectedAction.expected_value)
    $target=Get-Day103CheckpointTarget -Tree $tree -RunId $RunId -CaseId $ownerCase -Package $TargetPackage -Label $Label -Role $Role -RequireFocus $Focus -RequireAction $Actionable -AllowFocusedEditValueObservation $valueObservation -AfterUptimeMs $After -Width $screenWidth -Height $screenHeight
    if($null-ne $ExpectedAction){
     try{AssertExpectedNode $target.node $ExpectedAction}
     catch{$script:lastCheckpointError=$_.Exception.Message;Start-Sleep -Milliseconds 150;continue}
    }
    return [pscustomobject]@{tree=$tree;target=$target}
   } catch {
    $script:lastCheckpointError=$_.Exception.Message
    # Preserve the last rejected live tree for first-failure diagnosis. The
    # same path is replaced locally; raw collector artifacts remain immutable.
    try{$tree.Save("$out/wait-rejected-$($script:sequence)-last.xml")}catch{}
    if($lastCheckpointError-match 'CHECKPOINT_IDENTITY|CHECKPOINT_NO_CLOCK|INVALID_|SEPARATE_ACTION_CHILD'){throw}
   }
  }
  if($Collector-eq 'OFF'){break}
  Start-Sleep -Milliseconds 350
 }
 throw "EXPECTED_STATE deadline: label=$Label focus=$Focus reason=$lastCheckpointError"
}
function AssertExpectedNode($Node,$Action){
 if($null-ne $Action.expected_value){
  $actual=[string]$Node.GetAttribute('text')
  if($actual.Normalize([Text.NormalizationForm]::FormC)-ne ([string]$Action.expected_value).Normalize([Text.NormalizationForm]::FormC)){throw "EXPECTED_VALUE mismatch: $actual"}
 }
 foreach($name in @('enabled','selected')){
  $property="expected_$name"
  if($null-ne $Action.$property){
   $actual=[string]$Node.GetAttribute($name)
   if($actual-ne ([bool]$Action.$property).ToString().ToLowerInvariant()){throw "EXPECTED_$($name.ToUpperInvariant()) mismatch: $actual"}
  }
 }
}
try{
 $size=Adb @('shell','wm','size')
 $sizes=[regex]::Matches($size,'(?:Physical|Override) size: (\d+)x(\d+)')
 if($sizes.Count-eq 0){throw 'Unknown physical viewport'}
 $screenWidth=[int]$sizes[$sizes.Count-1].Groups[1].Value;$screenHeight=[int]$sizes[$sizes.Count-1].Groups[2].Value
 $checkpointSequence=0;$lastCheckpointError='';$lastActionAt=DeviceUptimeMs
 foreach($item in $actions){if(-not $item.target_label-or -not $item.expected_label-or $item.kind-notin @('tap','double-tap','swipe','scroll','back')){throw 'Recipe must declare pre-action target and expected state'}}
 $bound=Adb @('shell','dumpsys','accessibility');$bound|Set-Content "$out/service-before.txt" -Encoding utf8
 $configured=Adb @('shell','settings','get','secure','enabled_accessibility_services')
 if($bound-notmatch 'Bound services:\{Service\[label=TalkBack[,\]]' -or $configured-notmatch 'com.google.android.marvin.talkback/com.google.android.marvin.talkback.TalkBackService'){throw 'TalkBack not bound/configured'}
 if((Adb @('shell','settings','get','secure','touch_exploration_enabled')).Trim()-ne '1'){throw 'Touch exploration off'}
 & "$PSScriptRoot/Invoke-Day103Collector.ps1" -RunId $RunId -Case "$Case-preflight" -ExpectedPackage $Package|Out-Null
 [xml]$before=Get-Content "$run/$Case-preflight/device/screen.xml" -Raw
 if(-not @($before.SelectNodes('/hierarchy/node/descendant-or-self::node')|Where-Object {$_.text-eq $ExpectedScreen-or $_.'content-desc'-eq $ExpectedScreen}).Count){throw 'Wrong screen; do not start action timer'}
 State PREPARED
 $captureClock=[Diagnostics.Stopwatch]::StartNew()
 $recordSeconds=[math]::Min(180,[math]::Max(30,$JourneySeconds+20))
 $record=StartWorker "$PSScriptRoot/Record-Day103Experiment.ps1" @('-RunId',$RunId,'-Case',"$Case-video",'-Seconds',[string]$recordSeconds) recorder
 if($Collector-eq 'ON'){
 $observe=StartWorker "$PSScriptRoot/Invoke-Day103Collector.ps1" @('-RunId',$RunId,'-Case',"$Case-observer",'-ExpectedPackage',$Package,'-Mode','observe','-Seconds',[string]$recordSeconds) observer
 $ready=[Diagnostics.Stopwatch]::StartNew()
 while($ready.Elapsed.TotalSeconds-lt 15){
  $r=& $adb -s emulator-5556 shell "cat $remote/screen.xml.events.jsonl 2>/dev/null"
  if(($r-join '')-match '"stage":"READY"'){break};Start-Sleep -Milliseconds 200
 }
 if(($r-join '')-notmatch '"stage":"READY"'){throw 'PRECONDITION_NOT_MET collector not READY'}
 }
 # Decode an actual first frame before dispatch; a recorder PID/file is not enough.
 $decode=[Diagnostics.Stopwatch]::StartNew();$decoded=$false
 while($decode.Elapsed.TotalSeconds-lt 15){
  if(Test-Path "$run/$Case-video/ready.json"){
   $proof=Get-Content "$run/$Case-video/ready.json" -Raw|ConvertFrom-Json
   if($proof.status-in @('STREAM_FRAME_DECODED','HOST_WINDOW_FRAME_DECODED','GRPC_FRAME_DECODED') -and $proof.decoder_exit-eq 0 -and (Test-Path "$run/$Case-video/first-frame.png")){$decoded=$true;break}
  };Start-Sleep -Milliseconds 300
 }
 if(-not $decoded){throw 'PRECONDITION_NOT_MET no decoded recorder frame'}
 if($captureClock.Elapsed.TotalSeconds+$JourneySeconds+5-ge $recordSeconds){throw 'PRECONDITION_NOT_MET insufficient complete capture window'}
 State CAPTURE_READY
 $journey=[Diagnostics.Stopwatch]::StartNew()
 foreach($action in $actions){
  if([DateTimeOffset]::UtcNow-ge [DateTimeOffset]::Parse($budget.deadline)){throw 'Approved input deadline'}
  if($journey.Elapsed.TotalSeconds-ge $JourneySeconds-or $captureClock.Elapsed.TotalSeconds-ge ($recordSeconds-10)){throw 'Journey/capture cap'}
 $sequence++;$recipeName="$Case-action-$sequence"
  if($null-ne $action.pre_settle_ms){
   $settle=[int]$action.pre_settle_ms
   if($settle-lt 0-or $settle-gt 2000){throw 'Invalid pre_settle_ms'}
   Start-Sleep -Milliseconds $settle
  }
  $targetPackage=if($action.target_package){[string]$action.target_package}else{$Package}
  # A single TalkBack touch explores headings/static text as well as controls.
  # Only activation (double tap) requires an actionable target.
  # App actions must already carry accessibility focus before activation.
  # Gboard direct-touch typing establishes key focus on the first tap and
  # activates it on the second tap of the same native double-tap gesture; its
  # authoritative oracle is the resulting EditText value.
  $requiresPriorFocus=($action.kind-eq 'double-tap'-and $targetPackage-eq $Package)
  $pre=WaitTree $action.target_label $requiresPriorFocus $lastActionAt $targetPackage ([string]$action.target_role) ($action.kind-eq 'double-tap')
  $pre.tree.Save("$out/$recipeName.before.xml")
  if($budget.input_method-eq 'automated_emulator_grpc_touch'){
   # EmulatorController.sendTouch consumes physical display coordinates.
   $x=[int][math]::Round($pre.target.center_x);$y=[int][math]::Round($pre.target.center_y)
   # TalkBack activates the currently accessibility-focused app control with
   # a position-independent double-tap. Dispatch app activations in a stable
   # top-area point so an IME appearing after the first tap cannot receive the
   # second tap and type a stray digit. The focused target is proven above.
   if($action.kind-eq 'double-tap'-and $targetPackage-eq $Package){
    $x=[int][math]::Round($screenWidth*0.5)
    $y=[int][math]::Round($screenHeight*0.15)
   }
   if($targetPackage-eq 'com.google.android.inputmethod.latin'){
    $one=@($pre.tree.SelectNodes('/hierarchy/windows/window/node/descendant-or-self::node')|Where-Object {$_.GetAttribute('package')-eq $targetPackage-and $_.GetAttribute('content-desc')-eq '1'})
    $four=@($pre.tree.SelectNodes('/hierarchy/windows/window/node/descendant-or-self::node')|Where-Object {$_.GetAttribute('package')-eq $targetPackage-and $_.GetAttribute('content-desc')-eq '4'})
    if($one.Count-ne 1-or $four.Count-ne 1-or $one[0].GetAttribute('bounds')-notmatch '^\[(-?\d+),(-?\d+)\]\[(-?\d+),(-?\d+)\]$'){throw 'INVALID_IME_CALIBRATION_ROW_ONE'}
    $oneTop=[int]$Matches[2]
    if($four[0].GetAttribute('bounds')-notmatch '^\[(-?\d+),(-?\d+)\]\[(-?\d+),(-?\d+)\]$'){throw 'INVALID_IME_CALIBRATION_ROW_FOUR'}
    $imeRowDelta=[int]$Matches[2]-$oneTop
    if($imeRowDelta-le 0-or $imeRowDelta-gt 300){throw 'INVALID_IME_CALIBRATION_DELTA'}
    $calibrationPath=Join-Path $run 'gboard-touch-calibration/result.json'
    if(-not(Test-Path $calibrationPath)){throw 'MISSING_IME_TOUCH_CALIBRATION'}
    $calibration=Get-Content $calibrationPath -Raw|ConvertFrom-Json
    if($calibration.status-ne 'PASS'-or $calibration.attempts[-1].value-ne '1'){throw 'INVALID_IME_TOUCH_CALIBRATION'}
    $rowIndex=switch([string]$action.target_label){
     {$_-in @('1','2','3','Dash')} {0;break}
     {$_-in @('4','5','6','Space')} {1;break}
     {$_-in @('7','8','9','Delete')} {2;break}
     {$_-in @(',','0','.','Done')} {3;break}
     default {throw "UNMAPPED_IME_KEY $($action.target_label)"}
    }
    # The first numeric row is the only row whose API 36 accessibility bounds
    # were observed one row low during IME animation. Use the measured native
    # point for that row; after the keyboard settles, rows 2-4 match their live
    # checkpoint centers (the row-4 counterfactual otherwise typed 8 for 0).
    $y=if($rowIndex-eq 0){[int]$calibration.attempts[-1].y}else{[int][math]::Round($pre.target.center_y)}
    if($y-lt 0-or $y-ge $screenHeight){throw 'INVALID_IME_LOCAL_COORDINATE'}
   }
  }else{
   # The legacy emulator console event path consumes the 0..32767 ABS range.
   $x=[int][math]::Round($pre.target.center_x/($screenWidth-1)*32767);$y=[int][math]::Round($pre.target.center_y/($screenHeight-1)*32767)
  }
  # Only pixel targets from a newly validated checkpoint enter the frozen driver.
  $recipe=@{id=$recipeName;kind=$action.kind;x=$x;y=$y;source_checkpoint="$Case/$recipeName.before.xml"}
  if($action.kind-eq 'swipe'){
   if($action.direction-notin @('next','previous')){throw 'Swipe must declare next/previous'}
   # TalkBack next/previous is position-independent. Keep it out of the
   # Android bottom-gesture exclusion zone even when the focused node is low.
   if($budget.input_method-eq 'automated_emulator_grpc_touch'){
    $recipe.x=if($action.direction-eq 'next'){[int]($screenWidth*0.35)}else{[int]($screenWidth*0.65)};$recipe.y=[int]($screenHeight*0.5)
    $recipe.end_x=if($action.direction-eq 'next'){[int]($screenWidth*0.65)}else{[int]($screenWidth*0.35)};$recipe.end_y=[int]($screenHeight*0.5)
   }else{
    $recipe.x=if($action.direction-eq 'next'){12000}else{22000};$recipe.y=16000
    $recipe.end_x=if($action.direction-eq 'next'){22000}else{12000};$recipe.end_y=16000
   }
  }
  if($action.kind-eq 'scroll'){
   if($action.direction-notin @('up','down')){throw 'Scroll must declare up/down'}
   if($budget.input_method-eq 'automated_emulator_grpc_touch'){
    $coordinates=Get-Day103ScrollCoordinates -Target $pre.target -Width $screenWidth -Height $screenHeight -Direction $action.direction
    foreach($key in $coordinates.Keys){$recipe[$key]=$coordinates[$key]}
   }else{
    $startY=if($action.direction-eq 'up'){23000}else{8000};$endY=if($action.direction-eq 'up'){8000}else{23000}
    $recipe.x=12000;$recipe.y=$startY;$recipe.end_x=12000;$recipe.end_y=$endY
    $recipe.x2=22000;$recipe.y2=$startY;$recipe.end_x2=22000;$recipe.end_y2=$endY
   }
  }
  $recipe|ConvertTo-Json|Set-Content "$out/$recipeName.json" -Encoding utf8
  State ACTION_STARTED
  & node $driverPath $run "$out/$recipeName.json" 1> "$out/$recipeName.stdout.log" 2> "$out/$recipeName.stderr.log"
  if($LASTEXITCODE-ne 0){throw 'Input driver failed'}
  $lastActionAt=DeviceUptimeMs
  $expectedPackage=if($action.expected_package){[string]$action.expected_package}else{$Package}
  # Flutter may rebuild duplicate semantics during the scroll animation.
  # Preserve strict uniqueness but allow the tree to settle before failure.
  $postLimit=if($action.kind-eq 'scroll'){12000}else{5000}
  $post=WaitTree $action.expected_label ([bool]$action.focus) $lastActionAt $expectedPackage ([string]$action.expected_role) $false $postLimit $action
  AssertExpectedNode $post.target.node $action
  $post.tree.Save("$out/$recipeName.after.xml")
  $driverEvidenceName=if($budget.input_method-eq 'automated_emulator_grpc_touch'){"grpc-gesture-$recipeName.json"}else{"gesture-$recipeName.json"}
  $driverEvidencePath="$run/$driverEvidenceName"
  if(-not(Test-Path $driverEvidencePath)){throw 'Missing raw driver evidence'}
  $driverEvidence=Get-Content $driverEvidencePath -Raw|ConvertFrom-Json
  if($driverEvidence.input_method-ne $budget.input_method -or $driverEvidence.exit_code-ne 0 -or $driverEvidence.recipe.id-ne $recipeName){throw 'Raw driver evidence identity mismatch'}
  $trace=[ordered]@{action_id=$recipeName;sequence=$sequence;gesture=$action.kind;input_method=$budget.input_method;target=@{label=$action.target_label;package=$targetPackage;role=[string]$action.target_role;window_id=$pre.target.window_id;bounds=[string]$pre.target.node.GetAttribute('bounds')};before_uptime_ms=$pre.target.capture_uptime_ms;dispatch_finished_uptime_ms=$lastActionAt;after_uptime_ms=$post.target.capture_uptime_ms;driver_evidence=@{path=$driverEvidenceName;sha256=(Get-FileHash $driverEvidencePath).Hash;bytes=(Get-Item $driverEvidencePath).Length};before_tree="$Case/$recipeName.before.xml";after_tree="$Case/$recipeName.after.xml";outcome=@{label=$action.expected_label;package=$expectedPackage;role=[string]$action.expected_role;window_id=$post.target.window_id;bounds=[string]$post.target.node.GetAttribute('bounds');value=[string]$post.target.node.GetAttribute('text');enabled=[string]$post.target.node.GetAttribute('enabled');selected=[string]$post.target.node.GetAttribute('selected');accessibility_focused=[string]$post.target.node.GetAttribute('accessibility-focused')}}
  $script:actionTrace+=,$trace
  $trace|ConvertTo-Json -Depth 7 -Compress|Add-Content "$out/action-checkpoints.jsonl" -Encoding utf8
  State EXPECTED_STATE
 }
 if($observe){FinishWorker $observe 210000}
 FinishWorker $record 210000
 $after=Adb @('shell','dumpsys','accessibility');$after|Set-Content "$out/service-after.txt" -Encoding utf8
 if($after-notmatch 'Bound services:\{Service\[label=TalkBack[,\]]'){throw 'TalkBack dropped'}
 Adb @('logcat','-d','-v','threadtime')|Set-Content "$out/logcat.txt" -Encoding utf8
 State REVIEWED
 $result='MACHINE_ORACLES_MET_VISUAL_REVIEW_REQUIRED'
}catch{$reason=$_.Exception.Message;Write-Output $reason}
finally{
 foreach($worker in @($observe,$record)){
  if($worker-and -not $worker.process.HasExited){
   # Workers own bounded device/recorder lifetimes. Allow their cleanup, never kill unrelated processes.
   if(-not(WaitExit $worker.process 210000)){$result='BLOCKED';$reason+='; worker cleanup deadline'}
  }
  if($worker-and $worker.stdout.IsCompleted){$worker.stdout.Result|Set-Content "$out/$($worker.name).stdout.log" -Encoding utf8;$worker.stderr.Result|Set-Content "$out/$($worker.name).stderr.log" -Encoding utf8}
 }
 State CLOSED
 $actionTrace|ConvertTo-Json -Depth 8|Set-Content "$out/action-trace.json" -Encoding utf8
 @{status=$result;reason=$reason;actions_attempted=$sequence;collector_mode=$Collector;finished_at=(Get-Date).ToString('o')}|ConvertTo-Json|Set-Content "$out/result.json" -Encoding utf8
}
if($result-eq 'BLOCKED'){exit 1}
