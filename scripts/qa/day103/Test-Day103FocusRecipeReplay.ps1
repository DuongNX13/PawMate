param([switch]$LegacyOmitCounter)
$ErrorActionPreference='Stop'
$root=(Resolve-Path "$PSScriptRoot/../../..").Path
$run="$root/output-evidence/ui-v033-v034-runtime/day-103/android-emulator/closure-20260910-0942-r3"
$case='TB-focus-order-preflight'
$recipe=@(Get-Content "$PSScriptRoot/recipes/picker-focus-order.json" -Raw|ConvertFrom-Json)
if($LegacyOmitCounter){
 $recipe=@($recipe|Where-Object {$_.expected_label.Normalize()-ne 'Còn lại 500 ký tự'})
}
$events=@(Get-Content "$run/$case-observer/device/screen.xml.events.jsonl"|ForEach-Object {$_|ConvertFrom-Json}|Where-Object type -eq TYPE_VIEW_ACCESSIBILITY_FOCUSED)
if($events.Count-ne 10){throw 'Unexpected historical capture; do not silently change replay scope'}
$checkpoints=@(Get-Content "$run/$case/action-checkpoints.jsonl"|ForEach-Object {$_|ConvertFrom-Json})
for($i=0;$i-lt $events.Count;$i++){
 $event=$events[$i];$expected=$recipe[$i].expected_label
 if($event.package-ne 'com.pawmate.pawmate_mobile'-or -not $event.source.accessibility_focus){throw 'Invalid focus event'}
 # Hint labels are in XML, not this collector version's event payload.
 $xmlPath=if($i-lt $checkpoints.Count){"$run/$($checkpoints[$i].after)"}else{"$run/$case-observer/device/screen.xml"}
 [xml]$tree=Get-Content $xmlPath -Raw
 $nodes=@($tree.SelectNodes('/hierarchy/node/descendant-or-self::node')|Where-Object {$_.GetAttribute('accessibility-focused')-eq 'true'})
 if($nodes.Count-ne 1){throw "Replay[$i] must have one actual accessibility focus"}
 $node=$nodes[0]
 $names=@('text','content-desc','hint'|ForEach-Object {$node.GetAttribute($_).Normalize()})
 if($expected.Normalize()-notin $names){throw "RECIPE_MISMATCH step=$($i+1) expected=$expected actual=$($names -join '|')"}
 if($event.source.bounds-ne $node.GetAttribute('bounds')-or [string]$event.window-ne $node.GetAttribute('window-id')){throw 'Event/tree identity mismatch'}
 if($i-gt 0-and $event.device_uptime_ms-le $events[$i-1].device_uptime_ms){throw 'Focus event clock not ordered'}
 Write-Output "PASS recorded focus step $($i+1): $expected"
}
Write-Output 'RECORDED_PREFIX_10_MATCHES_ONLY; remaining 4 steps NOT_RUN; not a device rerun or acceptance PASS'
