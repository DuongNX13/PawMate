param(
 [Parameter(Mandatory)][ValidatePattern('^closure-[0-9-]+-r4$')][string]$RunId,
 [Parameter(Mandatory)][string]$SourceCheckpoint,
 [int]$X=138
)
$ErrorActionPreference='Stop'
$root=(Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path
$run=Join-Path $root "output-evidence/ui-v033-v034-runtime/day-103/android-emulator/$RunId"
$out=Join-Path $run 'gboard-touch-calibration'
if(Test-Path $out){throw 'Preserve calibration evidence'}
if(-not(Test-Path (Join-Path $run $SourceCheckpoint))){throw 'Source checkpoint missing'}
New-Item -ItemType Directory $out|Out-Null
$rows=@()
foreach($y in @(1580,1610,1640,1670,1700,1730,1760,1790,1820)){
 $id="gboard-cal-y$y"
 $recipePath=Join-Path $out "$id.recipe.json"
 [ordered]@{id=$id;kind='tap';x=$X;y=$y;source_checkpoint=$SourceCheckpoint}|ConvertTo-Json|Set-Content $recipePath -Encoding utf8
 & node (Join-Path $PSScriptRoot 'grpc-touch.mjs') $run $recipePath 1> (Join-Path $out "$id.stdout.log") 2> (Join-Path $out "$id.stderr.log")
 if($LASTEXITCODE-ne 0){throw "Calibration driver failed at y=$y"}
 Start-Sleep -Milliseconds 650
 $case="$id-snapshot"
 & (Join-Path $PSScriptRoot 'Invoke-Day103Collector.ps1') -RunId $RunId -Case $case -ExpectedPackage 'com.pawmate.pawmate_mobile'|Out-Null
 [xml]$tree=Get-Content (Join-Path $run "$case/device/screen.xml") -Raw
 $fields=@($tree.SelectNodes('/hierarchy/windows/window/node/descendant-or-self::node')|Where-Object {$_.GetAttribute('package')-eq 'com.pawmate.pawmate_mobile'-and $_.GetAttribute('class')-eq 'android.widget.EditText'-and $_.GetAttribute('hint')-eq 'Vĩ độ'})
 if($fields.Count-ne 1){throw 'Latitude field not unique during calibration'}
 $value=$fields[0].GetAttribute('text')
 $rows += [ordered]@{y=$y;value=$value;snapshot_case=$case;driver_evidence="grpc-gesture-$id.json"}
 if($value){break}
}
$result=[ordered]@{run_id=$RunId;source_checkpoint=$SourceCheckpoint;attempts=$rows;status=if($rows[-1].value-eq '1'){'PASS'}else{'BLOCKED'};finished_at=(Get-Date).ToString('o')}
$result|ConvertTo-Json -Depth 6|Set-Content (Join-Path $out 'result.json') -Encoding utf8
if($result.status-ne 'PASS'){throw "No calibrated point produced 1; first nonempty=$($rows[-1].value)"}
Write-Output "GBOARD_CALIBRATION_PASS y=$($rows[-1].y)"
