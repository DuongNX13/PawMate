param([ValidateSet('Fixture','Device')][string]$Mode='Fixture',[switch]$StreamCorrection)
$ErrorActionPreference='Stop'
$qaDir=$PSScriptRoot
$entryPath=$PSCommandPath
$basePath=Join-Path $qaDir 'Invoke-DiscussionR59Correction.ps1'
$baseSha=(Get-FileHash -Algorithm SHA256 -LiteralPath $basePath).Hash.ToLowerInvariant()
if($baseSha -cne 'bcffa2612b38e7c9647e41e89bb0782c9763ac55986c61d7608cbf0fcaa514ea'){throw 'Pinned lifecycle template drift'}
$base=[IO.File]::ReadAllText($basePath).Replace("`r`n","`n")
function Section([string]$start,[string]$end){
 $a=$base.IndexOf($start,[StringComparison]::Ordinal)
 if($a -lt 0){throw "Lifecycle start marker missing: $start"}
 $b=if($end){$base.IndexOf($end,$a,[StringComparison]::Ordinal)}else{$base.Length}
 if($b -le $a){throw "Lifecycle end marker missing: $end"}
 $base.Substring($a,$b-$a)
}
$preamble=(Section '# Native touch only;' '. "$PSScriptRoot/DiscussionContinuityOracle.ps1"').Replace('$PSScriptRoot','$qaDir').
 Replace('closure-20261118-r59-build-c1','closure-20261118-r61-build').Replace('$r58=','$previousRun=').
 Replace('closure-20261118-r58-c1','closure-20261118-r60-c2').Replace('closure-20261118-r59-c1','closure-20261118-r61').
 Replace('d122-r59-c1-','d122-r61-')
$shared=(Section 'function NavTop(' 'function TestDiscussionFixture')+(Section 'function LogicalViewport(' 'function Case(')
if($StreamCorrection){
 $priorCapture=(Section 'function Capture(' 'function LaunchStatus(').Replace('d122-r59-c1-','d122-r61-')
 if(-not $preamble.Contains($priorCapture)){throw 'Capture block boundary drift'}
 $streamCapture=@'
function Capture([string]$name,[switch]$png) {
 TimeLeft
 $remote="/data/local/tmp/d122-r61-c1-$name.xml"
 $failure=$null
 try {
  $dump=A @('shell','uiautomator','dump',$remote) 9000
  Raw "$name.uiautomator.txt" $dump
  $raw=A @('shell','cat',$remote)
  Raw "$name.xml" $raw
  $tree=ParseNativeHierarchy $raw $name
  if($png){WriteRescueFrame $name}
 }catch{$failure=$_}
 finally{
  try{$null=A @('shell','rm','-f',$remote)}catch{if(-not $failure){$failure=$_}}
 }
 if($failure){throw $failure}
 return $tree
}
function WriteRescueFrame([string]$name){
 $argv=@('-s',$serial,'exec-out','screencap','-p')
 $p=[Diagnostics.Process]::new()
 $p.StartInfo.FileName=$adb;$p.StartInfo.UseShellExecute=$false;$p.StartInfo.CreateNoWindow=$true
 $p.StartInfo.RedirectStandardOutput=$true;$p.StartInfo.RedirectStandardError=$true
 foreach($arg in $argv){$p.StartInfo.ArgumentList.Add($arg)}
 $file=[IO.File]::Open("$out/$name.png",[IO.FileMode]::CreateNew)
 $start=[DateTimeOffset]::UtcNow.ToString('o');$exitCode=$null;$stderr=''
 try{
  $null=$p.Start()
  $copy=$p.StandardOutput.BaseStream.CopyToAsync($file)
  $err=$p.StandardError.ReadToEndAsync()
  if(-not $p.WaitForExit(12000)){$p.Kill();$null=$p.WaitForExit(1500);throw 'Owned PNG stream ADB timeout'}
  if(-not $copy.Wait(1000) -or -not $err.Wait(1000)){throw 'PNG stream pipe did not drain'}
  $exitCode=$p.ExitCode;$stderr=$err.GetAwaiter().GetResult().Trim()
  if($exitCode -ne 0 -or $file.Length -lt 1024){throw "Native PNG stream failed: exit $exitCode, bytes $($file.Length), $stderr"}
 }finally{
  $file.Dispose();$p.Dispose()
  $journal.Add(@{argv=$argv;start=$start;finish=[DateTimeOffset]::UtcNow.ToString('o');exit_code=$exitCode;stderr=$stderr})
 }
}

'@
 $preamble=$preamble.Replace($priorCapture,$streamCapture).Replace('closure-20261118-r61"','closure-20261118-r61-c1"').Replace('d122-r61-avd','d122-r61-c1-avd')
}
$admission=(Section '$build=Get-Content "$prior/apk.json"' '$firstRun=').Replace('$r58','$previousRun').
 Replace('537690811d75969333185c3b2893a78c4fb28373c67f6e830597dd60fc6b12d8','c9e4131bc5d90fe667a07f384dcd0ae3c38734c9497b990a5902f0f52d7f16a2').
 Replace('R58-c1','R60-c2')
