param([ValidateSet('Legacy','Fixture','Device')][string]$Mode='Fixture')
$ErrorActionPreference='Stop'
$PSDefaultParameterValues=@{'ConvertFrom-Json:DateKind'='String'}
$actionQaDir=$PSScriptRoot;$actionPath=$PSCommandPath
$r62=Join-Path $actionQaDir 'Invoke-RescueStressR62.ps1'
$root=(Resolve-Path -LiteralPath "$actionQaDir/../../..").Path
$old="$root/output-evidence/ui-v033-v034-runtime/day-122/closure-20261118-r62-c1"
foreach($pin in @(@($r62,'DCBA12B52CBE94D4B48D05A9E3AAFD31BA81A2E79EF3614D3EE6C80628FD7728'),@("$old/terminal.json",'2C33FCDDC8690F76806559B6E0476A08B8772D5005BE2B53DBDCF418A8DFCCA0'))){
 if((Get-FileHash -LiteralPath $pin[0]).Hash -cne $pin[1]){throw 'Prior runner or terminal receipt changed'}
}
$prior=Get-Content -LiteralPath "$old/terminal.json" -Raw -Encoding utf8|ConvertFrom-Json
$oldCase=Get-Content -LiteralPath "$old/ANDROID-STRESS-RescueSelected.json" -Raw -Encoding utf8|ConvertFrom-Json
if($prior.run_error -or -not $prior.cleanup.settings_restored -or $prior.cleanup.owned_stop.decision -cne 'PASS' -or
 -not $prior.cleanup.owned_stop.serial_absent -or -not $prior.cleanup.owned_stop.ports_absent -or
 $oldCase.first_failure -cne 'Full selected landmark not proven: row0'){throw 'Previous failure or cleanup not established'}
if($Mode -ceq 'Legacy'){
 $oldFrames=@($oldCase.stages|ForEach-Object {Get-Content -LiteralPath "$old/ANDROID-STRESS-RescueSelected-$_-oracle.json" -Raw -Encoding utf8|ConvertFrom-Json})
 if(@($oldFrames|Where-Object {$_.landmarks.row0.full}).Count){throw 'Counterfactual does not reproduce the old failure'}
 Write-Output 'RED: previous single-viewport row0 prerequisite blocks both independent Rescue actions'
 exit 1
}

$scenario=@'
function FindSelectedAction($state,[string]$key){
 $n=$state.landmarks[$key]
 return [bool]($n.full -and $n.enabled -and $n.clickable -and $state.landmarks.selected_card)
}
function ReadExactRescueDestination([xml]$tree,[int]$w,[int]$h,[int]$top,[int]$navTop){
 $nodes=@($tree.SelectNodes("/hierarchy//node[@package='$pkg']"))
 $title=UniqueStress @($nodes|Where-Object {(LabelOf $_) -ceq 'Chi tiết tin báo'}) 'detail title'
 $identity=UniqueStress @($nodes|Where-Object {(LabelOf $_) -ceq "$StressName, Chưa thấy, Q. Tân Bình"}) 'case identity'
 if(-not $title -or -not $identity){return}
 $titleBounds=@(Bounds $title);$caseBounds=@(Bounds $identity)
 if(-not (InsideStress $titleBounds @(0,$top,$w,$navTop)) -or -not (InsideStress $caseBounds @(0,$top,$w,$navTop)) -or
    @($nodes|Where-Object {(LabelOf $_) -ceq $StressLabels.close}).Count){return}
 return @{title=(LabelOf $title);name=(LabelOf $identity);title_bounds=$titleBounds;identity_bounds=$caseBounds}
}
function ReplaySelectedActions {
 $id='ANDROID-STRESS-RescueSelected'
 $w=960;$h=1704
 $window=Get-Content -LiteralPath "$old/$id-display.txt" -Raw -Encoding utf8
 $top=StatusBottom $window $w;$navTop=NavTop $window $w $h
 foreach($sample in @(@('selected-3','close'),@('selected-7','detail'))){
  $xml=Get-Content -LiteralPath "$old/$id-$($sample[0]).xml" -Raw -Encoding utf8
  $proof=ReadStressHome (ParseNativeHierarchy $xml $sample[0]) $w $h $top $navTop
  if(-not (FindSelectedAction $proof $sample[1])){throw "Native replay cannot locate $($sample[1])"}
  $wrong=ReadStressHome ([xml]$xml.Replace($StressName,'Sai ca LuLu')) $w $h $top $navTop
  if(FindSelectedAction $wrong $sample[1]){throw 'Misbound action passed'}
 }
 $detail="<hierarchy><node package='$pkg' content-desc='Chi tiết tin báo' bounds='[50,120][900,330]'/><node package='$pkg' content-desc='$StressName, Chưa thấy, Q. Tân Bình' bounds='[50,350][910,1590]'/></hierarchy>"
 if(-not (ReadExactRescueDestination ([xml]$detail) $w $h 80 1620) -or
    (ReadExactRescueDestination ([xml]$detail.Replace($StressName,'LuLu')) $w $h 80 1620)){
  throw 'Destination must accept correct detail and reject an identical title with the wrong case'
 }
 Write-Output 'GREEN: independently finds both exact-card controls; rejects wrong parent and wrong detail despite correct title'
}
ReplaySelectedActions
if($Mode -eq 'Fixture'){return}
'@

