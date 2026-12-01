function Get-Day103CheckpointTarget {
 param(
  [Parameter(Mandatory)][xml]$Tree,
  [Parameter(Mandatory)][string]$RunId,
  [Parameter(Mandatory)][string]$CaseId,
  [Parameter(Mandatory)][string]$Package,
  [Parameter(Mandatory)][string]$Label,
  [string]$Role='', [bool]$RequireFocus=$false,
  [bool]$RequireAction=$false,
  [bool]$AllowFocusedEditValueObservation=$false,
  [Parameter(Mandatory)][long]$AfterUptimeMs,
  [Parameter(Mandatory)][int]$Width,
  [Parameter(Mandatory)][int]$Height
 )
 $h=$Tree.DocumentElement
 if($h.Name-ne 'hierarchy'-or $h.GetAttribute('run-id')-ne $RunId-or $h.GetAttribute('case-id')-ne $CaseId){throw 'CHECKPOINT_IDENTITY'}
 $at=0L
 if(-not [long]::TryParse($h.GetAttribute('capture-start-uptime-ms'),[ref]$at)){throw 'CHECKPOINT_NO_CLOCK'}
 if($at-le $AfterUptimeMs){throw 'CHECKPOINT_STALE'}
$root=$Tree.SelectSingleNode('/hierarchy/node')
if($null-eq $root){throw 'WRONG_ACTIVE_PACKAGE'}
if($root.GetAttribute('package')-ne $Package){
  # With the IME open, getRootInActiveWindow can return the keyboard while the
  # application remains the single active TYPE_APPLICATION window above it.
  # Select only one active/focused window for the requested package. Bounds and
  # higher-layer obstruction are still enforced below, so this is observation
  # of an exposed field, never interaction through a modal/keyboard.
  $matching=@($Tree.SelectNodes('/hierarchy/windows/window')|Where-Object {
    $candidate=$_.SelectSingleNode('node')
    $candidate-and $candidate.GetAttribute('package')-eq $Package-and
    $candidate.GetAttribute('window-id')-eq $_.GetAttribute('id')-and
    ($_.GetAttribute('active')-eq 'true'-or $_.GetAttribute('focused')-eq 'true'-or $_.GetAttribute('type')-eq '2')
  })
  if($matching.Count-ne 1){throw 'WRONG_ACTIVE_PACKAGE'}
  $root=$matching[0].SelectSingleNode('node')
}
 $window=$root.GetAttribute('window-id')
 if($window-notmatch '^\d+$'){throw 'INVALID_WINDOW_ID'}
 $nodes=@($root.SelectNodes('descendant-or-self::node')|Where-Object {
  $_.GetAttribute('package')-eq $Package-and $_.GetAttribute('window-id')-eq $window-and
  ($_.GetAttribute('text')-eq $Label-or $_.GetAttribute('content-desc')-eq $Label-or $_.GetAttribute('hint')-eq $Label)-and
  (-not $Role-or $_.GetAttribute('class')-eq $Role)
 })
 if($nodes.Count-ne 1){throw 'TARGET_NOT_UNIQUE'}
 $node=$nodes[0]
 if($node.GetAttribute('visible')-ne 'true'){
  # With a numeric IME open, Flutter may report the active EditText as
  # off-viewport after resize while it remains the focused value owner. This
  # exception is observation-only and never permits an action or focus target
  # through an obscuring window.
  if(-not $AllowFocusedEditValueObservation-or $RequireAction-or $RequireFocus-or
     $node.GetAttribute('class')-ne 'android.widget.EditText'-or $node.GetAttribute('focused')-ne 'true'){
   throw 'TARGET_NOT_VISIBLE'
  }
 }
 if($RequireFocus-and $node.GetAttribute('accessibility-focused')-ne 'true'){throw 'TARGET_NOT_ACCESSIBILITY_FOCUSED'}
 if($RequireAction){
  if($node.GetAttribute('enabled')-ne 'true'){throw 'TARGET_DISABLED'}
  if($node.GetAttribute('clickable')-ne 'true'-and $node.GetAttribute('actions')-notmatch 'ACTION_(CLICK|FOCUS)'){throw 'TARGET_NOT_ACTIONABLE'}
  # Never borrow a parent's label for an unnamed editable/action child.
  if(@($node.SelectNodes('descendant::node')|Where-Object {$_.GetAttribute('clickable')-eq 'true'-or $_.GetAttribute('class')-eq 'android.widget.EditText'}).Count){throw 'TARGET_HAS_SEPARATE_ACTION_CHILD'}
 }
 function Bounds($n){
  $v=$n.GetAttribute('bounds')
  if($v-notmatch '^\[(-?\d+),(-?\d+)\]\[(-?\d+),(-?\d+)\]$'){throw 'INVALID_BOUNDS'}
  return @([int]$Matches[1],[int]$Matches[2],[int]$Matches[3],[int]$Matches[4])
 }
 $b=Bounds $node
 if($Width-le 0-or $Height-le 0-or $b[0]-lt 0-or $b[1]-lt 0-or $b[2]-gt $Width-or $b[3]-gt $Height-or $b[2]-le $b[0]-or $b[3]-le $b[1]){throw 'TARGET_OUTSIDE_VIEWPORT'}
 $own=$Tree.SelectSingleNode("/hierarchy/windows/window[@id='$window']")
 if($null-eq $own){throw 'MISSING_WINDOW_METADATA'}
 if($own.GetAttribute('layer')-notmatch '^-?\d+$'){throw 'INVALID_WINDOW_LAYER'}
 foreach($w in $Tree.SelectNodes('/hierarchy/windows/window')){
  if($w.GetAttribute('layer')-notmatch '^-?\d+$'){throw 'INVALID_WINDOW_LAYER'}
  if($w.GetAttribute('id')-eq $window){continue}
  # Higher windows, including IME and permission dialogs, own their pixels.
  if([int]$w.GetAttribute('layer')-ge [int]$own.GetAttribute('layer')){
   $o=Bounds $w
   if($b[0]-lt $o[2]-and $b[2]-gt $o[0]-and $b[1]-lt $o[3]-and $b[3]-gt $o[1]){
    # The IME may overlap the lower pixels of the focused field while its
    # value remains the authoritative post-keyboard outcome. This exception
    # is observation-only: actionable/focus targets still fail closed.
    if(-not $AllowFocusedEditValueObservation){throw 'TARGET_OBSTRUCTED_BY_WINDOW'}
    if($node.GetAttribute('class')-ne 'android.widget.EditText'-or $node.GetAttribute('focused')-ne 'true'){
     throw 'VALUE_OBSERVATION_REQUIRES_FOCUSED_EDIT'
    }
   }
  }
 }
 [pscustomobject]@{node=$node;bounds=$b;window_id=$window;capture_uptime_ms=$at;center_x=[int](($b[0]+$b[2])/2);center_y=[int](($b[1]+$b[3])/2)}
}
