# Assemble only pinned device lifecycle sections from the previously verified R59 runner.
param([ValidateSet('Fixture','Device')][string]$Mode='Fixture',[switch]$Correction,[switch]$SafeGesture)
$ErrorActionPreference='Stop'
if($SafeGesture -and -not $Correction){throw 'SafeGesture is a correction follow-up'}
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
 Replace('closure-20261118-r59-build-c1','closure-20261118-r60-build').
 Replace('closure-20261118-r58-c1','closure-20261118-r59-c1').
 Replace('$out="$repo/output-evidence/ui-v033-v034-runtime/day-122/closure-20261118-r59-c1"',
  '$out="$repo/output-evidence/ui-v033-v034-runtime/day-122/closure-20261118-r60"').
 Replace('d122-r59-c1-','d122-r60-')
$shared=(Section 'function NavTop(' 'function TestDiscussionFixture')+(Section 'function LogicalViewport(' 'function Case(')
$admission=(Section '$build=Get-Content "$prior/apk.json"' '$firstRun=')
$admission=$admission.Replace('$r58','$previousRun').Replace('537690811d75969333185c3b2893a78c4fb28373c67f6e830597dd60fc6b12d8',
 'a27eff7f912a1821336e376efab665bb83e73ea1c815d90ddb8cf117cac5357d').Replace('R58-c1','R59-c1')
$preamble=$preamble.Replace('$r58=','$previousRun=')
if($Correction){
 $suffix=if($SafeGesture){'c2'}else{'c1'}
 $preamble=$preamble.Replace('20261118-r60"',"20261118-r60-$suffix"+'"').Replace('d122-r60-',"d122-r60-$suffix-")
}
$lifecycle=(Section "AdmitDevice`n" '').Replace('$PSCommandPath','$entryPath').Replace('$PSScriptRoot','$qaDir').
 Replace('DiscussionContinuityOracle.ps1','HealthHubR60Oracle.ps1').Replace('ANDROID-P2-08','ANDROID-P2-13').
 Replace('DISCUSSION_CAPTURED_REVIEW_REQUIRED','HUB_CAPTURED_REVIEW_REQUIRED').
 Replace('P2-08 canonical discussion','P2-13 canonical Health Hub').Replace('Native discussion','Native Health Hub').
 Replace('runner_sha=(Get-Day122ConfigHash $entryPath);','runner_sha=(Get-Day122ConfigHash $entryPath); lifecycle_template_sha=$baseSha; lifecycle_sha=$effectiveSha;')
