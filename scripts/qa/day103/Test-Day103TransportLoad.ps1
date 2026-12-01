param([switch]$Counterfactual)
$ErrorActionPreference='Stop'
if($Counterfactual){
 $runner="function CurrentTree {`n Adb @('shell','ls')`n Adb @('shell','cat')`n}"
 $recorder='adb exec-out screenrecord'
}else{
 $runner=Get-Content "$PSScriptRoot/Invoke-Day103GestureCanary.ps1" -Raw
 $recorder=Get-Content "$PSScriptRoot/record-grpc-screenshots.mjs" -Raw
}
$body=[regex]::Match($runner,'function CurrentTree\s*\{(?<body>[\s\S]*?)\n\}').Groups['body'].Value
$adbReads=([regex]::Matches($body,'\bAdb\s+@?\(')).Count
if($adbReads-gt 1){Write-Error "TRANSPORT_LOAD_RED current_tree_adb_reads=$adbReads";exit 1}
if($recorder-match '(?i)\badb(?:\.exe)?\b[\s\S]*\b(?:exec-out|screenrecord)\b'){Write-Error 'TRANSPORT_LOAD_RED recorder_uses_adb';exit 1}
Write-Output "TRANSPORT_LOAD_GREEN current_tree_adb_reads=$adbReads recorder=emulator_grpc"
