param([switch]$Counterfactual)
$ErrorActionPreference='Stop'
$source=if($Counterfactual){'$process.Start(); while(-not $process.WaitForExit(250)){}'}else{Get-Content "$PSScriptRoot/Invoke-Day103Collector.ps1" -Raw}
if($source-match '\$process\.WaitForExit\(250\)'){Write-Error 'DETACHED_COLLECTOR_RED long_lived_host_adb_shell';exit 1}
foreach($required in @('setsid env CLASSPATH=','launch_mode=''detached-device-setsid''','Invoke-BoundedAdb','screen.xml.events.jsonl')){
 if(-not $source.Contains($required)){Write-Error "DETACHED_COLLECTOR_RED missing_$required";exit 1}
}
Write-Output 'DETACHED_COLLECTOR_GREEN bounded_short_adb_control'
