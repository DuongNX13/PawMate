param(
 [Parameter(Mandatory)][ValidatePattern('^[a-zA-Z0-9_-]+$')][string]$RunId,
 [Parameter(Mandatory)][ValidatePattern('^[a-zA-Z0-9_-]+$')][string]$Case,
 [ValidateRange(10,180)][int]$Seconds=90,
 [switch]$UserReady,[switch]$CollectorOff,
 [ValidatePattern('^emulator-\d+$')][string]$Serial='emulator-5556'
)
$ErrorActionPreference='Stop'
if(-not $UserReady){throw 'Do not start recording until the user confirms the native emulator window and readiness'}
$root=(Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path
$day=Join-Path $root 'output-evidence/ui-v033-v034-runtime/day-103/android-emulator'
$dir=Join-Path $day "$RunId/$Case"
$viewer=Join-Path $day 'lifecycle-20260907-r1/hybrid-tooling/portable/scrcpy-win64-v4.1/scrcpy.exe'
$archive=Join-Path $day 'lifecycle-20260907-r1/hybrid-tooling/scrcpy-win64-v4.1.zip'
if((Get-FileHash -LiteralPath $archive).Hash -ne '5B12172B3264B2889F4583EE64752CE832E29BC8B1089DCA81093459697165DB'){throw 'Tool archive checksum mismatch'}
if(Test-Path -LiteralPath $dir){throw 'Preserve existing evidence'}
$adb='C:\Users\duongnx\AppData\Local\Android\Sdk\platform-tools\adb.exe'
New-Item -ItemType Directory -Path $dir|Out-Null
$script:sequence=0
function Invoke-Adb([string[]]$ArgsList){
 $script:sequence++;$id='{0:D3}' -f $script:sequence;$start=(Get-Date).ToString('o')
 $output=& $adb -s $Serial @ArgsList 2> "$dir/$id.stderr.log";$exitCode=$LASTEXITCODE
 $output|Out-File "$dir/$id.stdout.log" -Encoding utf8
 [ordered]@{command=@('adb','-s',$Serial)+$ArgsList;started_at=$start;finished_at=(Get-Date).ToString('o');exit_code=$exitCode}|ConvertTo-Json -Compress|Add-Content "$dir/commands.jsonl" -Encoding utf8
 if($exitCode -ne 0){throw "ADB command $id failed: $exitCode"};return ($output -join "`n")
}
if((Invoke-Adb @('get-state')).Trim() -ne 'device'){throw 'Device not ready'}
$services=Invoke-Adb @('shell','settings','get','secure','enabled_accessibility_services')
if($services -notmatch 'talkback'){throw 'TalkBack not configured'}
if((Invoke-Adb @('shell','settings','get','secure','touch_exploration_enabled')).Trim() -ne '1'){throw 'Touch exploration is off'}
Invoke-Adb @('shell','dumpsys','accessibility')|Out-File "$dir/accessibility-before.txt" -Encoding utf8
$deviceFile="/sdcard/d103-hybrid-$Case.xml"
$previousAdb=$env:ADB;$process=$null
try {
 $env:ADB=$adb
 # User performs gestures. This script never injects input or ACTION_CLICK.
 $arguments=@("--serial=$Serial",'--no-audio','--no-control','--no-window',"--time-limit=$($Seconds+10)","--record=$dir/video.mp4")
 $startInfo=[Diagnostics.ProcessStartInfo]::new()
 $startInfo.FileName=$viewer;$startInfo.UseShellExecute=$false;$startInfo.CreateNoWindow=$true
 $startInfo.RedirectStandardOutput=$true;$startInfo.RedirectStandardError=$true
 foreach($argument in $arguments){$startInfo.ArgumentList.Add($argument)}
 $process=[Diagnostics.Process]::Start($startInfo)
 $recordOut=$process.StandardOutput.ReadToEndAsync();$recordErr=$process.StandardError.ReadToEndAsync()
 [ordered]@{pid=$process.Id;serial=$Serial;started_at=(Get-Date).ToString('o');arguments=$arguments;max_seconds=$Seconds+5}|ConvertTo-Json|Out-File "$dir/viewer-owner.json" -Encoding utf8
 if($CollectorOff){
  $end=(Get-Date).AddSeconds($Seconds)
  while((Get-Date)-lt $end){Start-Sleep -Milliseconds 250}
 }else{
  & "$PSScriptRoot/Invoke-Day103Collector.ps1" -RunId $RunId -Case "$Case-observer" -Serial $Serial -Mode observe -Seconds $Seconds | Out-Null
 }
 if(-not $process.WaitForExit(15000)){throw 'Owned recorder exceeded deadline'}
 if($process.ExitCode -ne 0){throw "Viewer failed: $($process.ExitCode)"}
 $recordOut.Result|Set-Content "$dir/viewer.stdout.log" -Encoding utf8
 $recordErr.Result|Set-Content "$dir/viewer.stderr.log" -Encoding utf8
 Invoke-Adb @('shell','dumpsys','accessibility')|Out-File "$dir/accessibility-after.txt" -Encoding utf8
 Invoke-Adb @('logcat','-d','-v','threadtime')|Out-File "$dir/logcat.txt" -Encoding utf8
 if(-not (Test-Path "$dir/video.mp4") -or (Get-Item "$dir/video.mp4").Length -le 1024){throw 'Missing video payload'}
 Get-FileHash "$dir/video.mp4"|Format-List|Out-File "$dir/hashes.txt" -Encoding utf8
 Write-Output 'CAPTURED_REVIEW_REQUIRED: verify video, focus events, counter and service before any PASS'
} finally {
 $env:ADB=$previousAdb
 if($process -and -not $process.HasExited){
  # Exact process handle created above; never stop unrelated viewers or ADB.
  $process.Kill();$process.WaitForExit(5000)|Out-Null
 }
 if($recordOut -and $recordOut.IsCompleted){$recordOut.Result|Set-Content "$dir/viewer.stdout.log" -Encoding utf8}
 if($recordErr -and $recordErr.IsCompleted){$recordErr.Result|Set-Content "$dir/viewer.stderr.log" -Encoding utf8}
}
