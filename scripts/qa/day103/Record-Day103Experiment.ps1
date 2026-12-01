param([Parameter(Mandatory)][ValidatePattern('^closure-[0-9-]+-r[34]$')][string]$RunId,[Parameter(Mandatory)][ValidatePattern('^[a-zA-Z0-9_-]+$')][string]$Case,[ValidateRange(10,180)][int]$Seconds=60)
$ErrorActionPreference='Stop'
$root=(Resolve-Path "$PSScriptRoot/../../..").Path
$run="$root/output-evidence/ui-v033-v034-runtime/day-103/android-emulator/$RunId"
if(Test-Path "$run/$Case"){throw 'Preserve recording'}
& node "$PSScriptRoot/record-grpc-screenshots.mjs" $run "$run/$Case" $Seconds
$invocationSucceeded=$LASTEXITCODE-eq 0
$resultPath="$run/$Case/result.json"
if(-not $invocationSucceeded-or -not(Test-Path $resultPath)){throw 'gRPC recording failed; inspect result.json'}
$result=Get-Content $resultPath -Raw|ConvertFrom-Json
if($result.exit_code-ne 0-or $result.status-ne 'DECODED_REVIEW_REQUIRED'){throw 'gRPC recording artifact failed validation'}
