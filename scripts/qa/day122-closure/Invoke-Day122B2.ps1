# Reuse the pinned offline API35 lifecycle. These are ordinary Android actions, not TalkBack proof.
param([ValidateSet('Fixture','Device','Canary')][string]$Mode='Fixture', [ValidateSet(0,1,2,3,4,5,6)][int]$Correction=0)
$ErrorActionPreference='Stop'
$dir=$PSScriptRoot;$entry=$PSCommandPath
$repo=(Resolve-Path -LiteralPath "$dir/../../..").Path
$template="$dir/Invoke-BackR54.ps1"
if((Get-FileHash -LiteralPath $template).Hash -cne 'B8E2ECCC002BD7D22EE86F765B880E868889776F685FDD9183279AF4617E3114'){throw 'Pinned Android lifecycle changed'}
$suffix=if($Correction){"-c$Correction"}else{''}
$run="b2-native-20261120$suffix"
$scope='B2 Pet Edit, Shelter Chat, Onboarding only; isolated QA updates and native IME'
$canary=$Mode -eq 'Canary'
if($canary){
 if($Correction){throw 'Canary has a separate fixed run and no automatic restart'}
 $base="$repo/output-evidence/ui-v033-v034-runtime/day-122"
 $closed=@(@{run='b2-native-20261120-c3';id='Onboarding'},@{run='b2-native-20261120-c6';id='PetEdit'})
 foreach($case in $closed){
  $receipt=Get-Content -LiteralPath "$base/$($case.run)/ANDROID-STRESS-$($case.id).json" -Raw -Encoding UTF8 | ConvertFrom-Json
  $ending=Get-Content -LiteralPath "$base/$($case.run)/terminal.json" -Raw -Encoding UTF8 | ConvertFrom-Json
  if($receipt.verdict -cne 'ACTIONS_CONFIRMED' -or $receipt.first_failure -or -not $ending.cleanup.settings_restored -or
   $ending.cleanup.owned_stop.decision -cne 'PASS' -or -not $ending.cleanup.original_gate_unchanged){throw "C1 not admitted: $($case.id) not complete"}
 }
 $report=[IO.File]::ReadAllText("$repo/docs/qa/day122/DAY122_B2_SEVERITY_RETEST_20261120.md")
 foreach($h in @('## Shelter Chat — P2','## Onboarding — P2','## Pet Edit — P2')){
  if(-not $report.Contains($h)){throw 'C1 not admitted: missing reviewed B2 classification'}
 }
 $run='c1-all-node-20261120'
 $scope='C1 single device-level tap, all-node witness only; zero TalkBack acceptance credit'
}