$admission+=@'

if(-not $previous.cleanup.owned_stop.ports_absent -or $previous.run_error -or $previous.cases_complete -ne 3 -or
 (Get-Day122ConfigHash "$repo/$($build.fixture_part.path)") -cne $build.fixture_part.sha256){throw 'Previous closure or QA part not verified'}

'@
if($StreamCorrection){$admission+=@'

$first="$repo/output-evidence/ui-v033-v034-runtime/day-122/closure-20261118-r61"
foreach($pin in @(
 @('terminal.json','51fc8c9834c376cd0866ba8afc1087f5b70faf7e655b512431b8d0d85a76612c'),
 @('dispatch.json','bc2baaa877f45a842cdf86bf9fd6de4aa7bba78dfc4205f2d3f5f9a53cd42e6d'),
 @('commands.json','7761a16394fba6c7417ea39fa9b99d0c96275086535853d434298754d2b4bb1c'),
 @('ANDROID-DT-04-360x800-initial-top.xml','2d774282dc54c0dd323f3c2d031c35dfac66b6ee499beF562370001af287450b')
)){
 if((Get-Day122ConfigHash "$first/$($pin[0])") -cne $pin[1].ToLowerInvariant()){throw 'First frame failure evidence changed'}
}
$original=Get-Content "$first/terminal.json" -Raw -Encoding UTF8 | ConvertFrom-Json
if($original.cases_complete -ne 0 -or $original.cleanup.owned_stop.decision -cne 'PASS' -or
 -not $original.cleanup.owned_stop.serial_absent -or -not $original.cleanup.owned_stop.ports_absent -or
 -not $original.cleanup.original_gate_unchanged -or -not $original.cleanup.original_avd_unchanged){throw 'Original clone stop not verified'}

'@}
$lifecycle=(Section "AdmitDevice`n" '').Replace('$PSCommandPath','$entryPath').Replace('$PSScriptRoot','$qaDir').
 Replace('DiscussionContinuityOracle.ps1','RescueStateR61Oracle.ps1').
 Replace('DISCUSSION_CAPTURED_REVIEW_REQUIRED','RESCUE_STATE_CAPTURED_REVIEW_REQUIRED').
 Replace('P2-08 canonical discussion 360/390/430; only native scrolling, no taps or cloud','DT-04/DT-05 canonical Rescue 360/390; native scroll and one state action per case, offline').
 Replace('Native discussion','Native Rescue state').
 Replace(",@{dp='430x932';w=1290;h=2796}",'').
 Replace('Case "ANDROID-P2-08-$($viewport.dp)" $viewport.w $viewport.h','foreach($family in @("DT-04","DT-05")){Case "ANDROID-$family-$($viewport.dp)" $viewport.w $viewport.h $family}').
 Replace('$complete -ne 3','$complete -ne 4').
 Replace('runner_sha=(Get-Day122ConfigHash $entryPath);','runner_sha=(Get-Day122ConfigHash $entryPath); lifecycle_template_sha=$baseSha; lifecycle_sha=$effectiveSha;')
if($lifecycle.Contains('ANDROID-P2-08') -or $lifecycle.Contains('430x932')){throw 'Unexpected inherited case scope'}
$casesCode=@'
. "$qaDir/RescueStateR61Oracle.ps1"
TestRescueOracle
if($Mode -eq 'Fixture'){
 if($StreamCorrection){
  $first="$repo/output-evidence/ui-v033-v034-runtime/day-122/closure-20261118-r61"
  $name='ANDROID-DT-04-360x800'
  $tree=ParseNativeHierarchy ([IO.File]::ReadAllText("$first/$name-initial-top.xml")) $name
  $display=[IO.File]::ReadAllText("$first/$name-display.txt")
  $proof=RescueRead $tree 1080 2400 (StatusBottom $display 1080) (NavTop $display 1080 2400)
  if(-not (RescueAtTop $proof $proof)){throw 'Archived Android initial body does not match oracle'}
  Write-Output 'Archived Android XML: full heading, subtitle, privacy card, and fixed Rescue tab PASS; zero-byte PNG not accepted'
 }
 return
}

function RescueSwipe($body,[int]$w,[bool]$towardTop){
 $x=[int]($w*0.66);$span=$body[3]-$body[1]
 $from=$body[1]+[int]($span*0.74);$to=$body[1]+[int]($span*0.36)
 if($towardTop){$from,$to=$to,$from}
 $null=A @('shell','input','touchscreen','swipe',"$x","$from","$x","$to",'600')
}
function Case([string]$id,[int]$w,[int]$h,[string]$family){
 $sw=[Diagnostics.Stopwatch]::StartNew()
 $row=@{id=$id;family=$family;physical=@($w,$h);dp=@(LogicalViewport $w $h);apk_sha256=$build.apk.sha256;status='NOT_CAPTURED'}
 $stages=[Collections.Generic.List[string]]::new()
 $initial=$null;$started=$false
 try {
  Raw "$id-clock-start.txt" (A @('shell','date','+%s.%N'))
  $null=A @('shell','log','-p','i','-t','D122_R61',"BEGIN:${id}");$started=$true
  $null=A @('shell','am','force-stop',$pkg)
  $launched=A @('shell','am','start','-W','-n',"$pkg/.MainActivity")
  Raw "$id-am-start.txt" $launched
  if(-not (LaunchStatus $launched)){throw 'QA launch not acknowledged'}
  $pidBefore=A @('shell','pidof',$pkg)
  if($pidBefore -cnotmatch '^\d+$'){throw 'Application PID not unique'}
  $row.app_pid=[int]$pidBefore
  $window=A @('shell','dumpsys','window','displays')
  Raw "$id-display.txt" $window
  $top=StatusBottom $window $w;$navTop=NavTop $window $w $h
  $readNext={param($step)
   $name="$id-$step"
   $tree=Capture $name -png
   $stages.Add($step)
   $proof=RescueRead $tree $w $h $top $navTop
   Save "$name-oracle" $proof
   if($initial){RescueNavStable $initial $proof}
   return $proof
  }
  $initial=& $readNext 'initial-top'
  if(-not (RescueAtTop $initial $initial) -or $initial.landmarks.heading.bounds[1]-$initial.body[1] -gt 108 -or
     $initial.landmarks.marker.selected -or $initial.landmarks.collapse.full -or $initial.landmarks.close.full){
   throw 'Fresh, unselected and unexpanded true-top geometry not established'
  }
  $stage=$initial
  $targetKey=if($family -ceq 'DT-04'){'expand'}else{'marker'}
  for($i=1;$i -le 7 -and -not $stage.landmarks[$targetKey].full;$i++){
   TimeLeft;RescueSwipe $stage.body $w $false
   $stage=& $readNext "seek-$i"
  }
  $target=$stage.landmarks[$targetKey]
  if(-not $target.full -or -not $target.enabled -or $target.selected){throw "Native target not actionable: $targetKey"}
  $b=$target.bounds;$x=[int](($b[0]+$b[2])/2);$y=[int](($b[1]+$b[3])/2)
  $row.action=@{type='android-touchscreen-tap';label=$target.label;target=$b;point=@($x,$y);before=$stages[-1]}
  $null=A @('shell','input','touchscreen','tap',"$x","$y")
  $stage=& $readNext 'after-action-0'
  for($i=1;$i -le 7 -and -not (RescueHasState $stage $family);$i++){
   TimeLeft;RescueSwipe $stage.body $w $false
   $stage=& $readNext "after-action-$i"
  }
  if(-not (RescueHasState $stage $family)){throw 'Requested Rescue state not visible after action'}
  $row.first_state=$stages[-1]
  for($i=1;$i -le 8 -and -not (RescueAtTop $initial $stage);$i++){
   TimeLeft;RescueSwipe $stage.body $w $true
   $stage=& $readNext "return-top-$i"
  }
  if(-not (RescueAtTop $initial $stage)){throw 'Body did not return to original top geometry'}
  if($family -ceq 'DT-05' -and (-not $stage.landmarks.marker.full -or -not $stage.landmarks.marker.selected)){
   throw 'LuLu marker not selected at the restored top'
  }
  $row.restored_top=$stages[-1]
  for($i=1;$i -le 8 -and -not (RescueHasState $stage $family);$i++){
   TimeLeft;RescueSwipe $stage.body $w $false
   $stage=& $readNext "persisted-$i"
  }
  if(-not (RescueHasState $stage $family)){throw 'Rescue state did not persist through the return to top'}
  $row.persisted_state=$stages[-1]
  if((A @('shell','pidof',$pkg)) -cne $pidBefore){throw 'Application PID changed across checkpoints'}
  $row.status='RESCUE_STATE_CAPTURED_REVIEW_REQUIRED'
 } catch {$row.first_failure=$_.Exception.Message;$row.stack=$_.ScriptStackTrace}
 finally {
  try{if($started){
   $null=A @('shell','log','-p','i','-t','D122_R61',"END:${id}")
   Raw "$id-clock-end.txt" (A @('shell','date','+%s.%N'))
  }}catch{if(-not $row.first_failure){$row.first_failure=$_.Exception.Message}}
  $row.stages=@($stages);$row.duration_ms=$sw.ElapsedMilliseconds;Save $id $row;$cases.Add($row)
 }
 Write-Host "$id $($row.status) $($row.first_failure)"
}
'@
$effective=@($preamble,$shared,$casesCode,$admission,$lifecycle) -join "`n"
$effectiveSha=[Convert]::ToHexString([Security.Cryptography.SHA256]::HashData([Text.Encoding]::UTF8.GetBytes($effective))).ToLowerInvariant()
& ([scriptblock]::Create($effective)) -Mode $Mode
