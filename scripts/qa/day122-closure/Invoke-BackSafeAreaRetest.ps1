# D122-VIS-001: ordinary Android actions, not TalkBack proof.
param([ValidateSet('Fixture','Device')][string]$Mode='Fixture',[ValidateSet(0,1,2)][int]$Correction=0)
$ErrorActionPreference='Stop'
$PSDefaultParameterValues=@{'ConvertFrom-Json:DateKind'='String'}
$dir=$PSScriptRoot;$entry=$PSCommandPath
$repo=(Resolve-Path -LiteralPath "$dir/../../..").Path
$root="$repo/output-evidence/ui-v033-v034-runtime/day-122"
$base="$dir/Invoke-BackR54.ps1"
$suffix=if($Correction){"-c$Correction"}else{''}
$runName="back-deviation-native-20261119$suffix"
if($Correction){
 $first="$root/back-deviation-native-20261119"
 $old=Get-Content -LiteralPath "$first/terminal.json" -Raw -Encoding UTF8 | ConvertFrom-Json
 $failed=Get-Content -LiteralPath "$first/ANDROID-P1-03-360x800.json" -Raw -Encoding UTF8 | ConvertFrom-Json
 if($old.cases_complete -ne 0 -or $old.cleanup.owned_stop.decision -cne 'PASS' -or
    -not $old.cleanup.settings_restored -or $failed.first_failure -cne 'Origin screen heading missing'){
  throw 'Only the proven Register heading fixture correction is admitted'
 }
}
if($Correction -eq 2){
 $c1="$root/back-deviation-native-20261119-c1"
 $old=Get-Content -LiteralPath "$c1/terminal.json" -Raw -Encoding UTF8 | ConvertFrom-Json
 $failed=Get-Content -LiteralPath "$c1/ANDROID-P1-11-360x800.json" -Raw -Encoding UTF8 | ConvertFrom-Json
 if($old.cases_complete -ne 1 -or $old.cleanup.owned_stop.decision -cne 'PASS' -or -not $old.cleanup.settings_restored -or
    $failed.first_failure -cne 'No actual Android IME inset' -or $failed.native_touch -cne 'DESTINATION_CONFIRMED' -or
    $failed.android_back -cne 'DESTINATION_CONFIRMED'){throw 'Only the proven Android IME parser correction is admitted'}
}
if((Get-FileHash -LiteralPath $base).Hash -ne 'B8E2ECCC002BD7D22EE86F765B880E868889776F685FDD9183279AF4617E3114' -or
   (Get-FileHash -LiteralPath "$root/closure-20261118-r54/terminal.json").Hash -ne '8B053DC88EEC3328ADF2FC1DB37E21E026EDE90D29750B57DA7FB21DB3A48658'){
 throw 'Historical lifecycle or baseline receipt changed'
}
function Get-BarBottom([string]$display,[int]$width){
 $bars=@([regex]::Matches($display,'type=statusBars frame=\[0,0\]\[(\d+),(\d+)\] visible=true') |
  Where-Object {[int]$_.Groups[1].Value -eq $width} | ForEach-Object {[int]$_.Groups[2].Value} | Select-Object -Unique)
 if($bars.Count -ne 1 -or $bars[0] -le 0){throw 'Status bar top inset not identified uniquely'}
 return $bars[0]
}
function Require-SafeBack([int[]]$bounds,[int]$bar,[int]$w,[int]$h){
 if($bounds.Count -ne 4 -or $bounds[0] -lt 0 -or $bounds[1] -lt $bar -or $bounds[2] -gt $w -or
    $bounds[3] -gt $h -or ($bounds[2]-$bounds[0]) -lt 144 -or ($bounds[3]-$bounds[1]) -lt 144){
  throw "Back hitbox unsafe: [$($bounds -join ',')] with status bar $bar and viewport ${w}x$h"
 }
}
function Get-ImeTop([string]$display,[int]$w,[int]$h){
 $hits=@([regex]::Matches($display,'(?m)^\s+InsetsSource id=\S+ type=ime frame=\[0,(\d+)\]\[(\d+),(\d+)\](?: visibleFrame=\[\d+,\d+\]\[\d+,\d+\])? visible=true(?:\s|$)') |
  Where-Object {[int]$_.Groups[2].Value -eq $w -and [int]$_.Groups[3].Value -eq $h})
 if($hits.Count -gt 1){throw 'Ambiguous visible IME insets'}
 if($hits.Count -eq 0){return 0}
 return [int]$hits[0].Groups[1].Value
}
if($Mode -eq 'Fixture'){
 foreach($surface in @(@{run='r53';id='P1-03'},@{run='r54';id='P1-11'})){
  foreach($size in @(@{id='360x800';w=1080;h=2400;bar=136},@{id='430x932';w=1290;h=2796;bar=158})){
   $p="$root/closure-20261118-$($surface.run)/ANDROID-$($surface.id)-$($size.id)"
   $bar=Get-BarBottom ([IO.File]::ReadAllText("$p-display.txt")) $size.w
   if($bar -ne $size.bar){throw 'Recorded status bar height mismatch'}
   [xml]$xml=[IO.File]::ReadAllText("$p-before.xml")
   $node=$xml.SelectSingleNode("//node[@content-desc='Quay lại']")
   $b=@([regex]::Matches($node.GetAttribute('bounds'),'\d+')|ForEach-Object {[int]$_.Value})
   $rejected=$false
   try {Require-SafeBack $b $bar $size.w $size.h} catch {if($_.Exception.Message -notlike 'Back hitbox unsafe:*'){throw};$rejected=$true}
   if(-not $rejected){throw 'Accepted old unsafe bounds'}
   Require-SafeBack @($b[0],($b[1]+$bar),$b[2],($b[3]+$bar)) $bar $size.w $size.h
  }
 }
 if($Correction -eq 2){
  $raw=[IO.File]::ReadAllText("$c1/ANDROID-P1-11-360x800-ime-displays.txt")
  if($raw -match 'type=ime frame=\[\d+,\d+\]\[\d+,\d+\] visible=true' -or (Get-ImeTop $raw 1080 2400) -ne 1491 -or
     (Get-ImeTop $raw 1290 2796) -ne 0 -or (Get-ImeTop ($raw -replace 'visible=true','visible=false') 1080 2400) -ne 0){throw 'Real IME fixture replay failed'}
  Write-Output 'IME replay: legacy misses visibleFrame; new reader proves 909px inset, rejects wrong display and hidden state'
 }
}
$code=[IO.File]::ReadAllText($base).Replace("`r`n","`n")
function Edit([string]$before,[string]$after){
 if(-not $script:code.Contains($before)){throw "Pinned runner edit target missing: $before"}
 $script:code=$script:code.Replace($before,$after)
}
Edit '$PSScriptRoot' '$dir'
Edit '$PSCommandPath' '$entry'
Edit 'closure-20261118-r49' 'back-deviation-build-20261119'
Edit 'closure-20261118-r54' $runName
Edit 'd122-r54-avd' "d122-safe-area-retest$suffix-avd"
Edit 'd122-r54-$name' 'd122-back-retest-$name'
Edit 'D122-VIS-001 P1-11 Write Review native Back only; no state submitted' 'D122-VIS-001 Register and Write Review, app/system Back and real IME; no state submitted'
Edit 'R53 exact multiline clinic identity and premature Wi-Fi readback; verify fixture identity and two consecutive exact restores' 'Q1 allowlisted production fix; before/after Back and actual status/IME insets'
Edit 'function OpenScreen([string]$key,[int]$w,[int]$h)' 'function OpenScreen([string]$key,[string]$flow,[int]$w,[int]$h)'
Edit '$null=Tap (Clickable $tree ''QA_OPEN_VET'')' @'
if($flow -ceq 'register'){$null=Tap (Clickable $tree 'QA_OPEN_REGISTER');return}
 $null=Tap (Clickable $tree 'QA_OPEN_VET')