function AppNodes([xml]$tree) {
 $tree.SelectNodes('/hierarchy//node') | Where-Object {$_.package -ceq 'com.pawmate.pawmate_mobile'}
}
function WithLabel($nodes,[string]$label) {
 $expected=$label.Normalize()
 $nodes | Where-Object {
  ($_.GetAttribute('text').Normalize() -ceq $expected) -or
   (@($_.GetAttribute('content-desc').Normalize() -split '\r?\n') -ccontains $expected)
 }
}
function One($items,[string]$identity) {
 $items=@($items | Where-Object {$_ -is [Xml.XmlElement]})
 if($items.Count -ne 1){throw "Expected exactly one $identity; found $($items.Count)"}
 $items[0]
}
function OnboardingName([xml]$tree,[int]$bar,[int]$visibleBottom) {
 $app=@(AppNodes $tree)
 $fields=@($app | Where-Object {$_.class -ceq 'android.widget.EditText' -and $_.enabled -ceq 'true'})
 # The full three-field checkpoint and Continue disambiguate the unlabeled native EditText.
 if($fields.Count -ne 3 -or @(WithLabel $app 'Tiếp tục').Count -ne 1){return}
 $b=@([regex]::Matches($fields[0].GetAttribute('bounds'),'\d+') | ForEach-Object {[int]$_.Value})
 if($b.Count -eq 4 -and $b[1] -ge $bar -and $b[3] -le $visibleBottom -and ($b[3]-$b[1]) -ge 144){$fields[0]}
}
function ImeTop([string]$display,[int]$w,[int]$h) {
 $tops=@([regex]::Matches($display,'(?m)^\s+InsetsSource id=\S+ type=ime frame=\[0,(\d+)\]\[(\d+),(\d+)\](?: visibleFrame=\[\d+,\d+\]\[\d+,\d+\])? visible=true(?:\s|$)') |
  Where-Object {[int]$_.Groups[2].Value -eq $w -and [int]$_.Groups[3].Value -eq $h} |
  ForEach-Object {[int]$_.Groups[1].Value} | Select-Object -Unique)
 if($tops.Count -gt 1){throw 'Ambiguous visible IME insets'}
 if($tops.Count -eq 1){return $tops[0]}
 return 0
}
function BreedCaret([string]$bounds){
 $b=@([regex]::Matches($bounds,'\d+') | ForEach-Object {[int]$_.Value})
 if($b.Count -ne 4 -or $b[2] -le $b[0] -or $b[3] -le $b[1]){throw 'Invalid breed field geometry'}
 @{x=($b[0]+[int](($b[2]-$b[0])*0.95));y=[int](($b[1]+$b[3])/2)}
}
function DumpDecision([string]$remote,[string]$stdout,$command){
 if($command.exit_code -ne 0){return 'INVALID'}
 if(-not $stdout -and $command.stderr -ceq 'ERROR: null root node returned by UiTestAutomationBridge.'){return 'NULL_ROOT'}
 if($stdout.TrimEnd() -ceq "UI hierchary dumped to: $remote" -and -not $command.stderr){return 'READY'}
 return 'INVALID'
}
$petSaveLabel='Cập nhật hồ sơ thú cưng'
if($Mode -eq 'Fixture'){
 $history="$repo/output-evidence/ui-v033-v034-runtime/day-122/closure-20261118-r66"
 [xml]$safe=Get-Content -Raw -Encoding UTF8 "$history/ANDROID-STRESS-Onboarding-name-2.xml"
 [xml]$unsafe=Get-Content -Raw -Encoding UTF8 "$history/ANDROID-STRESS-Onboarding-name-4.xml"
 if((OnboardingName $safe 136 1632).GetAttribute('bounds') -cne '[60,363][900,597]' -or
   (OnboardingName $unsafe 136 1632) -or (OnboardingName $safe 136 525)){throw 'Safe/clipped/IME Occlusion counterexamples failed'}
 $node=One (WithLabel (AppNodes $safe) 'Tiếp tục') 'NFC action label'
 if($node.class -cne 'android.widget.Button'){throw 'Wrong action role'}
 $raw=Get-Content -Raw -Encoding UTF8 "$repo/output-evidence/ui-v033-v034-runtime/day-122/back-deviation-native-20261119-c1/ANDROID-P1-11-360x800-ime-displays.txt"
 if((ImeTop $raw 1080 2400) -ne 1491 -or (ImeTop $raw 960 1704) -ne 0){throw 'Same-display IME fixture oracle failed'}
 $c2="$repo/output-evidence/ui-v033-v034-runtime/day-122/b2-native-20261120-c2"
 [xml]$focus=Get-Content -Raw -Encoding UTF8 "$c2/ANDROID-STRESS-PetEdit-caret-end.xml"
 $breed=One (AppNodes $focus | Where-Object {$_.focused -ceq 'true' -and $_.text -ceq 'Golden Retriever'}) 'retained focused breed'
 $caret=BreedCaret $breed.GetAttribute('bounds')
 if($caret.x -ne 869 -or $caret.y -ne 408){throw 'End of rendered breed field geometry drift'}
 $c3="$repo/output-evidence/ui-v033-v034-runtime/day-122/b2-native-20261120-c3"
 $commands=Get-Content -LiteralPath "$c3/commands.json" -Raw -Encoding UTF8 | ConvertFrom-Json
 $h=@($commands|Where-Object {@($_.argv).Count -ge 6 -and $_.argv[3] -ceq 'uiautomator' -and $_.argv[-1].EndsWith('PetEdit-start.xml',[StringComparison]::Ordinal)})
 $ok=@($commands|Where-Object {@($_.argv).Count -ge 6 -and $_.argv[3] -ceq 'uiautomator' -and $_.argv[-1].EndsWith('Onboarding-start.xml',[StringComparison]::Ordinal)})
 if($h.Count -ne 1 -or $ok.Count -ne 1){throw 'Missing unique c3 evidence'}
 $bad=if($env:PAWMATE_B2_LEGACY_DUMP -ceq '1'){'READY'}else{DumpDecision $h[0].argv[-1] ([IO.File]::ReadAllText("$c3/ANDROID-STRESS-PetEdit-start.uiautomator.txt")) $h[0]}
 $good=DumpDecision $ok[0].argv[-1] ([IO.File]::ReadAllText("$c3/ANDROID-STRESS-Onboarding-start.uiautomator.txt")) $ok[0]
 if($bad -cne 'NULL_ROOT' -or $good -cne 'READY' -or (DumpDecision '/expected.xml' 'UI hierchary dumped to: /wrong.xml' @{exit_code=0;stderr=''}) -cne 'INVALID' -or
  (DumpDecision '/expected.xml' '' @{exit_code=0;stderr='Permission denied'}) -cne 'INVALID'){throw 'Native dump readiness fixture failed'}
 $c4="$repo/output-evidence/ui-v033-v034-runtime/day-122/b2-native-20261120-c4"
 [xml]$saveTree=Get-Content -LiteralPath "$c4/ANDROID-STRESS-PetEdit-save-ime-0.xml" -Raw -Encoding UTF8
 $label=if($env:PAWMATE_B2_LEGACY_SAVE_NAME -ceq '1'){'Cập nhật hồ sơ'}else{$petSaveLabel}
 $save=One (WithLabel (AppNodes $saveTree) $label | Where-Object {$_.class -ceq 'android.widget.Button' -and $_.enabled -ceq 'true' -and $_.clickable -ceq 'true'}) 'native Pet Edit save action'
 if($save.GetAttribute('bounds') -cne '[48,624][912,819]'){throw 'CTA geometry fixture drift'}
 $c5="$repo/output-evidence/ui-v033-v034-runtime/day-122/b2-native-20261120-c5"
 [xml]$early=Get-Content -LiteralPath "$c5/ANDROID-STRESS-PetEdit-caret-end.xml" -Raw -Encoding UTF8
 $earlyBreed=One (AppNodes $early | Where-Object {$_.focused -ceq 'true' -and $_.text -ceq 'Golden Retriever'}) 'transitional breed focus'
 $transition=ImeTop ([IO.File]::ReadAllText("$c5/ANDROID-STRESS-PetEdit-caret-end-display.txt")) 960 1704
 if($transition -ne 855 -or $earlyBreed.GetAttribute('bounds') -cne '[48,1042][912,1246]' -or
  $breed.GetAttribute('bounds') -cne '[48,306][912,510]'){throw 'IME transition replay failed'}
 Write-Output 'B2 selection fixture PASS: archived safe/clipped/IME-occluded field, NFC and actual Android IME frame';return
}
if($Correction){
 $first="$repo/output-evidence/ui-v033-v034-runtime/day-122/b2-native-20261120"
 $terminal="$first/terminal.json"
 if((Get-FileHash -LiteralPath $terminal).Hash -cne '46A339654257106B55813E6DF493952E7B81EC54B4B15D50A8A21C21ACFA1733'){throw 'B2 first-failure receipt drift'}
 $prior=Get-Content -LiteralPath $terminal -Raw -Encoding UTF8 | ConvertFrom-Json
 if($prior.cases_complete -ne 0 -or $prior.cleanup.owned_stop.decision -cne 'PASS' -or
  -not $prior.cleanup.owned_stop.serial_absent -or -not $prior.cleanup.owned_stop.ports_absent -or
  -not $prior.cleanup.original_avd_unchanged -or -not $prior.cleanup.original_gate_unchanged -or
  $prior.cleanup.restore_error -cnotmatch 'device offline' -or
  (Get-Item -LiteralPath "$first/ANDROID-STRESS-PetEdit-breed-0.png").Length -ne 0){throw 'Fresh-clone stream correction not admitted'}
 # The first clone is sealed, not reusable. The original AVD was never a write target.
 $streamDriver="$dir/Invoke-RescueStateR61.ps1"
 if((Get-FileHash -LiteralPath $streamDriver).Hash -cne '76F4BDD59430A0A4CD243F0026A951C2C05B1F7B4AAEC3B6F56313CEB312B3D2'){throw 'Pinned PNG stream adapter changed'}
 $streamCode=[IO.File]::ReadAllText($streamDriver).Replace("`r`n","`n")
 $from=$streamCode.IndexOf('function Capture([string]$name,[switch]$png)',[StringComparison]::Ordinal)
 $to=$streamCode.IndexOf("`n'@",$from,[StringComparison]::Ordinal)
 if($from -lt 0 -or $to -le $from){throw 'Pinned capture block missing'}
 $streamBlock=$streamCode.Substring($from,$to-$from).Replace('d122-r61-c1-','d122-b2-c1-')
}
if($Correction -ge 2){
 $c1="$first-c1"
 if((Get-FileHash -LiteralPath "$c1/terminal.json").Hash -cne '2C118FCE641F6FDB7574EEEA36C76C2DCE5FFAB5683ED27A25C40C324ED97F0D'){throw 'B2 adapter failure receipt drift'}
 $previous=Get-Content -LiteralPath "$c1/terminal.json" -Raw -Encoding UTF8 | ConvertFrom-Json
 if($previous.cases_complete -ne 0 -or $previous.run_error -or -not $previous.cleanup.settings_restored -or
  $previous.cleanup.owned_stop.decision -cne 'PASS' -or -not $previous.cleanup.original_gate_unchanged){throw 'Adapter-only correction not admitted'}
 foreach($id in @('PetEdit','Onboarding','ShelterChat')){
  $row=Get-Content -LiteralPath "$c1/ANDROID-STRESS-$id.json" -Raw -Encoding UTF8 | ConvertFrom-Json
  if($row.verdict -cne 'INCONCLUSIVE' -or $row.first_failure -cnotmatch "^The term 'Tap' is not recognized" -or
   @($row.observations.PSObject.Properties).Count -ne 0){throw "Unexpected first failure: $id"}
 }
}
if($Correction -ge 3){
 $c2="$first-c2"
 if((Get-FileHash -LiteralPath "$c2/terminal.json").Hash -cne 'B17B5682788F62A3307EBB733CDF58F598E3EF8B45FFBADB88D4FB229F17B647'){throw 'B2 action failure receipt drift'}
 $previous=Get-Content -LiteralPath "$c2/terminal.json" -Raw -Encoding UTF8 | ConvertFrom-Json
 if($previous.run_error -or -not $previous.cleanup.settings_restored -or -not $previous.cleanup.original_avd_unchanged -or -not $previous.cleanup.original_gate_unchanged -or
  $previous.cleanup.owned_stop.decision -cne 'PASS' -or -not $previous.cleanup.owned_stop.serial_absent -or -not $previous.cleanup.owned_stop.ports_absent){throw 'B2 action correction not admitted'}
 $pet=Get-Content -LiteralPath "$c2/ANDROID-STRESS-PetEdit.json" -Raw -Encoding UTF8 | ConvertFrom-Json
 $intro=Get-Content -LiteralPath "$c2/ANDROID-STRESS-Onboarding.json" -Raw -Encoding UTF8 | ConvertFrom-Json
 if($pet.verdict -cne 'INCONCLUSIVE' -or $pet.first_failure -cne 'Expected exactly one changed breed value; found 0' -or
  $intro.verdict -cne 'INCONCLUSIVE' -or $intro.first_failure -cne 'Archived Onboarding overlap not reproduced before interaction'){throw 'B2 action failure classes do not match correction'}
}
if($Correction -ge 4){
 $c3="$first-c3"
 if((Get-FileHash -LiteralPath "$c3/terminal.json").Hash -cne '677110F5838D7EF9BF2EF23B5AF94786AF0F7A47F4E57F3BD9FCBD3A34AAE678'){throw 'B2 null-root receipt drift'}
 $previous=Get-Content -LiteralPath "$c3/terminal.json" -Raw -Encoding UTF8 | ConvertFrom-Json
 $pet=Get-Content -LiteralPath "$c3/ANDROID-STRESS-PetEdit.json" -Raw -Encoding UTF8 | ConvertFrom-Json
 if($previous.cases_complete -ne 1 -or $previous.run_error -or -not $previous.cleanup.settings_restored -or
  -not $previous.cleanup.original_avd_unchanged -or -not $previous.cleanup.original_gate_unchanged -or
  $previous.cleanup.owned_stop.decision -cne 'PASS' -or -not $previous.cleanup.owned_stop.serial_absent -or -not $previous.cleanup.owned_stop.ports_absent -or
  $pet.verdict -cne 'INCONCLUSIVE' -or $pet.first_failure -cnotmatch 'PetEdit-start\.xml: No such file or directory$'){throw 'Pet Edit checkpoint-only correction not admitted'}
 $oldDump=Get-Content -LiteralPath "$c3/commands.json" -Raw -Encoding UTF8 | ConvertFrom-Json | Where-Object {@($_.argv).Count -ge 6 -and $_.argv[3] -ceq 'uiautomator' -and $_.argv[-1].EndsWith('PetEdit-start.xml',[StringComparison]::Ordinal)}
 if((DumpDecision $oldDump.argv[-1] '' $oldDump) -cne 'NULL_ROOT'){throw 'Unexpected null-root evidence'}
}
if($Correction -ge 5){
 $c4="$first-c4"
 if((Get-FileHash -LiteralPath "$c4/terminal.json").Hash -cne 'B636FDB5E3AB9572550B998F697DB6DDA6988EEC16F1393EDA2E47D0F5E84ABE'){throw 'B2 save selector receipt drift'}
 $previous=Get-Content -LiteralPath "$c4/terminal.json" -Raw -Encoding UTF8 | ConvertFrom-Json
 $pet=Get-Content -LiteralPath "$c4/ANDROID-STRESS-PetEdit.json" -Raw -Encoding UTF8 | ConvertFrom-Json
 if($previous.run_error -or -not $previous.cleanup.settings_restored -or -not $previous.cleanup.original_avd_unchanged -or
  -not $previous.cleanup.original_gate_unchanged -or $previous.cleanup.owned_stop.decision -cne 'PASS' -or
  -not $previous.cleanup.owned_stop.serial_absent -or -not $previous.cleanup.owned_stop.ports_absent -or
  $pet.verdict -cne 'INCONCLUSIVE' -or $pet.first_failure -cne 'No safe control: Cập nhật hồ sơ (bound 6 scrolls)'){throw 'Pet Edit CTA-only correction not admitted'}
 [xml]$saveTree=Get-Content -LiteralPath "$c4/ANDROID-STRESS-PetEdit-save-ime-0.xml" -Raw -Encoding UTF8
 $null=One (WithLabel (AppNodes $saveTree) $petSaveLabel | Where-Object {$_.class -ceq 'android.widget.Button' -and $_.enabled -ceq 'true' -and $_.clickable -ceq 'true'}) 'corrected CTA in prior receipt'
}
if($Correction -eq 6){
 $c5="$first-c5"
 if((Get-FileHash -LiteralPath "$c5/terminal.json").Hash -cne '202B9BD96DAA89B9496A90DC9B6F152895A2F22D7512B4AA9C9B3B6DDB7C062A'){throw 'B2 IME transition receipt drift'}
 $previous=Get-Content -LiteralPath "$c5/terminal.json" -Raw -Encoding UTF8 | ConvertFrom-Json
 $pet=Get-Content -LiteralPath "$c5/ANDROID-STRESS-PetEdit.json" -Raw -Encoding UTF8 | ConvertFrom-Json
 if($previous.run_error -or -not $previous.cleanup.settings_restored -or -not $previous.cleanup.original_avd_unchanged -or
  -not $previous.cleanup.original_gate_unchanged -or $previous.cleanup.owned_stop.decision -cne 'PASS' -or
  -not $previous.cleanup.owned_stop.serial_absent -or -not $previous.cleanup.owned_stop.ports_absent -or
  $pet.verdict -cne 'INCONCLUSIVE' -or $pet.first_failure -cne 'Focused breed not fully above native IME'){throw 'Pet Edit IME settlement correction not admitted'}
}

