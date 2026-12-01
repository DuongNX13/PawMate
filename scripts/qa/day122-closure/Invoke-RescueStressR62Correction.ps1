param([ValidateSet('Legacy','Candidate','Device')][string]$Mode='Candidate')
$ErrorActionPreference='Stop'
$r62=Join-Path $PSScriptRoot 'Invoke-RescueStressR62.ps1'
$pin='dcba12b52cbe94d4b48d05a9e3aafd31ba81a2e79ef3614d3ee6c80628fd7728'
if((Get-FileHash -LiteralPath $r62 -Algorithm SHA256).Hash.ToLowerInvariant() -cne $pin){throw 'R62 runner drift'}
$root=(Resolve-Path -LiteralPath "$PSScriptRoot/../../..").Path
$original="$root/output-evidence/ui-v033-v034-runtime/day-122/closure-20261118-r62"
$read={param($file) Get-Content -LiteralPath "$original/$file.json" -Encoding UTF8 -Raw|ConvertFrom-Json -AsHashtable}
function FindStressSpan($samples,[string]$key){
 # A tall row may never fit in one frame. Demand the exposed top and bottom,
 # with same identity/column and a monotonic, overlapping trail between them.
 $first=$null;$last=$null
 foreach($p in $samples){
  $body=$p.proof.body;$n=$p.proof.landmarks[$key]
  if(-not $n){$first=$null;$last=$null;continue}
  $b=$n.bounds
  if($n.full){return @($p.step)}
  if($b[1] -gt $body[1] -and $b[3] -eq $body[3]){$first=$p;$last=$p;continue}
  if(-not $first){continue}
  $a=$last.proof.landmarks[$key]
  if(($body -join ',') -cne ($last.proof.body -join ',') -or $n.label -cne $a.label -or $b[0] -ne $a.bounds[0] -or $b[2] -ne $a.bounds[2] -or
     $a.bounds[3] -ne $body[3] -or $b[1] -ne $body[1] -or $b[3] -le $body[1]+($body[3]-$body[1])*0.5){$first=$null;$last=$null;continue}
  if($b[3] -lt $body[3]){return @($first.step,$last.step,$p.step)|Select-Object -Unique}
  $last=$p
 }
}
function ReadPersistentCard([xml]$tree,$proof){
 $expected="Mochi — bạn nhỏ đáng yêu của gia đình Nguyễn`nPoodle lai — lông nâu kem, đeo vòng cổ xanh · 2 tuổi`nKhu vực ước tính: Q. Tân Bình`nChưa thấy"
 $selected=@($tree.SelectNodes('/hierarchy//node[@package="com.pawmate.pawmate_mobile"]')|Where-Object {
  $_.GetAttribute('content-desc').Normalize([Text.NormalizationForm]::FormC) -ceq $expected
 })
 if($selected.Count -gt 1){throw 'Ambiguous selected-card container'}
 if($selected.Count -eq 1){
  $raw=$selected[0].GetAttribute('bounds')
  if($raw -cnotmatch '^\[(\d+),(\d+)\]\[(\d+),(\d+)\]$'){throw 'Unparseable selected container bounds'}
  $b=@(1..4|ForEach-Object {[int]$Matches[$_]})
  $limit=$proof.body
  if($b[0] -lt $limit[0] -or $b[1] -lt $limit[1] -or $b[2] -gt $limit[2] -or $b[3] -gt $limit[3] -or
     $b[0] -ge $b[2] -or $b[1] -ge $b[3]){throw 'Selected container outside viewport'}
  if($proof.landmarks.selected_card){
   if(($proof.landmarks.selected_card.bounds -join ',') -cne ($b -join ',')){throw 'Selected-card ancestry disagrees with exact container'}
  }else{
   $proof.landmarks.selected_card=@{bounds=$b;label=$expected;full=$b[1] -gt $limit[1] -and $b[3] -lt $limit[3];
    enabled=$true;clickable=$false;selected=$false}
  }
 }
}

