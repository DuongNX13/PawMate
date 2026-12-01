param(
 [Parameter(Mandatory)][string]$RunId,[Parameter(Mandatory)][string]$Case,
 [string]$Serial='emulator-5556',[string]$ExpectedPackage='com.pawmate.pawmate_mobile',
 [ValidateSet('snapshot','observe')][string]$Mode='snapshot',[ValidateRange(0,180)][int]$Seconds=0
)
$ErrorActionPreference='Stop'
foreach($value in @($RunId,$Case)){if($value-notmatch '^[a-zA-Z0-9_-]+$'){throw 'Invalid evidence ID'}}
if($Serial-notmatch '^emulator-\d+$' -or $ExpectedPackage-notmatch '^[a-zA-Z0-9_.]+$'){throw 'Invalid target'}
. "$PSScriptRoot/Day103CollectorLock.ps1"
$collectorLock=Enter-Day103CollectorLock -Serial $Serial
try {
$root=(Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path
$out=Join-Path $root "output-evidence/ui-v033-v034-runtime/day-103/android-emulator/$RunId/$Case"
if(Test-Path $out){throw 'Preserve evidence'}
New-Item -ItemType Directory -Path $out|Out-Null
$adb='C:/Users/duongnx/AppData/Local/Android/Sdk/platform-tools/adb.exe'
function Invoke-BoundedAdb([string[]]$Arguments,[int]$Attempts=4,[int]$TimeoutMs=10000){
 for($attempt=1;$attempt-le $Attempts;$attempt++){
  $info=[Diagnostics.ProcessStartInfo]::new($adb);$info.UseShellExecute=$false;$info.CreateNoWindow=$true;$info.RedirectStandardOutput=$true;$info.RedirectStandardError=$true
  foreach($argument in @('-s',$Serial)+$Arguments){$info.ArgumentList.Add($argument)}
  $process=[Diagnostics.Process]::new();$process.StartInfo=$info;$process.Start()|Out-Null
  $stdout=$process.StandardOutput.ReadToEndAsync();$stderr=$process.StandardError.ReadToEndAsync()
  if(-not $process.WaitForExit($TimeoutMs)){$process.Kill();$process.WaitForExit(2000)|Out-Null;$code=124}else{$code=$process.ExitCode}
  $result=[pscustomobject]@{code=$code;stdout=$stdout.GetAwaiter().GetResult();stderr=$stderr.GetAwaiter().GetResult();attempt=$attempt}
  if($code-eq 0){return $result}
  if($attempt-lt $Attempts-and ($code-eq 124-or $result.stderr-match 'device offline|device .+ not found|cannot connect')){Start-Sleep -Milliseconds 750;continue}
  return $result
 }
}
$activeResult=Invoke-BoundedAdb @('shell','ps','-A','-o','ARGS')
if($activeResult.code-ne 0){throw 'Cannot establish collector exclusivity'}
$active=$activeResult.stdout
if($active-match 'Day103AccessibilityDump'){throw 'Collector already active; await its FINISHED/exit before starting another'}
$remote="/data/local/tmp/d103-$RunId-$Case"
$installed=Get-Content "$root/output-evidence/ui-v033-v034-runtime/day-103/android-emulator/$RunId/collector-installed.json" -Raw|ConvertFrom-Json
$jar=if($installed.remote_path){$installed.remote_path}else{'/data/local/tmp/d103-collector.jar'}
if($jar-notmatch '^/data/local/tmp/d103-[a-zA-Z0-9_-]+\.jar$'){throw 'Invalid collector path'}
$command="rm -rf $remote; mkdir $remote; setsid env CLASSPATH=$jar app_process /system/bin Day103AccessibilityDump $Mode --output $remote/screen.xml --expected-package $ExpectedPackage --run-id $RunId --case-id $Case --ready-timeout-ms 5000 --observe-ms $($Seconds*1000) >$remote/stdout.log 2>$remote/stderr.log </dev/null & echo `$! > $remote/pid"
$start=(Get-Date).ToString('o')
$launch=Invoke-BoundedAdb @('shell',$command)
if($launch.code-ne 0){$launch.stderr|Set-Content "$out/launch.stderr.log" -Encoding utf8;throw 'Detached collector launch failed'}
$bound=if($Mode-eq 'snapshot'){15}else{$Seconds+20};$timer=[Diagnostics.Stopwatch]::StartNew();$timedOut=$false
while($true){
 $status=Invoke-BoundedAdb @('shell',"test -f $remote/screen.xml.events.jsonl && grep -q FINISHED $remote/screen.xml.events.jsonl") 2 5000
 if($status.code-eq 0){break}
 if($timer.Elapsed.TotalSeconds-ge $bound){$timedOut=$true;break}
 Start-Sleep -Milliseconds 750
}
if($timedOut){
 # Verify remote PID command line before stopping it; never kill arbitrary app_process.
 $pidRead=Invoke-BoundedAdb @('shell','cat',"$remote/pid")
 $devicePid=$pidRead.stdout.Trim()
 if($devicePid-match '^\d+$'){
  $cmdRead=Invoke-BoundedAdb @('shell','cat',"/proc/$devicePid/cmdline")
  if($cmdRead.stdout.Contains('Day103AccessibilityDump')-and $cmdRead.stdout.Contains($Case)){Invoke-BoundedAdb @('shell','kill','-TERM',$devicePid)|Out-Null}
 }
}
$pullResult=Invoke-BoundedAdb @('pull',$remote,"$out/device")
$pullResult.stdout|Set-Content "$out/pull.stdout.log" -Encoding utf8;$pullResult.stderr|Set-Content "$out/pull.stderr.log" -Encoding utf8
$logcatResult=Invoke-BoundedAdb @('logcat','-d','-b','all','-v','threadtime') 2 15000
$logcatResult.stdout|Set-Content "$out/logcat.txt" -Encoding utf8;$logcatResult.stderr|Set-Content "$out/logcat.stderr.log" -Encoding utf8
$pull=$pullResult.code
$eventsPath="$out/device/screen.xml.events.jsonl"
$events=if(Test-Path $eventsPath){@(Get-Content $eventsPath|ForEach-Object{$_|ConvertFrom-Json})}else{@()}
$finished=@($events|Where-Object stage -eq 'FINISHED')|Select-Object -Last 1
$code=if($timedOut){124}elseif($finished){[int]$finished.exit_code}else{125}
[ordered]@{command=@('adb','-s',$Serial,'shell',$command);launch_mode='detached-device-setsid';launch_attempts=$launch.attempt;started_at=$start;finished_at=(Get-Date).ToString('o');exit_code=$code;timed_out=$timedOut;watchdog_seconds=$bound;serial=$Serial}|ConvertTo-Json -Depth 4|Set-Content "$out/command.json" -Encoding utf8
if($code-ne 0){throw "Collector failed $code; evidence $out"}
if($pull-ne 0-or -not(Test-Path "$out/device/screen.xml")){throw 'Missing collector artifact'}
[xml](Get-Content "$out/device/screen.xml" -Raw)|Out-Null
if(-not($events|Where-Object stage -eq 'READY')-or -not($events|Where-Object{$_.stage-eq 'FINISHED'-and $_.exit_code-eq 0})){throw 'Missing READY/FINISHED'}
Write-Output "CAPTURED_REVIEW_REQUIRED $out"
} finally {
 Exit-Day103CollectorLock -Lock $collectorLock
}