function SwipeB2([int]$w,[int]$from,[int]$to) {
 if($from -eq $to){throw 'Empty swipe'}
 $x=[int]($w/2)
 $null=A @('shell','input','touchscreen','swipe',"$x","$from","$x","$to",'420')
}
function IsControl($node) { $node.clickable -ceq 'true' -and $node.enabled -ceq 'true' }
function IsSafe($node,[int]$top,[int]$bottom) {
 $b=@(Bounds $node)
 $b[1] -ge $top -and $b[3] -le $bottom
}
function SeekControl([string]$key,[string]$label,[int]$w,[int]$top,[int]$bottom,[int]$direction=1,[int]$max=6,[switch]$editor) {
 for($i=0;$i -le $max;$i++){
  $tree=Capture "$key-$i" -png
  $nodes=@(WithLabel (AppNodes $tree) $label | Where-Object {
   ((-not $editor -and (IsControl $_)) -or ($editor -and $_.class -ceq 'android.widget.EditText' -and $_.enabled -ceq 'true')) -and (IsSafe $_ $top $bottom)
  })
  if($nodes.Count -gt 1){throw "Ambiguous safe control: $label"}
  if($nodes.Count -eq 1){return $nodes[0]}
  if($i -lt $max){
   $distance=$bottom-$top
   $from=$top+[int]($distance*0.78);$to=$top+[int]($distance*0.4)
   if($direction -eq 1){SwipeB2 $w $from $to}else{SwipeB2 $w $to $from}
  }
 }
 throw "No safe control: $label (bound $max scrolls)"
}
function DeviceBounds([string]$key,[int]$w,[int]$h){
 $raw=A @('shell','dumpsys','window','displays')
 Raw "$key-display.txt" $raw
 $bar=@([regex]::Matches($raw,'type=statusBars frame=\[0,0\]\[(\d+),(\d+)\] visible=true') |
  Where-Object {[int]$_.Groups[1].Value -eq $w} | ForEach-Object {[int]$_.Groups[2].Value} | Select-Object -Unique)
 if($bar.Count -ne 1 -or $bar[0] -le 0){throw 'No native status bar inset'}
 @{top=$bar[0];ime=(ImeTop $raw $w $h)}
}
function AppLaunch([string]$key,[string]$label){
 $null=A @('shell','am','force-stop',$pkg)
 $raw=A @('shell','am','start','-W','-n',"$pkg/.MainActivity")
 Raw "$key-launch.txt" $raw
 if(-not (LaunchStatus $raw)){throw 'QA launch unsuccessful'}
 $tree=Capture "$key-launcher"
 $action=One (WithLabel (AppNodes $tree) $label | Where-Object {IsControl $_}) $label
 $null=Tap $action
}
function CaseB2($case){
 $key=$case.id;$w=$case.w;$h=$case.h;$visible=$h-90
 $r=[ordered]@{id=$key;physical=@($w,$h);font_scale='2.0';observations=[ordered]@{};verdict='NOT_RUN';first_failure=$null}
 try {
  AppLaunch $key $case.launch
  $early=Capture "$key-start" -png
  $dim=DeviceBounds "$key-start" $w $h
  $r.observations.status_bar_bottom_px=$dim.top
  if($dim.ime){throw 'IME present before starting a fresh case'}
  switch($case.kind){
   'pet' {
    $breed=SeekControl "$key-breed" 'Golden Retriever' $w $dim.top $visible -editor
    $r.observations.breed_tap=Tap $breed
    if($Correction -lt 3){$null=A @('shell','input','keyevent','KEYCODE_MOVE_END')}
    $edit=$null;$ime=0
    $settle=if($Correction -eq 6){4}else{1}
    for($probe=0;$probe -lt $settle;$probe++){
     $name=if($Correction -eq 6){"$key-caret-$probe"}else{"$key-caret-end"}
     $beforeIme=if($Correction -eq 6){(DeviceBounds "$name-before" $w $h).ime}else{0}
     $focus=Capture $name -png
     $edit=One ((AppNodes $focus) | Where-Object {$_.class -ceq 'android.widget.EditText' -and $_.focused -ceq 'true' -and $_.text -ceq 'Golden Retriever'}) 'focused complete breed'
     $ime=(DeviceBounds $name $w $h).ime
     if($ime -gt 0 -and ($Correction -ne 6 -or $beforeIme -eq $ime) -and (IsSafe $edit $dim.top $ime)){
      $r.observations.stable_caret_checkpoint=$name;break
     }
    }
    if($Correction -eq 6 -and -not $r.observations.stable_caret_checkpoint){throw 'IME focus did not settle to a fully reachable field'}
    if(-not $ime -or -not (IsSafe $edit $dim.top $ime)){throw 'Focused breed not fully above native IME'}
    $r.observations.ime_top_px=$ime
    if($Correction -ge 3){
     $caret=BreedCaret $edit.GetAttribute('bounds')
     $null=A @('shell','input','tap',"$($caret.x)","$($caret.y)")
     $r.observations.caret_tap=$caret
    }
    $null=A @('shell','input','text','%sQA')
    $changed=Capture "$key-edited" -png
    $null=One (AppNodes $changed | Where-Object {$_.focused -ceq 'true' -and $_.text -ceq 'Golden Retriever QA'}) 'changed breed value'
    $saveLabel=if($Correction -ge 5){$petSaveLabel}else{'Cập nhật hồ sơ'}
    $save=SeekControl "$key-save-ime" $saveLabel $w $dim.top $ime
    $r.observations.ime_save=(DeviceBounds "$key-before-save" $w $h).ime
    if($r.observations.ime_save -ne $ime){throw 'IME changed before save; stale geometry'}
    $r.observations.save_tap=Tap $save
    $done=Capture "$key-saved" -png
    $null=One (WithLabel (AppNodes $done) 'QA PET SAVED: Golden Retriever QA') 'offline pet update payload'
    if((DeviceBounds "$key-saved" $w $h).ime){throw 'IME still visible after save'}
   }
   'chat' {
    $status=$false
    for($i=0;$i -lt 6;$i++){
     $v=Capture "$key-status-$i" -png
     $matches=@(WithLabel (AppNodes $v) 'Đang chờ phản hồi' | Where-Object {IsSafe $_ $dim.top ([int]($h*0.69))})
     if($matches.Count -eq 1){$status=$true;break}
     SwipeB2 $w ([int]($h*0.59)) ([int]($h*0.36))
    }
    if(-not $status){throw 'Full chat status not identified at a safe point in the scroll region'}
    $r.observations.readable_status_checkpoint="$key-status-$i"
    $quick=SeekControl "$key-chip" 'Soạn nhanh: Đặt lịch hẹn' $w $dim.top $visible -max 0
    $r.observations.quick_tap=Tap $quick
    $draft=Capture "$key-draft-ime" -png
    $null=One (AppNodes $draft | Where-Object {$_.class -ceq 'android.widget.EditText' -and $_.text -ceq 'Đặt lịch hẹn'}) 'quick reply draft exact text'
    $ime=(DeviceBounds "$key-draft-ime" $w $h).ime
    if(-not $ime){throw 'Quick reply did not expose the Android IME'}
    $r.observations.ime_top_px=$ime
    $send=SeekControl "$key-send" 'Gửi tin nhắn' $w $dim.top $ime -max 0
    $r.observations.send_tap=Tap $send
    $done=$false
    for($j=0;$j -lt 5;$j++){
     $v=Capture "$key-delivery-$j" -png
     $hits=@(WithLabel (AppNodes $v | Where-Object {$_.class -cne 'android.widget.EditText'}) 'Đặt lịch hẹn')
     if($hits.Count -eq 1){$done=$true;break}
     if($j -eq 0 -and (DeviceBounds "$key-delivery-$j" $w $h).ime){$null=A @('shell','input','keyevent','4')}
     SwipeB2 $w ([int]($h*0.47)) ([int]($h*0.28))
    }
    if(-not $done){throw 'No sent chat bubble (draft is not delivery)'}
    $r.observations.sent_bubble_checkpoint="$key-delivery-$j"
    $d=DeviceBounds "$key-delivered" $w $h
    if($d.ime){$null=A @('shell','input','keyevent','4')}
    $draftClosed=Capture "$key-ime-closed" -png
    if((DeviceBounds "$key-ime-closed" $w $h).ime -or
      @(WithLabel (AppNodes $draftClosed) 'Soạn nhanh: Đặt lịch hẹn' | Where-Object {IsControl $_}).Count -ne 1){throw 'Composer did not return to the IME-closed state'}
   }
   'onboarding' {
    $sawClipped=$false
    $scans=if($Correction -eq 3){7}else{6}
    for($i=0;$i -lt $scans;$i++){
     $v=Capture "$key-overlap-$i" -png
     $edit=@(AppNodes $v | Where-Object {$_.class -ceq 'android.widget.EditText'})
     if($edit.Count -eq 3 -and @(WithLabel (AppNodes $v) 'Tiếp tục').Count -eq 1 -and @(Bounds $edit[0])[1] -lt $dim.top){$sawClipped=$true;break}
     if($i -lt ($scans-1)){SwipeB2 $w ([int]($h*0.76)) ([int]($h*0.55))}
    }
    if(-not $sawClipped){throw 'Archived Onboarding overlap not reproduced before interaction'}
    $r.observations.overlap_checkpoint="$key-overlap-$i"
    for($j=0;$j -lt 5;$j++){
     SwipeB2 $w ([int]($h*0.48)) ([int]($h*0.61))
     $restored=Capture "$key-field-reachable-$j" -png
     $name=OnboardingName $restored $dim.top $visible
     if($name){break}
    }
    if(-not $name){throw 'Name field could not be recovered from the overlap'}
    $r.observations.name_tap=Tap $name
    $null=A @('shell','input','text','MochiQA')
    $typed=Capture "$key-typed" -png
    $null=One (AppNodes $typed | Where-Object {$_.class -ceq 'android.widget.EditText' -and $_.focused -ceq 'true' -and $_.text -ceq 'MochiQA'}) 'focused typed name'
    $r.observations.ime_top_px=(DeviceBounds "$key-typed" $w $h).ime
    if(-not $r.observations.ime_top_px){throw 'Expected real Onboarding IME'}
    $null=A @('shell','input','keyevent','4')
    if((DeviceBounds "$key-ime-closed" $w $h).ime){throw 'Expected IME to close without leaving Onboarding'}
    $next=SeekControl "$key-continue" 'Tiếp tục' $w $dim.top $visible
    $r.observations.continue_tap=Tap $next
    $landed=Capture "$key-register-draft" -png
    $null=One (WithLabel (AppNodes $landed) 'QA REGISTER: MochiQA') 'onboarding register destination with persisted name'
   }
  }
  $r.verdict='ACTIONS_CONFIRMED'
 }catch{$r.verdict='INCONCLUSIVE';$r.first_failure=$_.Exception.Message;$r.stack=$_.ScriptStackTrace}
 finally {Save $key $r;$cases.Add($r)}
 Write-Output "$key $($r.verdict) $($r.first_failure)"
}