$setup=@'
. "$qaDir/HealthHubR60Oracle.ps1"
TestHubOracle
if($Correction){
 $firstDir="$repo/output-evidence/ui-v033-v034-runtime/day-122/closure-20261118-r60"
 $archivedOracle="$firstDir/HealthHubR60Oracle.original.ps1"
 if((Get-Day122ConfigHash "$firstDir/terminal.json") -cne 'eb5b5a59e92cfcddc72ec8e075f1f8f649b74b3e827108279b05bbe236a21833' -or
    (Get-Day122ConfigHash "$firstDir/dispatch.json") -cne 'c7ac2d10f1df7a43217dbfa540ba0286952ab349c1ac97ed279ef6c670ed1f03'){
  throw 'Original R60 terminal/dispatch changed'
 }
 $r60Terminal=Get-Content "$firstDir/terminal.json" -Raw -Encoding UTF8|ConvertFrom-Json
 $r60Dispatch=Get-Content "$firstDir/dispatch.json" -Raw -Encoding UTF8|ConvertFrom-Json
 if($r60Terminal.run_error -or $r60Terminal.cases_complete -ne 0 -or -not $r60Terminal.cleanup.settings_restored -or
    $r60Terminal.cleanup.owned_stop.decision -cne 'PASS' -or -not $r60Terminal.cleanup.owned_stop.serial_absent -or
    -not $r60Terminal.cleanup.owned_stop.ports_absent -or
    (Get-Day122ConfigHash $archivedOracle) -cne $r60Dispatch.oracle_sha -or
    (Get-Day122ConfigHash "$firstDir/Invoke-HealthHubR60.original.ps1") -cne $r60Dispatch.runner_sha){throw 'R60 first run provenance failed'}
 foreach($tuple in @(@(360,800,2,'medication'),@(390,844,3,'reminder'),@(430,932,3,'first_article'))){
  $w=$tuple[0]*3;$h=$tuple[1]*3;$tag="ANDROID-P2-13-$($tuple[0])x$($tuple[1])"
  $window=Get-Content "$firstDir/$tag-display.txt" -Raw -Encoding UTF8
  $status=StatusBottom $window $w;$nav=NavTop $window $w $h
  $stage="$tag-v-$('{0:D2}' -f $tuple[2])"
  $xml=ParseNativeHierarchy (Get-Content "$firstDir/$stage.xml" -Raw -Encoding UTF8) $stage
  $old=& { . $archivedOracle; HubRead $xml $w $h $status $nav }
  if($old.full -ccontains $tuple[3]){throw 'Counterfactual should miss the fully visible native card'}
  $new=HubRead $xml $w $h $status $nav
  if($new.full -cnotcontains $tuple[3]){throw 'Merged-label candidate misses the fully visible native card'}
  $prevName="$tag-v-$('{0:D2}' -f ($tuple[2]-1))"
  $prev=HubRead (ParseNativeHierarchy (Get-Content "$firstDir/$prevName.xml" -Raw -Encoding UTF8) $prevName) $w $h $status $nav
  HubProgress $prev $new Vertical
 }
 Write-Output 'Native replay: legacy missed 3 fully visible cards; candidate finds all and verifies vertical movement'
}
if($SafeGesture){
 $edge="$repo/output-evidence/ui-v033-v034-runtime/day-122/closure-20261118-r60-c1"
 if((Get-Day122ConfigHash "$edge/terminal.json") -cne '78c6714c03c64df8a3108a7377c6a3e8b1ab3729aa7492a936ad9a95871f7e18' -or
    (Get-Day122ConfigHash "$edge/dispatch.json") -cne 'bb82aaaafacccd8834a1d7ea65b4a6a01735c017edf9f6524169cb74e5a7228b'){
  throw 'Original R60-c1 terminal/dispatch changed'
 }
 $t=Get-Content "$edge/terminal.json" -Raw -Encoding UTF8|ConvertFrom-Json
 $d=Get-Content "$edge/dispatch.json" -Raw -Encoding UTF8|ConvertFrom-Json
 if($t.run_error -or $t.cases_complete -ne 0 -or -not $t.cleanup.settings_restored -or $t.cleanup.owned_stop.decision -cne 'PASS' -or
    -not $t.cleanup.owned_stop.serial_absent -or -not $t.cleanup.owned_stop.ports_absent -or
    (Get-Day122ConfigHash "$edge/HealthHubR60Oracle.original.ps1") -cne $d.oracle_sha -or
    (Get-Day122ConfigHash "$edge/Invoke-HealthHubR60.original.ps1") -cne $d.runner_sha){throw 'R60-c1 provenance or cleanup failed'}
 foreach($tuple in @(@(360,800,'04'),@(390,844,'02'),@(430,932,'02'))){
  $w=$tuple[0]*3;$h=$tuple[1]*3;$tag="ANDROID-P2-13-$($tuple[0])x$($tuple[1])"
  $name="$tag-v-$($tuple[2])"
  $window=Get-Content "$edge/$tag-display.txt" -Raw -Encoding UTF8
  $stage=Get-Content "$edge/$name-oracle.json" -Raw -Encoding UTF8|ConvertFrom-Json
  [xml]$after=Get-Content "$edge/$name-h-1.xml" -Raw -Encoding UTF8
  if(-not $after.SelectNodes('//node[@package="com.google.android.apps.nexuslauncher"]').Count -or
     $after.SelectNodes("//node[@package='$pkg']").Count){throw 'Original gesture did not exit to the launcher'}
  $p=HubHorizontalPoints $window $w $h $stage.strip
  if(($stage.strip[2]-20) -le $p.system_right -or $p.from -ge $p.system_right -or $p.to -le $p.system_left){
   throw 'Counterfactual must reject edge origin and accept safe path'
  }
 }
 Write-Output 'Gesture replay: original origins fell in the Android Back zone; corrected 3/3 paths avoid both edges'
}
if($Mode -eq 'Fixture'){return}
'@
$case=@'
function Case([string]$id,[int]$w,[int]$h) {
 $sw=[Diagnostics.Stopwatch]::StartNew()
 $row=@{id=$id;physical=@($w,$h);dp=@(LogicalViewport $w $h);apk_sha256=$build.apk.sha256;status='NOT_CAPTURED'}
 $stages=[Collections.Generic.List[object]]::new()
 try {
  Raw "$id-clock-start.txt" (A @('shell','date','+%s.%N'))
  $null=A @('shell','log','-p','i','-t','D122_R60',"BEGIN:${id}")
  $null=A @('shell','am','force-stop',$pkg)
  $launched=A @('shell','am','start','-W','-n',"$pkg/.MainActivity")
  Raw "$id-am-start.txt" $launched
  if(-not (LaunchStatus $launched)){throw 'QA launch not acknowledged'}
  $pidBefore=A @('shell','pidof',$pkg)
  if($pidBefore -cnotmatch '^\d+$'){throw 'Application PID not unique'}
  $row.app_pid=[int]$pidBefore
  $window=A @('shell','dumpsys','window','displays')
  Raw "$id-display.txt" $window
  $top=StatusBottom $window $w;$nav=NavTop $window $w $h
  $covered=[Collections.Generic.HashSet[string]]::new()
  $chipCoverage=[Collections.Generic.HashSet[string]]::new()
  $previousStage=$null;$filtersCaptured=$false
  $readNext={param($name,$axis)
   $tree=Capture $name -png
   $stages.Add(@{name=$name;axis=$axis})
   $value=HubRead $tree $w $h $top $nav
   Save "$name-oracle" $value
   foreach($key in $value.full){$null=$covered.Add($key)}
   foreach($label in $value.full_chips){$null=$chipCoverage.Add($label)}
   return $value
  }
  for($i=0;$i -le 10;$i++){
   $name="$id-v-$('{0:D2}' -f $i)"
   $stage=& $readNext $name $(if($i -eq 0){'Initial'}else{'Vertical'})
   if($previousStage){HubProgress $previousStage $stage Vertical}
   if(-not $filtersCaptured -and $stage.full -ccontains 'knowledge' -and $stage.full -ccontains 'first_article' -and $stage.full_chips.Count -ge 2){
    if($stage.full_chips.Count -eq $HubChips.Count){
     $filtersCaptured=$true
     $row.filter_status='FULL_WIDTH_NO_SCROLL_REQUIRED'
    }else{
     $priorHorizontal=$stage
     for($j=1;$j -le 2;$j++){
      $baseBounds=$priorHorizontal.chips[$priorHorizontal.chips.Keys[0]].bounds
      $y=[int](($baseBounds[1]+$baseBounds[3])/2)
      if($SafeGesture){
       $row.gesture_path=HubHorizontalPoints $window $w $h $stage.strip
       $x0=$row.gesture_path.from;$x1=$row.gesture_path.to
      }else{$x0=$stage.strip[2]-20;$x1=$stage.strip[0]+20}
      if($y -le $stage.body[1] -or $y -ge $stage.body[3]){throw 'Unsafe horizontal touch band'}
      $null=A @('shell','input','touchscreen','swipe',"$x0","$y","$x1","$y",'650')
      $horizontal=& $readNext "$name-h-$j" Horizontal
      HubProgress $priorHorizontal $horizontal Horizontal
      $stage=$horizontal
      if($chipCoverage.Count -eq $HubChips.Count -and $horizontal.full_chips -ccontains 'Cấp cứu'){
       $filtersCaptured=$true;$row.filter_status='SCROLLED_TO_FULL_LAST_CHIP';break
      }
      $priorHorizontal=$horizontal
     }
     if(-not $filtersCaptured){throw 'Full horizontal filter inventory not captured after two swipes'}
    }
   }
   if($filtersCaptured -and $covered.Count -eq $HubLandmarks.Count){
    if((A @('shell','pidof',$pkg)) -cne $pidBefore){throw 'Application PID changed across checkpoints'}
    $row.status='HUB_CAPTURED_REVIEW_REQUIRED';break
   }
   if($i -eq 10){throw 'Vertical swipe budget exhausted'}
   $previousStage=$stage
   $x=[int]($w*0.57);$span=$stage.body[3]-$stage.body[1]
   $from=$stage.body[1]+[int]($span*0.71);$to=$stage.body[1]+[int]($span*0.39)
   $null=A @('shell','input','touchscreen','swipe',"$x","$from","$x","$to",'650')
  }
  $row.full=@($HubLandmarks.Keys | Where-Object {$covered.Contains($_)})
  $row.chips=@($HubChips | Where-Object {$chipCoverage.Contains($_)})
  $null=A @('shell','log','-p','i','-t','D122_R60',"END:${id}")
  Raw "$id-clock-end.txt" (A @('shell','date','+%s.%N'))
 } catch {$row.first_failure=$_.Exception.Message;$row.stack=$_.ScriptStackTrace}
 finally {$row.stages=@($stages);$row.duration_ms=$sw.ElapsedMilliseconds;Save $id $row;$cases.Add($row)}
 Write-Host "$id $($row.status) $($row.first_failure)"
}
'@
$effective=@($preamble,$shared,$setup,$case,$admission,$lifecycle) -join "`n"
$effectiveSha=[Convert]::ToHexString([Security.Cryptography.SHA256]::HashData([Text.Encoding]::UTF8.GetBytes($effective))).ToLowerInvariant()
$script=[scriptblock]::Create($effective)
& $script -Mode $Mode
