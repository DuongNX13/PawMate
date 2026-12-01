# Loaded after the immutable R63 scenario; all contact coordinates come from
# Native UI hierarchy and real system insets, not from the Flutter test surface.
function R65DumpAck([string]$stdout,[string]$remote){
 return $stdout -ceq "UI hierchary dumped to: $remote"
}
function Capture([string]$name,[switch]$png){
 TimeLeft
 $remote="/data/local/tmp/d122-r65-$name.xml"
 try{
  for($i=0;$i -le 1;$i++){
   $dump=A @('shell','uiautomator','dump',$remote) 9000
   $command=$journal[$journal.Count-1]
   if(R65DumpAck $dump $remote){break}
   Raw "$name-root-not-ready-$i.txt" "$dump`n$($command.stderr)"
   if($i -eq 1 -or $command.stderr -cnotmatch 'null root node returned by UiTestAutomationBridge'){throw 'Native root not ready or dump not acknowledged'}
   # Re-observe the same window; never resubmit the screen action.
   $display=A @('shell','dumpsys','window','displays')
   if($display -cnotmatch "mCurrentFocus=[^\r\n]*$([regex]::Escape($pkg))/[^\r\n]*MainActivity"){throw 'Root readiness: expected window no longer focused'}
  }
  Raw "$name.uiautomator.txt" $dump
  $raw=A @('shell','cat',$remote)
  Raw "$name.xml" $raw
  $tree=ParseNativeHierarchy $raw $name
  if($png){WriteRescueFrame $name}
  return $tree
 } finally {
  $null=A @('shell','rm','-f',$remote)
 }
}
function R65Scrolls($view){
 $v=$view.viewport
 $nodes=@($view.tree.SelectNodes("/hierarchy//node[@package='$pkg' and @class='android.widget.ScrollView' and @scrollable='true']"))
 $wide=@($nodes|Where-Object {(Bounds $_)[2]-(Bounds $_)[0] -ge ($v[2]-$v[0])*0.9})
 if($wide.Count -ne 1){throw 'Unique native outer scroll missing'}
 $b=@(Bounds $wide[0])
 $area=@([Math]::Max($b[0],$v[0]),[Math]::Max($b[1],$v[1]),[Math]::Min($b[2],$v[2]),[Math]::Min($b[3],$v[3]))
 if($area[2]-$area[0] -lt 420 -or $area[3]-$area[1] -lt 144){throw 'Outer scroll viewport invalid'}
 $children=@($wide[0].SelectNodes(".//node[@package='$pkg' and @class='android.widget.ScrollView' and @scrollable='true']"))
 if($children.Count -gt 1){throw 'Ambiguous native nested scroll'}
 return @{outer=$wide[0];area=$area;inner=if($children.Count){$children[0]}else{$null}}
}
function R63Body($capture){(R65Scrolls $capture).area}
function R65OuterGesture($view){
 $scroll=R65Scrolls $view;$area=$scroll.area
 # Start in the center above the panel: outside nested and away from both
 # Back gesture edges. Crossing the panel boundary later is immaterial.
 $roof=if($scroll.inner){(Bounds $scroll.inner)[1]}else{$area[3]}
 $from=[Math]::Min($area[3]-36,$roof-36)
 $to=$area[1]+48
 if($from-$to -lt 144){throw 'No safe outer-only starting region'}
 return @([int](($area[0]+$area[2])/2),$from,$to)
}
function R65Seek($view,[scriptblock]$sample,[string]$label,[string]$prefix,[string]$class='',[int]$minimum=144){
 for($i=0;$i -le 10;$i++){
  $n=FindR63 $view.tree $label $class
  $b=if($n){@(Bounds $n)}else{@()}
  if($b.Count -eq 4 -and (InsideStress $b @(R63Body $view) 0) -and $b[3]-$b[1] -ge $minimum){return @{view=$view;node=$n}}
  if($i -lt 10){
   $point=@(R65OuterGesture $view)
   $null=A @('shell','input','touchscreen','swipe',"$($point[0])","$($point[1])","$($point[0])","$($point[2])",'700')
   $view=&$sample "$prefix-$($i+1)"
  }
 }
 throw "Real native control not found in viewport: $label"
}
function R65ExposePanel($view,[scriptblock]$sample,[string]$prefix){
 for($i=0;$i -le 6;$i++){
  $s=R65Scrolls $view
  if($s.inner){
   $b=@(Bounds $s.inner)
   if((InsideStress $b $s.area 0) -and $s.area[3]-$b[3] -ge 44 -and $b[3]-$b[1] -ge 300){return $view}
  }
  if($i -lt 6){
   $point=@(R65OuterGesture $view)
   $null=A @('shell','input','touchscreen','swipe',"$($point[0])","$($point[1])","$($point[0])","$($point[2])",'700')
   $view=&$sample "$prefix-$($i+1)"
  }
 }
 throw "Nested Vet panel remained clipped at $prefix"
}
function R65PanelAction($view,[scriptblock]$sample,[string]$label,[string]$prefix,[bool]$reverse=$false){
 for($i=0;$i -le 7;$i++){
  $s=R65Scrolls $view
  if(-not $s.inner){throw 'Expected nested panel was lost'}
  $b=@(Bounds $s.inner)
  if($s.area[3]-$b[3] -lt 44 -or -not (InsideStress $b $s.area 0)){throw 'Panel not fully exposed before inner swipe'}
  $n=@($s.inner.SelectNodes(".//node[@package='$pkg' and @class='android.widget.Button' and @enabled='true']")|Where-Object {(LabelOf $_) -ceq $label})
  if($n.Count -gt 1){throw "Duplicate nested action: $label"}
  if($n.Count -eq 1 -and (InsideStress @(Bounds $n[0]) $b 0) -and (Bounds $n[0])[3]-(Bounds $n[0])[1] -ge 144){return @{view=$view;node=$n[0];panel=$b}}
  if($i -lt 7){SwipeR63 $b $reverse;$view=&$sample "$prefix-$($i+1)"}
 }
 throw "Nested action remains unavailable: $label"
}
function RunR63Vet($initial,[scriptblock]$sample,$actions){
 $nav=R63Nav $initial Vet
 $denied=R65ExposePanel $initial $sample 'denied-outer'
 if(-not (FindR63 $denied.tree 'Chưa có quyền vị trí')){throw 'Denied heading unavailable'}
 $enable=R65PanelAction $denied $sample 'Bật ngay' 'denied-enable'
 $fallback=R65PanelAction $enable.view $sample 'Xem dạng danh sách' 'denied-list'
 $enableNow=R65PanelAction $fallback.view $sample 'Bật ngay' 'denied-reenable' $true
 $tap=TapR63 $enableNow.node $enableNow.panel;$tap.stage=$enableNow.view.step;$actions.Add($tap)
 $transition=&$sample 'unavailable-transition'
 # At this point the inner scroll may inherit its offset. Rewind it locally
 # before capturing the new heading and following the action trail.
 $unavailable=R65ExposePanel $transition $sample 'unavailable-outer'
 for($i=0;$i -le 5;$i++){
  if(FindR63 $unavailable.tree 'Không hiển thị được bản đồ'){break}
  if($i -eq 5){throw 'Map-unavailable heading missing'}
  $panel=(R65Scrolls $unavailable).inner
  if(-not $panel){throw 'Map-unavailable panel missing'}
  SwipeR63 @(Bounds $panel) $true
  $unavailable=&$sample "unavailable-heading-$($i+1)"
 }
 $retry=R65PanelAction $unavailable $sample 'Tải lại bản đồ' 'map-retry'
 $list=R65PanelAction $retry.view $sample 'Xem dạng danh sách' 'map-list'
 foreach($step in @($denied,$enable.view,$fallback.view,$unavailable,$retry.view,$list.view)){
  $n=R63Nav $step Vet
  foreach($tab in $StressTabs){if(($n[$tab] -join ',') -cne ($nav[$tab] -join ',')){throw "Fixed Vet navigation moved: $tab"}}
 }
 $tap=TapR63 $list.node $list.panel;$tap.stage=$list.view.step;$actions.Add($tap)
 $dest=&$sample 'list-destination'
 if(-not (FindR63 $dest.tree 'QA: /vets/list')){throw 'List fallback did not navigate to the QA route marker'}
 return @{denied=$denied.step;enable=$enable.view.step;fallback=$fallback.view.step;unavailable=$unavailable.step;retry=$retry.view.step;list=$list.view.step;destination=$dest.step;nav=$nav}
}
function RunR63Onboarding($initial,[scriptblock]$sample,$actions){
 $name=R65Seek $initial $sample 'TÊN THÚ CƯNG, bắt buộc' 'name' 'android.widget.EditText'
 $tap=TapR63 $name.node @(R63Body $name.view);$tap.stage=$name.view.step;$actions.Add($tap)
 $inputView=&$sample 'name-ime'
 $edit=FindR63 $inputView.tree 'TÊN THÚ CƯNG, bắt buộc' 'android.widget.EditText'
 if(-not $inputView.ime.visible -or -not $edit -or $edit.GetAttribute('focused') -cne 'true'){throw 'Focused edit did not expose the native IME'}
 $null=A @('shell','input','text','QA_Mochi')
 $typed=&$sample 'name-typed'
 $edit=FindR63 $typed.tree 'TÊN THÚ CƯNG, bắt buộc' 'android.widget.EditText'
 if(-not $typed.ime.visible -or -not $edit -or $edit.GetAttribute('text') -cne 'QA_Mochi'){throw 'Native fixture not observed in the focused edit'}
 $null=A @('shell','input','keyevent','KEYCODE_BACK')
 $closed=&$sample 'name-ime-back'
 if($closed.ime.visible){throw 'Android Back did not dismiss the IME'}
 $breed=R65Seek $closed $sample 'GIỐNG' 'breed' 'android.widget.EditText'
 $age=R65Seek $breed.view $sample 'TUỔI (NĂM)' 'age' 'android.widget.EditText'
 $end=R65Seek $age.view $sample 'Tiếp tục' 'continue' 'android.widget.Button'
 return @{name=$name.view.step;ime=$typed.step;closed=$closed.step;breed=$breed.view.step;age=$age.view.step;continue=$end.view.step}
}
function TestR63 {
 $r="$r65Root/output-evidence/ui-v033-v034-runtime/day-122/closure-20261118-r63-c1"
 $journalOld=Get-Content -Raw -Encoding UTF8 "$r/commands.json"|ConvertFrom-Json
 $oldDump=@($journalOld|Where-Object {$_.argv -contains '/data/local/tmp/d122-r63-c1-ANDROID-STRESS-Onboarding-initial.xml' -and $_.argv -contains 'uiautomator'})
 if($oldDump.Count -ne 1 -or $oldDump[0].exit_code -ne 0 -or $oldDump[0].stderr -cnotmatch 'null root node'){throw 'Missing historical exit-0/null-root regression'}
 if($r65Legacy){Write-Output 'RED: historical collector accepts exit 0 despite null root and dispatches cat';exit 1}
 $remote='/data/local/tmp/d122-r65-fixture.xml'
 if((R65DumpAck '' $remote) -or (R65DumpAck 'UI hierchary dumped to: /wrong.xml' $remote) -or
   -not (R65DumpAck "UI hierchary dumped to: $remote" $remote)){throw 'Root ACK regression fixture failed'}
 $stem="$r/ANDROID-STRESS-VetMap-denied-find-1"
 $view=@{tree=[xml](Get-Content -Raw -Encoding UTF8 "$stem.xml");viewport=(Get-Content -Raw -Encoding UTF8 "$stem-metrics.json"|ConvertFrom-Json).viewport}
 $gesture=@(R65OuterGesture $view)
 $scroll=R65Scrolls $view;$b=@(Bounds $scroll.inner)
 if($gesture[0] -ne 480 -or $gesture[1] -ge $b[1] -or $gesture[2] -le $scroll.area[1] -or
    $b[3] -ne $scroll.area[3]){throw 'Native clipped-panel replay failed'}
 Write-Output 'GREEN: null/foreign ACK rejected, correct ACK accepted; R63 clipped-panel fixture yields safe outer-only gesture'
}