$code=[IO.File]::ReadAllText($template).Replace("`r`n","`n")
function Edit([string]$before,[string]$after){
 if(-not $script:code.Contains($before)){throw "Pinned lifecycle edit target missing: $before"}
 $script:code=$script:code.Replace($before,$after)
}
Edit '$PSScriptRoot' '$dir'
Edit '$PSCommandPath' '$entry'
Edit 'closure-20261118-r49' 'b2-build-20261120'
Edit 'closure-20261118-r54' $run
$cloneName=if($canary){'d122-c1-touch-avd'}else{"d122-b2-device$suffix-avd"}
Edit 'd122-r54-avd' $cloneName
Edit 'd122-r54-$name' 'd122-b2-$name'
if($Correction){
 $from=$code.IndexOf('function Capture([string]$name,[switch]$png)',[StringComparison]::Ordinal)
 $endHelper=if($Correction -ge 2){'function Tap('}else{'function LaunchStatus('}
 $to=$code.IndexOf($endHelper,$from,[StringComparison]::Ordinal)
 if($from -lt 0 -or $to -le $from){throw 'Lifecycle capture boundary drift'}
 $code=$code.Substring(0,$from)+$streamBlock+"`n"+$code.Substring($to)
}
if($Correction -ge 4){
 Edit @'
  $dump=A @('shell','uiautomator','dump',$remote) 9000
  Raw "$name.uiautomator.txt" $dump
'@ @'
  for($attempt=0;$attempt -le 1;$attempt++){
   TimeLeft
   $dump=A @('shell','uiautomator','dump',$remote) 9000
   Raw "$name.uiautomator-$attempt.txt" $dump
   $receipt=$journal[$journal.Count-1]
   $decision=DumpDecision $remote $dump $receipt
   Save "$name.uiautomator-$attempt" @{stdout=$dump;stderr=$receipt.stderr;exit_code=$receipt.exit_code;decision=$decision}
   if($decision -ceq 'READY'){break}
   if($decision -cne 'NULL_ROOT' -or $attempt -eq 1){throw "Native hierarchy $decision; no XML read"}
  }
'@
}
Edit 'D122-VIS-001 P1-11 Write Review native Back only; no state submitted' $scope
Edit 'R53 exact multiline clinic identity and premature Wi-Fi readback; verify fixture identity and two consecutive exact restores' 'B2 exact interaction oracles, ordinary input only'
Edit 'AddMinutes(12)' 'AddMinutes(16)'
Edit 'Device is not clean for native Back setup' 'Device is not clean for offline B2 setup'
Edit 'Case "ANDROID-P1-11-$($viewport.dp)" $viewport.w $viewport.h' @'
  $null=A @('shell','settings','put','system','font_scale','2.0')
  if((A @('shell','settings','get','system','font_scale')) -cne '2.0'){throw 'font scale readback failed'}
  foreach($b2case in $viewport.cases){CaseB2 @{id=$b2case[0];launch=$b2case[1];kind=$b2case[2];w=$viewport.w;h=$viewport.h}}
