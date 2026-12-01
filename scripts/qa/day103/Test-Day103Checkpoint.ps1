param([switch]$LegacyNoFreshness)
$ErrorActionPreference='Stop'
$source=Get-Content "$PSScriptRoot/Day103Checkpoint.ps1" -Raw
if($LegacyNoFreshness){
 $guard='if($at-le $AfterUptimeMs){throw ''CHECKPOINT_STALE''}'
 if(-not $source.Contains($guard)){throw 'Mutant no longer matches source'}
 $source=$source.Replace($guard,'# controlled stale-check mutant')
}
. ([scriptblock]::Create($source))
$sample=@'
<hierarchy run-id="run" case-id="case" capture-start-uptime-ms="101">
<node package="app.test" window-id="1" bounds="[0,0][390,844]">
<node package="app.test" window-id="1" class="android.widget.EditText" hint="Vĩ độ" text="" content-desc="" visible="true" enabled="true" clickable="true" accessibility-focused="true" bounds="[20,100][370,152]"/>
</node><windows><window id="1" active="true" layer="0" bounds="[0,0][390,844]"><node package="app.test"><node hint="Vĩ độ"/></node></window></windows></hierarchy>
'@
function Check([xml]$Tree){Get-Day103CheckpointTarget -Tree $Tree -RunId run -CaseId case -Package app.test -Label 'Vĩ độ' -Role android.widget.EditText -RequireFocus $true -RequireAction $true -AfterUptimeMs 100 -Width 390 -Height 844}
$target=Check ([xml]$sample)
if($target.center_x-ne 195-or $target.center_y-ne 126){throw 'Wrong coordinates'}
function Reject($Name,$Xml,$Reason){
 $failed=$false
 try{Check ([xml]$Xml)|Out-Null}catch{if($_.Exception.Message-notmatch $Reason){throw};$failed=$true}
 if(-not $failed){throw "MUTANT_SURVIVED $Name"}
 Write-Output "PASS $Name"
}
Reject stale ($sample.Replace('uptime-ms="101"','uptime-ms="100"')) CHECKPOINT_STALE
Reject identity ($sample.Replace('case-id="case"','case-id="other"')) CHECKPOINT_IDENTITY
Reject wrongModal ($sample.Replace('<node package="app.test" window-id="1" bounds','<node package="permission.controller" window-id="1" bounds')) WRONG_ACTIVE_PACKAGE
Reject missingLabel ($sample.Replace('hint="Vĩ độ"','hint=""')) TARGET_NOT_UNIQUE
Reject disabled ($sample.Replace('enabled="true"','enabled="false"')) TARGET_DISABLED
Reject inputFocusOnly ($sample.Replace('accessibility-focused="true"','focused="true"')) TARGET_NOT_ACCESSIBILITY_FOCUSED
Reject offscreen ($sample.Replace('[20,100][370,152]','[20,810][370,880]')) TARGET_OUTSIDE_VIEWPORT
Reject ime ($sample.Replace('</windows>','<window id="2" layer="1" type="2" bounds="[0,140][390,844]"/></windows>')) TARGET_OBSTRUCTED_BY_WINDOW
$x=[xml]$sample;$root=$x.SelectSingleNode('/hierarchy/node');$root.AppendChild($root.FirstChild.CloneNode($true))|Out-Null
Reject duplicate $x.OuterXml TARGET_NOT_UNIQUE
$x=[xml]$sample;$node=$x.SelectSingleNode('/hierarchy/node/node');$child=$x.CreateElement('node');$child.SetAttribute('class','android.widget.EditText');$child.SetAttribute('clickable','true');$node.AppendChild($child)|Out-Null
Reject unlabeledEditableChild $x.OuterXml TARGET_HAS_SEPARATE_ACTION_CHILD
Write-Output 'PASS hint-only + duplicate windows ignored; 10 rejection cases'
$imeTree=[xml]$sample
$w=$imeTree.CreateElement('window');$w.SetAttribute('id','2');$w.SetAttribute('layer','1');$w.SetAttribute('type','2');$w.SetAttribute('focused','true');$w.SetAttribute('bounds','[0,400][390,844]')
$n=$imeTree.CreateElement('node');foreach($pair in @{package='ime.test';'window-id'='2';text='1';visible='true';enabled='true';clickable='true';bounds='[20,420][70,480]'}.GetEnumerator()){$n.SetAttribute($pair.Key,$pair.Value)}
$w.AppendChild($n)|Out-Null;$imeTree.SelectSingleNode('/hierarchy/windows').AppendChild($w)|Out-Null
$key=Get-Day103CheckpointTarget -Tree $imeTree -RunId run -CaseId case -Package ime.test -Label '1' -RequireAction $true -AfterUptimeMs 100 -Width 390 -Height 844
if($key.center_y-ne 450){throw 'IME key target mismatch'}
Write-Output 'PASS focused native IME window target'
$w.SetAttribute('focused','false')
$key=Get-Day103CheckpointTarget -Tree $imeTree -RunId run -CaseId case -Package ime.test -Label '1' -RequireAction $true -AfterUptimeMs 100 -Width 390 -Height 844
if($key.center_y-ne 450){throw 'Current unfocused Android 15 IME target mismatch'}
Write-Output 'PASS unique current Android 15 IME target'

