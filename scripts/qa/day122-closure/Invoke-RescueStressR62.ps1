param([ValidateSet('Fixture','Device')][string]$Mode='Fixture')
$ErrorActionPreference='Stop'
$qaDir=$PSScriptRoot;$entryPath=$PSCommandPath
function PinText($filename,$sha){
 $p=Join-Path $qaDir $filename
 if((Get-FileHash -LiteralPath $p -Algorithm SHA256).Hash.ToLowerInvariant() -cne $sha){throw "Template drift: $filename"}
 [IO.File]::ReadAllText($p).Replace("`r`n","`n")
}
function Slice([string]$source,[string]$start,[string]$finish){
 $a=$source.IndexOf($start,[StringComparison]::Ordinal)
 if($a -lt 0){throw "Missing lifecycle marker $start"}
 $b=if($finish){$source.IndexOf($finish,$a,[StringComparison]::Ordinal)}else{$source.Length}
 if($b -le $a){throw "Invalid lifecycle marker $finish"}
 $source.Substring($a,$b-$a)
}
$lifecyclePin='bcffa2612b38e7c9647e41e89bb0782c9763ac55986c61d7608cbf0fcaa514ea'
$streamPin='76f4bdd59430a0a4cd243f0026a951c2c05b1f7b4aaec3b6f56313ceb312b3d2'
$base=PinText 'Invoke-DiscussionR59Correction.ps1' $lifecyclePin
$r61=PinText 'Invoke-RescueStateR61.ps1' $streamPin
$preamble=(Slice $base '# Native touch only;' '. "$PSScriptRoot/DiscussionContinuityOracle.ps1"').Replace('$PSScriptRoot','$qaDir').
 Replace('closure-20261118-r59-build-c1','closure-20261118-r62-build').Replace('closure-20261118-r58-c1','closure-20261118-r61-c1').
 Replace('closure-20261118-r59-c1','closure-20261118-r62').Replace('d122-r59-c1-avd','d122-r62-avd')
$legacy=Slice $base 'function Capture(' 'function LaunchStatus('
$stream=(Slice $r61 "`nfunction Capture(" "`n'@").TrimStart("`n").Replace('d122-r61-c1-','d122-r62-')+"`n"
if(-not $preamble.Contains($legacy) -or -not $stream.Contains('exec-out')){throw 'Cannot select binary capture lifecycle'}
$preamble=$preamble.Replace($legacy,$stream)
$common=(Slice $base 'function NavTop(' 'function TestDiscussionFixture')+(Slice $base 'function LogicalViewport(' 'function Case(')
$admit=(Slice $base '$build=Get-Content "$prior/apk.json"' '$firstRun=').
 Replace('537690811d75969333185c3b2893a78c4fb28373c67f6e830597dd60fc6b12d8','02181d1093ca059f0df4c718dd53ff19836a374f9cd1d78201b5c0791faa025f').Replace('R58-c1','R61-c1')
$admit+=@'

if($previous.run_error -or -not $previous.cleanup.owned_stop.ports_absent -or $previous.cleanup.owned_stop.decision -cne 'PASS'){
 throw 'Previous device cleanup receipt invalid'
}
foreach($proof in @($build.stressContract,$build.fixture_part,$build.source_copy)){
 if((Get-Day122ConfigHash "$repo/$($proof.path)") -cne $proof.sha256){throw 'Stress provenance drift'}
}