'@
$oldViewports="@(@{dp='360x800';w=1080;h=2400},@{dp='430x932';w=1290;h=2796})"
if($Correction -ge 4){
 Edit $oldViewports "@(@{dp='320x568';w=960;h=1704;cases=@(,@('ANDROID-STRESS-PetEdit','QA B2 Pet Edit','pet'))})"
}elseif($Correction -eq 3){
 Edit $oldViewports @'
@(@{dp='320x568';w=960;h=1704;cases=@(,@('ANDROID-STRESS-PetEdit','QA B2 Pet Edit','pet'))+@(,@('ANDROID-STRESS-Onboarding','QA B2 Onboarding','onboarding'))})
'@
}else{
 Edit $oldViewports @'
@(@{dp='320x568';w=960;h=1704;cases=@(,@('ANDROID-STRESS-PetEdit','QA B2 Pet Edit','pet'))+@(,@('ANDROID-STRESS-Onboarding','QA B2 Onboarding','onboarding'))},
  @{dp='360x800';w=1080;h=2400;cases=@(,@('ANDROID-STRESS-ShelterChat','QA B2 Shelter Chat','chat'))})
'@
}
Edit @'
    $null=A @('shell','wm','size','reset');$null=A @('shell','wm','density','reset')
'@ @'
    if($before.font -ceq 'null'){$null=A @('shell','settings','delete','system','font_scale')}
    else{$null=A @('shell','settings','put','system','font_scale',$before.font)}
    $null=A @('shell','wm','size','reset');$null=A @('shell','wm','density','reset')