'@
Edit 'function Case([string]$id,[int]$w,[int]$h)' 'function Case([string]$id,[string]$flow,[int]$w,[int]$h)'
Edit "flow='review';physical=" 'flow=$flow;physical='
Edit 'OpenScreen $id $w $h' 'OpenScreen $id $flow $w $h'
Edit 'OpenScreen "$id-system" $w $h' 'OpenScreen "$id-system" $flow $w $h'
Edit 'if(-not (HasReviewHeading $before))' 'if(-not (Origin $before $flow))'
Edit 'if(-not (HasReviewHeading $systemBefore))' 'if(-not (Origin $systemBefore $flow))'
Edit 'Raw "$id-display.txt" (A @(''shell'',''dumpsys'',''window'',''displays''))' @'
$disp=A @('shell','dumpsys','window','displays')
  Raw "$id-display.txt" $disp
  $result.status_bar_bottom_px=Get-BarBottom $disp $w
  Require-SafeBack @(Bounds (Clickable $before 'Quay lại')) $result.status_bar_bottom_px $w $h
'@
Edit 'if(Expected $after)' 'if(Destination $after $flow touch)'
Edit 'if(Expected $systemAfter)' 'if(Destination $systemAfter $flow system)'
Edit ' } catch {$result.first_failure=' @'
  if($result.native_touch -cne 'DESTINATION_CONFIRMED' -or $result.android_back -cne 'DESTINATION_CONFIRMED'){throw 'Back destination did not match'}
  if($flow -ceq 'review'){
   OpenScreen "$id-ime" $flow $w $h
   $result.ime=Check-ReviewIme $id $w $h $result.status_bar_bottom_px
  }
 } catch {$result.first_failure=
'@.TrimEnd()
Edit '  Case "ANDROID-P1-11-$($viewport.dp)" $viewport.w $viewport.h' @'
  Case "ANDROID-P1-03-$($viewport.dp)" register $viewport.w $viewport.h
  if($cases[-1].first_failure){throw 'Register case failed; no additional cases started'}
  Case "ANDROID-P1-11-$($viewport.dp)" review $viewport.w $viewport.h
  if($cases[-1].first_failure){throw 'Review case failed; no additional cases started'}
'@
Edit '$complete -ne 2' '$complete -ne 4'
Edit "scope='Evidence capture only; severity requires raw visual and native-insets review'" "scope='D122-VIS-001 native action retest; visual review and log scan separate'"
$helpers=@'
function Origin([xml]$tree,[string]$flow){
 if($flow -ceq 'register'){return @(Nodes $tree 'Tạo tài khoản' | Where-Object {$_.clickable -ceq 'false' -and $_.class -ceq 'android.view.View'}).Count -eq 1}
 return (HasReviewHeading $tree)
}
function Destination([xml]$tree,[string]$flow,[string]$action){
 if($flow -ceq 'review'){return (Expected $tree)}
 $target=if($action -ceq 'touch'){'QA_LOGIN_DESTINATION'}else{'QA_OPEN_REGISTER'}
 return (@(Nodes $tree $target).Count -eq 1 -and -not (Origin $tree $flow))
}
function Check-ReviewIme([string]$id,[int]$w,[int]$h,[int]$bar){
 for($i=0;$i -le 6;$i++){
  $seek=Capture "$id-ime-seek-$i"
  $fields=@($seek.SelectNodes('/hierarchy//node') | Where-Object {
   $_.package -ceq $pkg -and $_.class -ceq 'android.widget.EditText' -and $_.enabled -ceq 'true' -and $_.focusable -ceq 'true'
  })
  if($fields.Count -gt 1){throw 'Review text field is ambiguous'}
  if($fields.Count -eq 1){
   $b=@(Bounds $fields[0]);if($b[1] -ge $bar -and $b[3] -lt ($h-310) -and ($b[3]-$b[1]) -ge 144){break}
  }
  if($i -eq 6){throw 'Review text field not visible safely'}
  $null=A @('shell','input','touchscreen','swipe',"$([int]($w*0.85))","$([int]($h*0.66))","$([int]($w*0.85))","$([int]($h*0.42))",'440')
 }
 $field=Tap $fields[0]
 $disp='';$imeTop=0
 foreach($attempt in 1..8){
  $disp=A @('shell','dumpsys','window','displays')
  $imeTop=Get-ImeTop $disp $w $h
  if($imeTop -gt $bar){break}
  Start-Sleep -Milliseconds 250
 }
 Raw "$id-ime-displays.txt" $disp
 if($imeTop -le $bar -or $imeTop -ge $h){throw 'No actual Android IME inset'}
 $keyboard=Capture "$id-ime-open" -png
 $focused=@($keyboard.SelectNodes('/hierarchy//node')|Where-Object {
  $_.package -ceq $pkg -and $_.class -ceq 'android.widget.EditText' -and $_.focused -ceq 'true'
 })
 if($focused.Count -ne 1){throw 'Review input focus not observed while IME visible'}
 $fb=@(Bounds $focused[0]); $submit=@(Nodes $keyboard 'Gửi đánh giá')
 if($submit.Count -ne 1){throw 'Review submit not visible above IME'}
 $sb=@(Bounds $submit[0]);if($fb[1] -lt $bar -or $fb[1] -ge $imeTop -or $sb[1] -lt $bar -or $sb[3] -gt $imeTop){throw 'Review field or submit obstructed by IME'}
 $null=A @('shell','input','keyevent','KEYCODE_BACK')
 $closed=Capture "$id-ime-closed" -png
 $after=A @('shell','dumpsys','window','displays');Raw "$id-ime-closed-displays.txt" $after
 if((Get-ImeTop $after $w $h) -ne 0 -or @(Nodes $closed 'Gửi đánh giá').Count -ne 1){throw 'IME Back did not close keyboard and preserve the review form'}
 return @{status='PASS';touch=$field;ime_top_px=$imeTop;field_bounds=$fb;submit_bounds=$sb}
}
'@
Edit 'function Case([string]$id,[string]$flow,[int]$w,[int]$h)' ($helpers+"`n"+'function Case([string]$id,[string]$flow,[int]$w,[int]$h)')
$effective=[scriptblock]::Create($code)
if($Mode -ceq 'Fixture'){
 Write-Output 'Four recorded pre-fix hitboxes rejected, four safe synthetic controls accepted; assembled runner parses'
 if($Correction){
  $begin=$code.IndexOf('function Nodes(')
  $end=$code.IndexOf('function Bounds(',$begin)
  . ([scriptblock]::Create($code.Substring($begin,$end-$begin)+"`n"+$helpers))
  $pkg='com.pawmate.pawmate_mobile'
  [xml]$screen=[IO.File]::ReadAllText("$first/ANDROID-P1-03-360x800-before.xml")
  [xml]$launcher=[IO.File]::ReadAllText("$first/ANDROID-P1-03-360x800-launcher.xml")
  if(@(Nodes $screen 'Tạo tài khoản' | Where-Object {$_.clickable -ceq 'false'}).Count -ne 2 -or
     -not (Origin $screen register) -or (Origin $launcher register)){throw 'Real Register heading replay failed'}
  Write-Output 'Register heading replay: legacy rejects two non-clickable matches; revised oracle accepts heading and rejects launcher'
 }
 # The pinned lifecycle has its own candidate replay, pinned to the old APK.
 & $base -Mode Candidate
}else{& $effective -Mode Device}
