$ErrorActionPreference='Stop'
$out='D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-121/closure-20261020-r2'
$target=Join-Path $out 'cleanup-observation.json'
if(Test-Path -LiteralPath $target){throw 'Immutable observation exists'}
$names=@('focused-clean','regression-clean','analyze-clean','build-clean','harness-final','harness-runtime')
$receipts=@($names|ForEach-Object {
 $r=Get-Content -LiteralPath (Join-Path $out "$_.result.json") -Raw -Encoding UTF8|ConvertFrom-Json
 if($r.exit_code -ne 0){throw "Required command failed: $_"}
 [ordered]@{name=$_;exit_code=$r.exit_code;finished_at=$r.finished_at}
})
$processes=@(Get-CimInstance Win32_Process)
$ancestors=[Collections.Generic.HashSet[int]]::new()
$next=[int]$PID
while($next -gt 0 -and $ancestors.Add($next)) {
 $p=$processes|Where-Object ProcessId -eq $next|Select-Object -First 1
 if($null -eq $p){break};$next=[int]$p.ParentProcessId
}
$writers=@($processes|Where-Object {
 !$ancestors.Contains([int]$_.ProcessId) -and $_.Name -match '^(dart|dartvm|dartaotruntime|flutter_tester|powershell|pwsh|node|python)\.exe$' -and
 $_.CommandLine -match 'closure-20261020-r2|day121[/\\]continuation-20261020'
}|Select-Object ProcessId,ParentProcessId,Name,CreationDate,CommandLine)
$data=[ordered]@{at=(Get-Date).ToString('o');decision=if($writers.Count -eq 0){'PASS'}else{'REVIEW_REQUIRED'};receipts=$receipts;owned_active_writers=$writers;excluded_current_call_ancestors=@($ancestors);method='Successful closed child-command receipts plus scoped process observation, not a claim about unrelated daemons';native_devices_touched=$false;settings_changed=0;cloud_writes=0;aliases_created=0;preserved_existing_junction='D:/mp/PawMate';limit='No native/IME hardware/settings or cloud state was mutated in Day121'}
[IO.File]::WriteAllText($target,($data|ConvertTo-Json -Depth 9),[Text.UTF8Encoding]::new($false))
$data|ConvertTo-Json -Depth 9
if($writers.Count -gt 0){throw 'Potential scoped writer remains'}