'@
Edit "`$_.native_touch -cne 'NOT_RUN' -and `$_.android_back -cne 'NOT_RUN' -and -not `$_.first_failure" "`$_.verdict -ceq 'ACTIONS_CONFIRMED' -and -not `$_.first_failure"
if($Correction -ge 4){Edit '$complete -ne 2' '$complete -ne 1'}elseif($Correction -ne 3){Edit '$complete -ne 2' '$complete -ne 3'}
if($canary){
 $firstAction=$code.IndexOf(" `$installRequested=`$true`n",[StringComparison]::Ordinal)
 $afterActions=$code.IndexOf("} catch {`$runFailure=", $firstAction,[StringComparison]::Ordinal)
 if($firstAction -lt 0 -or $afterActions -le $firstAction){throw 'Pinned canary dispatch boundary missing'}
 $action=@'
 $plan=Get-Content "$out/bootstrap-intent.json" -Raw -Encoding UTF8 | ConvertFrom-Json
 $process=Get-Process -Id $owner.pid -ErrorAction Stop
 $live=Get-Day122BootstrapIdentity $process $plan
 if($live.start_time -cne $owner.start_time -or $live.command_line -cne $owner.command_line){throw 'No C1 dispatch: clone identity changed'}
 & node "$dir/c1-all-node-canary.mjs" --record $out $adb
 if($LASTEXITCODE -ne 0){throw "C1 witness exit $LASTEXITCODE"}
 $witness=Get-Content -LiteralPath "$out/c1-result.json" -Raw -Encoding UTF8 | ConvertFrom-Json
 if($witness.status -cne 'PASS' -or $witness.talkback_acceptance -ne $false){throw 'Invalid C1 witness verdict'}
 $cases.Add(@{verdict='ACTIONS_CONFIRMED';first_failure=$null})
'@
 $code=$code.Substring(0,$firstAction)+$action+"`n"+$code.Substring($afterActions)
 Edit '$complete -ne 3' '$complete -ne 1'
}
if($env:PAWMATE_B2_PARSE_ONLY -ceq '1'){
 $ast=[ScriptBlock]::Create($code).Ast
 foreach($helper in @('Capture','Tap','Bounds','LaunchStatus','ParseNativeHierarchy','TimeLeft')){
  $matches=@($ast.FindAll({param($node) $node -is [System.Management.Automation.Language.FunctionDefinitionAst] -and $node.Name -ceq $helper},$true))
  if($matches.Count -ne 1){throw "Composed lifecycle missing or duplicate required helper: $helper"}
 }
 Write-Output 'Pinned composed lifecycle syntax and helper contract PASS';return
}
& ([ScriptBlock]::Create($code)) -Mode Device
exit $LASTEXITCODE