'@
$life=(Slice $base "AdmitDevice`n" '').Replace('$PSScriptRoot','$qaDir').Replace('$PSCommandPath','$entryPath').
 Replace('DiscussionContinuityOracle.ps1','RescueStressR62Oracle.ps1').
 Replace("@(@{dp='360x800';w=1080;h=2400},@{dp='390x844';w=1170;h=2532},@{dp='430x932';w=1290;h=2796})","@(@{dp='320x568';w=960;h=1704})").
 Replace('Case "ANDROID-P2-08-$($viewport.dp)" $viewport.w $viewport.h',@'
$null=A @('shell','settings','put','system','font_scale','2.0')
  $scale=A @('shell','settings','get','system','font_scale')
  if($scale -cne '2.0'){throw 'System font scale was not set to 2.0'}
  Save 'stress-display' @{font=$scale;size=$sizes;density=$densities}
  foreach($family in @('RescueExpanded','RescueSelected')){Case "ANDROID-STRESS-$family" $viewport.w $viewport.h $family}
'@).
 Replace("if(`$before){",@'
if($before){
    if($before.font -ceq 'null'){$null=A @('shell','settings','delete','system','font_scale')}
    else{$null=A @('shell','settings','put','system','font_scale',$before.font)}
'@).
 Replace('DISCUSSION_CAPTURED_REVIEW_REQUIRED','NATIVE_STRESS_CAPTURED_REVIEW_REQUIRED').Replace('$complete -ne 3','$complete -ne 2').
 Replace('P2-08 canonical discussion 360/390/430; only native scrolling, no taps or cloud','Rescue Expanded and Selected, Android 320x568 system font 2.0, offline synthetic fixtures').
 Replace('Native discussion visual capture only; assess actual PNG before disposition','Native Rescue stress capture only; assess actual PNG before disposition').
 Replace('runner_sha=(Get-Day122ConfigHash $entryPath);','runner_sha=(Get-Day122ConfigHash $entryPath); lifecycle_template_sha=$lifecyclePin; stream_template_sha=$streamPin; lifecycle_sha=$effectiveSha;')
if($life.Contains('ANDROID-P2-08') -or $life.Contains('430x932') -or -not $life.Contains('settings'',''delete'',''system'',''font_scale')){throw 'Effective device scope mismatch'}
$scenario=@'
. "$qaDir/RescueStressR62Oracle.ps1"
TestStressOracle
if($Mode -eq 'Fixture'){return}

function StressSwipe($body,[int]$w,[bool]$back=$false){
 TimeLeft
 $x=[int]($w*0.67);$span=$body[3]-$body[1]
 $from=$body[1]+[int]($span*0.68);$to=$body[1]+[int]($span*0.34)
 if($back){$from,$to=$to,$from}
 $null=A @('shell','input','touchscreen','swipe',"$x","$from","$x","$to",'650')
}
function StressTap($proof,[string]$key){
 TimeLeft
 $target=$proof.landmarks[$key]
 if(-not $target.full -or -not $target.enabled){throw "Not safe to activate: $key"}
 $b=$target.bounds;$x=[int](($b[0]+$b[2])/2);$y=[int](($b[1]+$b[3])/2)
 $null=A @('shell','input','touchscreen','tap',"$x","$y")
 return @{key=$key;target=$b;point=@($x,$y);label=$target.label}
}
function Case([string]$id,[int]$w,[int]$h,[string]$family){
 $sw=[Diagnostics.Stopwatch]::StartNew();$started=$false;$initial=$null
 $row=@{id=$id;family=$family;physical=@($w,$h);dp=@(LogicalViewport $w $h);font='2.0';apk_sha256=$build.apk.sha256;status='NOT_CAPTURED'}
 $stages=[Collections.Generic.List[string]]::new();$taps=[Collections.Generic.List[object]]::new()
 try {
  Raw "$id-clock-start.txt" (A @('shell','date','+%s.%N'))
  $null=A @('shell','log','-p','i','-t','D122_R62',"BEGIN:${id}");$started=$true
  $null=A @('shell','am','force-stop',$pkg)
  $launch=A @('shell','am','start','-W','-n',"$pkg/.MainActivity")
  Raw "$id-am-start.txt" $launch
  if(-not (LaunchStatus $launch) -or (A @('shell','settings','get','system','font_scale')) -cne '2.0'){throw 'Native launch or stress font invalid'}
  $pidBefore=A @('shell','pidof',$pkg)
  if($pidBefore -cnotmatch '^\d+$'){throw 'Application PID not unique'}
  $row.app_pid=[int]$pidBefore
  $window=A @('shell','dumpsys','window','displays');Raw "$id-display.txt" $window
  $top=StatusBottom $window $w;$navTop=NavTop $window $w $h
  $read={param($step)
   $name="$id-$step"
   $tree=Capture $name -png;$stages.Add($step)
   $proof=ReadStressHome $tree $w $h $top $navTop
   Save "$name-oracle" $proof
   if($initial){StressFixed $initial $proof}
   return $proof
  }
  $advance={param($step,$previous,[bool]$back=$false)
   StressSwipe $previous.body $w $back
   $current=& $read $step
   if(-not (StressOverlap $previous $current)){throw "No anchored viewport overlap at $step"}
   return $current
  }
  $reachEnd={param($prefix,$previous,$key)
   for($i=1;$i -le 3;$i++){
    $current=& $advance "$prefix-$i" $previous
    if(StressStationary $previous $current $key){return $current}
    $previous=$current
   }
   throw "Terminal scroll position not established for $key"
  }
  $seen=[ordered]@{}
  $addCoverage={param($state,$step)
   foreach($key in $state.landmarks.Keys){if($state.landmarks[$key].full -and -not $seen.Contains($key)){$seen[$key]=$step}}
  }
  $initial=& $read 'initial';$stage=$initial
  if(-not $initial.landmarks.heading.full -or -not $initial.landmarks.subtitle.full -or
      $initial.landmarks.marker.selected -or $initial.landmarks.close -or $initial.landmarks.collapse){throw 'Fresh Rescue stress baseline not established'}
  $target=if($family -ceq 'RescueExpanded'){'expand'}else{'marker'}
  for($i=1;$i -le 13 -and -not $stage.landmarks[$target].full;$i++){$stage=& $advance "seek-$i" $stage}
  $tap=StressTap $stage $target;$tap.before=$stages[-1];$tap.after='activated';$taps.Add($tap)
  $stage=& $read 'activated'
  if($family -ceq 'RescueExpanded') {
   for($i=1;$i -le 15 -and -not (StressStationary $initial $stage heading);$i++){$stage=& $advance "top-$i" $stage $true}
   if(-not (StressStationary $initial $stage heading)){throw 'Expanded header did not return to true top'}
   & $addCoverage $stage $stages[-1]
   for($i=1;$i -le 19 -and -not $stage.landmarks.collapse.full;$i++){
    $stage=& $advance "expanded-$i" $stage
    & $addCoverage $stage $stages[-1]
   }
   foreach($key in 'heading','subtitle','report','map','row0','row1','row2','row3','row4','collapse'){
    if(-not $seen.Contains($key)){throw "Full expanded landmark not proven: $key"}
   }
   $edge=& $reachEnd 'full-expanded-end' $stage collapse
   $tap=StressTap $edge 'collapse';$tap.before=$stages[-1];$tap.after='collapsed';$taps.Add($tap)
   $closed=& $read 'collapsed'
   if(-not $closed.landmarks.expand.full -or $closed.landmarks.collapse -or $closed.landmarks.row4){throw 'Collapse did not restore two-row list'}
  } else {
   if(-not $stage.landmarks.marker.full -or -not $stage.landmarks.marker.selected){throw 'Tap did not select the expected long-name marker'}
   & $addCoverage $stage $stages[-1]
   $detailStage=$null
   for($i=1;$i -le 16 -and -not $stage.landmarks.expand.full;$i++){
    if($stage.landmarks.selected_card -and $stage.landmarks.detail.full -and -not $detailStage){$detailStage=$stages[-1]}
    $stage=& $advance "selected-$i" $stage
    & $addCoverage $stage $stages[-1]
   }
   if($stage.landmarks.selected_card -and $stage.landmarks.detail.full -and -not $detailStage){$detailStage=$stages[-1]}
   foreach($key in 'close','detail','row0','row1','expand'){if(-not $seen.Contains($key)){throw "Full selected landmark not proven: $key"}}
   if(-not $detailStage -or $stage.landmarks.row2 -or $stage.landmarks.collapse){throw 'Selected card identity or collapsed list not proven'}
   $edge=& $reachEnd 'full-selected-end' $stage expand
   $stage=$edge
   for($i=1;$i -le 12 -and (-not $stage.landmarks.detail.full -or -not $stage.landmarks.selected_card);$i++){$stage=& $advance "return-detail-$i" $stage $true}
   if(-not $stage.landmarks.selected_card){throw 'Details not attached to expected case'}
   $tap=StressTap $stage detail;$tap.before=$stages[-1];$tap.after='detail-destination';$taps.Add($tap)
   $dest=Capture "$id-detail-destination" -png;$stages.Add('detail-destination')
   $appNodes=@($dest.SelectNodes("/hierarchy//node[@package='$pkg']"))
   $destTitle=@($appNodes|Where-Object {(LabelOf $_) -ceq 'Chi tiết tin báo'})
   if($destTitle.Count -ne 1 -or @($appNodes|Where-Object {(LabelOf $_) -ceq $StressLabels.close}).Count){throw 'Detail destination not established'}
   Save "$id-detail-destination-oracle" @{title=LabelOf $destTitle[0];bounds=@(Bounds $destTitle[0])}
   $null=A @('shell','input','keyevent','KEYCODE_BACK')
   $stage=& $read 'returned-from-detail'
   for($i=1;$i -le 12 -and (-not $stage.landmarks.close.full -or -not $stage.landmarks.selected_card);$i++){
    $stage=& $advance "return-close-$i" $stage $true
   }
   if(-not $stage.landmarks.selected_card){throw 'No selected case to dismiss after Back'}
   $tap=StressTap $stage close;$tap.before=$stages[-1];$tap.after='dismissed';$taps.Add($tap)
   $closed=& $read 'dismissed'
   if($closed.landmarks.close -or $closed.landmarks.detail -or $closed.landmarks.marker.selected){throw 'Case still selected after tapping close'}
  }
  if((A @('shell','pidof',$pkg)) -cne $pidBefore -or (A @('shell','settings','get','system','font_scale')) -cne '2.0'){throw 'App process or font scale changed'}
  $row.coverage=$seen;$row.status='NATIVE_STRESS_CAPTURED_REVIEW_REQUIRED'
 } catch {$row.first_failure=$_.Exception.Message;$row.stack=$_.ScriptStackTrace}
 finally {
  try{if($started){
   $null=A @('shell','log','-p','i','-t','D122_R62',"END:${id}")
   Raw "$id-clock-end.txt" (A @('shell','date','+%s.%N'))
  }}catch{if(-not $row.first_failure){$row.first_failure=$_.Exception.Message}}
  $row.stages=@($stages);$row.actions=@($taps);$row.duration_ms=$sw.ElapsedMilliseconds;Save $id $row;$cases.Add($row)
 }
 Write-Output "$id $($row.status) $($row.first_failure)"
}
'@
$effective=@($preamble,$common,$scenario,$admit,$life) -join "`n"
$effectiveSha=[Convert]::ToHexString([Security.Cryptography.SHA256]::HashData([Text.Encoding]::UTF8.GetBytes($effective))).ToLowerInvariant()
& ([scriptblock]::Create($effective)) -Mode $Mode