# When the IME owns getRootInActiveWindow, the exposed application field is
# still a valid value oracle if exactly one active app window owns it and the
# keyboard does not overlap its bounds.
$underIme=[xml]$sample
$appRoot=$underIme.SelectSingleNode('/hierarchy/node').CloneNode($true)
$appWindow=$underIme.SelectSingleNode('/hierarchy/windows/window[@id="1"]')
$appWindow.SetAttribute('active','true');$appWindow.RemoveAll()
$appWindow.SetAttribute('id','1');$appWindow.SetAttribute('active','true');$appWindow.SetAttribute('focused','false');$appWindow.SetAttribute('type','1');$appWindow.SetAttribute('layer','0');$appWindow.SetAttribute('bounds','[0,0][390,844]')
$appWindow.AppendChild($appRoot)|Out-Null
$imeRoot=$underIme.SelectSingleNode('/hierarchy/node')
$imeRoot.SetAttribute('package','ime.test');$imeRoot.SetAttribute('window-id','2')
$imeWindow=$underIme.CreateElement('window');foreach($pair in @{id='2';layer='1';type='2';active='false';focused='true';bounds='[0,500][390,844]'}.GetEnumerator()){$imeWindow.SetAttribute($pair.Key,$pair.Value)}
$imeNode=$underIme.CreateElement('node');$imeNode.SetAttribute('package','ime.test');$imeNode.SetAttribute('window-id','2');$imeNode.SetAttribute('bounds','[0,500][390,844]');$imeWindow.AppendChild($imeNode)|Out-Null
$underIme.SelectSingleNode('/hierarchy/windows').AppendChild($imeWindow)|Out-Null
$field=Get-Day103CheckpointTarget -Tree $underIme -RunId run -CaseId case -Package app.test -Label 'Vĩ độ' -Role android.widget.EditText -RequireFocus $true -RequireAction $false -AfterUptimeMs 100 -Width 390 -Height 844
if($field.center_y-ne 126){throw 'Underlying app value oracle mismatch'}
Write-Output 'PASS exposed active app value oracle under IME'

# A focused EditText value can be observed while the IME overlaps its lower
# pixels. Without the explicit observation contract the same tree must fail.
$overlap=[xml]$underIme.OuterXml
$edit=$overlap.SelectSingleNode('/hierarchy/windows/window[@id="1"]//node[@hint="Vĩ độ"]')
$edit.SetAttribute('focused','true');$edit.SetAttribute('accessibility-focused','false');$edit.SetAttribute('bounds','[20,480][370,540]')
$rejected=$false
try{Get-Day103CheckpointTarget -Tree $overlap -RunId run -CaseId case -Package app.test -Label 'Vĩ độ' -Role android.widget.EditText -AfterUptimeMs 100 -Width 390 -Height 844|Out-Null}catch{if($_.Exception.Message-ne 'TARGET_OBSTRUCTED_BY_WINDOW'){throw};$rejected=$true}
if(-not $rejected){throw 'Overlapped value was accepted without observation contract'}
$field=Get-Day103CheckpointTarget -Tree $overlap -RunId run -CaseId case -Package app.test -Label 'Vĩ độ' -Role android.widget.EditText -AllowFocusedEditValueObservation $true -AfterUptimeMs 100 -Width 390 -Height 844
if($field.center_y-ne 510){throw 'Focused overlapped value oracle mismatch'}
$edit.SetAttribute('focused','false')
$rejected=$false
try{Get-Day103CheckpointTarget -Tree $overlap -RunId run -CaseId case -Package app.test -Label 'Vĩ độ' -Role android.widget.EditText -AllowFocusedEditValueObservation $true -AfterUptimeMs 100 -Width 390 -Height 844|Out-Null}catch{if($_.Exception.Message-ne 'VALUE_OBSERVATION_REQUIRES_FOCUSED_EDIT'){throw};$rejected=$true}
if(-not $rejected){throw 'Unfocused overlapped value was accepted'}
Write-Output 'PASS focused EditText value-only observation under overlapping IME'