$actions=@'
  $seek={param($prefix,$from,[string]$key,[bool]$back=$false)
   $current=$from
   for($i=0;$i -le 14;$i++){
    $found=if($key -ceq 'marker'){$current.landmarks.marker.full -and $current.landmarks.marker.enabled}
           else{FindSelectedAction $current $key}
    if($found){return $current}
    if($i -lt 14){StressSwipe $current.body $w $back;$current=& $read "$prefix-$($i+1)"}
   }
   throw "Selected Rescue action not reachable: $key ($prefix)"
  }
  $stage=& $seek 'seek-marker' $stage marker
  if($stage.landmarks.marker.selected){throw 'Initial marker must be unselected'}
  $tap=StressTap $stage marker;$tap.before=$stages[-1];$tap.after='selected-before-close';$taps.Add($tap)
  $stage=& $read 'selected-before-close'
  if(-not $stage.landmarks.marker.full -or -not $stage.landmarks.marker.selected){throw 'Target marker did not select before close'}
  $stage=& $seek 'seek-close' $stage close
  $tap=StressTap $stage close;$tap.before=$stages[-1];$tap.after='dismissed';$taps.Add($tap)
  $stage=& $read 'dismissed'
  if($stage.landmarks.close -or $stage.landmarks.detail -or $stage.landmarks.selected_card){throw 'Card still present after close'}
  $stage=& $seek 'return-marker' $stage marker $true
  if($stage.landmarks.marker.selected -or $stage.landmarks.selected_card){throw 'Close did not clear marker selection'}
  $row.close=@{card_absent_at='dismissed';marker_deselected_at=$stages[-1];label=$stage.landmarks.marker.label}
  $tap=StressTap $stage marker;$tap.before=$stages[-1];$tap.after='selected-before-detail';$taps.Add($tap)
  $stage=& $read 'selected-before-detail'
  if(-not $stage.landmarks.marker.full -or -not $stage.landmarks.marker.selected){throw 'Target marker did not reselect'}
  $stage=& $seek 'seek-detail' $stage detail
  $tap=StressTap $stage detail;$tap.before=$stages[-1];$taps.Add($tap)
  for($i=1;$i -le 3;$i++){
   $checkpoint="detail-destination-$i"
   $tree=Capture "$id-$checkpoint" -png;$stages.Add($checkpoint)
   $dest=ReadExactRescueDestination $tree $w $h $top $navTop
   if($dest){$tap.after=$checkpoint;$row.detail=$dest;Save "$id-$checkpoint-oracle" $dest;break}
  }
  if(-not $row.detail){throw 'Exact-case detail destination not established'}
  $seen=@{close=$row.close.marker_deselected_at;detail=$tap.after}
'@

$code=[IO.File]::ReadAllText($r62).Replace("`r`n","`n")
$start=$code.IndexOf('  $advance={',[StringComparison]::Ordinal)
$init=$code.IndexOf('  $initial=& $read',$start,[StringComparison]::Ordinal)
$a=$code.IndexOf('  $target=if($family',$init,[StringComparison]::Ordinal)
$b=$code.IndexOf('  if((A @(''shell'',''pidof'',$pkg))',$a,[StringComparison]::Ordinal)
if($start -lt 0 -or $init -le $start -or $a -le $init -or $b -le $a){throw 'Pinned scenario layout changed'}
$code=($code.Substring(0,$start)+$code.Substring($init,$a-$init)+$actions+"`n"+$code.Substring($b)).
 Replace('$qaDir=$PSScriptRoot;$entryPath=$PSCommandPath','$qaDir=$actionQaDir;$entryPath=$actionPath').
 Replace("if(`$Mode -eq 'Fixture'){return}",$scenario).
 Replace('closure-20261118-r62-build','closure-20261118-rescue-selected-actions-build').
 Replace("Replace('closure-20261118-r59-c1','closure-20261118-r62')","Replace('closure-20261118-r59-c1','closure-20261119-rescue-selected-actions')").
 Replace("Replace('d122-r59-c1-avd','d122-r62-avd')","Replace('d122-r59-c1-avd','d122-rescue-selected-actions-avd')").
 Replace("'d122-r62-'","'d122-rescue-selected-actions-'").
 Replace("foreach(`$family in @('RescueExpanded','RescueSelected'))","foreach(`$family in @('RescueSelected'))").
 Replace("'`$complete -ne 3','`$complete -ne 2'","'`$complete -ne 3','`$complete -ne 1'").
 Replace('Rescue Expanded and Selected, Android 320x568 system font 2.0, offline synthetic fixtures','Rescue Selected close and exact-case detail, Android 320x568 font 2.0, offline synthetic fixture').
 Replace('Native Rescue stress capture only; assess actual PNG before disposition','Rescue interaction evidence only; prior visual FAIL is unchanged').
 Replace('D122_R62','D122_RES_ACT')
if($code.Contains("'RescueExpanded','RescueSelected'") -or $code.Contains('Full selected landmark not proven') -or
 -not $code.Contains('closure-20261119-rescue-selected-actions') -or -not $code.Contains('$complete -ne 1')){throw 'Effective actions scope invalid'}
& ([scriptblock]::Create($code)) -Mode $Mode
