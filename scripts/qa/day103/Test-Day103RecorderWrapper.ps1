param([switch]$Counterfactual)
$ErrorActionPreference='Stop'
$source=if($Counterfactual){'if($LASTEXITCODE-ne 0){throw}' }else{Get-Content "$PSScriptRoot/Record-Day103Experiment.ps1" -Raw}
if($source-match 'if\s*\(\$LASTEXITCODE'){Write-Error 'RECORDER_WRAPPER_RED stale_native_exit_code';exit 1}
foreach($required in @('record-grpc-screenshots.mjs','result.json','DECODED_REVIEW_REQUIRED','exit_code')){
 if($source-notmatch [regex]::Escape($required)){Write-Error "RECORDER_WRAPPER_RED missing_$required";exit 1}
}
Write-Output 'RECORDER_WRAPPER_GREEN artifact_contract'