$id='ANDROID-STRESS-RescueExpanded'
$row=&$read $id
if($row.first_failure -cne 'Full expanded landmark not proven: row0'){throw 'First failure is not the tall-row test defect'}
$samples=@($row.stages|Where-Object {$_ -match '^expanded-\d+$'}|ForEach-Object{
 @{step=$_;proof=(&$read "$id-$_-oracle")}
})
if($Mode -ceq 'Legacy'){
 if(@($samples|Where-Object {$_.proof.landmarks.row0.full}).Count -ne 0){throw 'Historical selector unexpectedly accepted tall row'}
 Write-Error 'RED: full single-frame row cannot be obtained for the native stress fixture' -ErrorAction Continue
 exit 1
}
$span=@(FindStressSpan $samples row0)
if($span.Count -lt 3 -or @(FindStressSpan @($samples|Where-Object { $_.step -in 'expanded-5','expanded-6' }) row0).Count){
 throw 'Native replay must accept the top–middle–bottom trail and reject a missing bottom'
}
Write-Output "GREEN: tall row is scrollable in native frames $($span -join ', '); missing bottom rejected"
$chosen='ANDROID-STRESS-RescueSelected-selected-5'
$before=&$read 'ANDROID-STRESS-RescueSelected-selected-4-oracle'
$after=&$read "$chosen-oracle"
$xml=[xml](Get-Content -LiteralPath "$original/$chosen.xml" -Encoding UTF8 -Raw)
if(-not $before.landmarks.selected_card -or $after.landmarks.selected_card){throw 'Expected native selected-card overlap regression absent'}
$wrong=[xml]$xml.OuterXml.Replace('Mochi — bạn nhỏ đáng yêu của gia đình Nguyễn','Sai ca')
ReadPersistentCard $wrong $after
if($after.landmarks.selected_card){throw 'Incorrect case admitted'}
ReadPersistentCard $xml $after
if($after.landmarks.selected_card.label -cne $before.landmarks.selected_card.label){throw 'Cannot replay native selected-card overlap'}
Write-Output 'RED/GREEN: selected-5 loses offscreen controls but preserves the exact visible card; wrong case rejected'
if($Mode -ceq 'Candidate'){return}

$terminal=&$read 'terminal'
if((Get-FileHash -LiteralPath "$original/terminal.json").Hash -cne '5838E18D2967433C2E21B588CCA470F9ED9D91B1E7A8EAC893871088384FD0CB'){throw 'First terminal receipt drift'}
if($terminal.run_error -or -not $terminal.cleanup.settings_restored -or -not $terminal.cleanup.original_avd_unchanged -or
   $terminal.cleanup.owned_stop.decision -cne 'PASS' -or -not $terminal.cleanup.owned_stop.serial_absent){throw 'R62 cleanup not verified'}
$code=[IO.File]::ReadAllText($r62).Replace("`r`n","`n")
$code=$code.Replace('$qaDir=$PSScriptRoot;$entryPath=$PSCommandPath','$qaDir=$correctionQaDir;$entryPath=$correctionPath').
 Replace("Replace('closure-20261118-r59-c1','closure-20261118-r62')","Replace('closure-20261118-r59-c1','closure-20261118-r62-c1')").
 Replace("Replace('d122-r59-c1-avd','d122-r62-avd')","Replace('d122-r59-c1-avd','d122-r62-c1-avd')").
 Replace("'d122-r62-'","'d122-r62-c1-'").Replace('D122_R62','D122_R62C1')
$correctionPath=$PSCommandPath
$correctionQaDir=$PSScriptRoot
$mark='  $seen=[ordered]@{}'
$test='    if(-not $seen.Contains($key)){throw "Full expanded landmark not proven: $key"}'
if(-not $code.Contains($mark) -or -not $code.Contains($test)){throw 'Candidate target missing'}
$code=$code.Replace($mark+"`n",$mark+"`n"+'  $spanProofs=[Collections.Generic.List[object]]::new()'+"`n").
 Replace('   foreach($key in $state.landmarks.Keys){','   $spanProofs.Add(@{step=$step;proof=$state})'+"`n"+'   foreach($key in $state.landmarks.Keys){').
 Replace('   Save "$name-oracle" $proof','   ReadPersistentCard $tree $proof'+"`n"+'   Save "$name-oracle" $proof').
 Replace('$i -le 16 -and -not $stage.landmarks.expand.full','$i -le 22 -and -not $stage.landmarks.expand.full').
 Replace($test,@'
    if(-not $seen.Contains($key)){
     $span=@(FindStressSpan @($spanProofs) $key)
     if($span.Count -lt 3){throw "Full expanded landmark not proven: $key"}
     $seen[$key]=$span
    }
'@)
& ([scriptblock]::Create($code)) -Mode Device
