function R66FullPanel($area,$b){
 # 390dp max minus 20dp vertical padding and the 2dp border = 1104px
 # at the pinned density. Do not confuse bottom list padding with panel
 # completeness: the native scroll view spans its full own viewport.
 return (InsideStress $b $area 0) -and ($b[3]-$b[1] -eq 1104)
}
function R66Form($view){
 $scroll=R65Scrolls $view
 $parents=@($scroll.outer.SelectNodes(".//node[@package='$pkg' and node[@class='android.widget.EditText']]"))
 if($parents.Count -ne 1){return}
 $parent=$parents[0]
 $edits=@($parent.SelectNodes("./node[@package='$pkg' and @class='android.widget.EditText' and @enabled='true' and @focusable='true']"))
 if($edits.Count -ne 3){return}
 $buttons=@($parent.SelectNodes("./node[@package='$pkg' and @class='android.widget.Button']"))
 if($buttons.Count -ne 2 -or (LabelOf $buttons[0]) -cne 'Tiếp tục' -or
   (LabelOf $buttons[1]) -cne 'Bỏ qua và đăng nhập'){return}
 $y=-1
 foreach($e in $edits){
  $b=@(Bounds $e)
  if($b[1] -lt $y -or $b[2]-$b[0] -lt 420){return}
  $y=$b[3]
 }
 if((Bounds $buttons[0])[1] -lt $y){return}
 return @{view=$view;node=$edits[0];edits=$edits}
}
function R66SeekName($view,[scriptblock]$sample,[string]$label,[string]$prefix,[string]$class){
 if($label -cne 'TÊN THÚ CƯNG, bắt buộc' -or $class -cne 'android.widget.EditText'){throw 'Distinct onboarding field scope required'}
 for($i=0;$i -le 4;$i++){
  $form=R66Form $view
  if($form -and (InsideStress @(Bounds $form.node) @(R63Body $view) 0) -and
     (Bounds $form.node)[3]-(Bounds $form.node)[1] -ge 228){return $form}
  if($i -lt 4){SwipeR63 @(R63Body $view);$view=&$sample "$prefix-$($i+1)"}
 }
 throw 'Native form ordinal not safely observed against the content anchors'
}
function R66FocusedEdit($view){
 $edits=@($view.tree.SelectNodes("/hierarchy//node[@package='$pkg' and @class='android.widget.EditText' and @focused='true']"))
 if($edits.Count -eq 1 -and (InsideStress @(Bounds $edits[0]) $view.viewport 0)){return $edits[0]}
}
function R66RemainingForm($view,[scriptblock]$sample){
 for($i=0;$i -le 4;$i++){
  $form=R66Form $view
  if($form -and $form.node.GetAttribute('text') -ceq 'QA_Mochi'){
   $safe=@(R63Body $view)
   $all=$true
   foreach($e in $form.edits[1..2]){
    if(-not (InsideStress @(Bounds $e) $safe 0) -or (Bounds $e)[3]-(Bounds $e)[1] -lt 228){$all=$false}
   }
   if($all){return $form}
  }
  if($i -lt 4){SwipeR63 @(R63Body $view);$view=&$sample "remaining-$($i+1)"}
 }
 throw 'Native breed/age/typed name not safely observed after dismissing IME'
}
function TestR63 {
 $r="$r65Root/output-evidence/ui-v033-v034-runtime/day-122/closure-20261118-r65"
 function Replay([string]$name){
  $p="$r/ANDROID-STRESS-$name"
  return @{tree=[xml](Get-Content -Raw -Encoding UTF8 "$p.xml");viewport=(Get-Content -Raw -Encoding UTF8 "$p-metrics.json"|ConvertFrom-Json).viewport}
 }
 $ob=Replay 'Onboarding-name-1';$vet=Replay 'VetMap-denied-outer-1';$c=R65Scrolls $vet
 $b=@(Bounds $c.inner)
 $oldName=FindR63 $ob.tree 'TÊN THÚ CƯNG, bắt buộc' 'android.widget.EditText'
 if($oldName -or $c.area[3]-$b[3] -ge 44){throw 'R65 baseline counterfactual no longer reproduces'}
 if($r66Legacy){Write-Output 'RED: named edit absent; legacy rejects fully exposed panel';exit 1}
 $form=R66SeekName $ob {throw 'Unnecessary replay gesture'} 'TÊN THÚ CƯNG, bắt buộc' 'name' 'android.widget.EditText'
 if((Bounds $form.node) -join ',' -cne '60,114,900,348' -or (Bounds $form.edits[2]) -join ',' -cne '60,918,900,1152'){throw 'Native ordinal regression'}
 if(-not (R66FullPanel $c.area $b) -or (R66FullPanel $c.area @($b[0],$b[1],$b[2],($b[3]-1)))){throw 'Visible panel negative or positive fixture failed'}
 Write-Output 'GREEN: scoped form + ordinal with button anchors and 1104px panel bounds; clipped panel rejected'
}
