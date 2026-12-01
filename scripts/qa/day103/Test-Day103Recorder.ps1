$ErrorActionPreference='Stop'
$root='D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-103/android-emulator'
$dir="$root/closure-20260907-152224-r3/recorder-argv-canary"
if(Test-Path $dir){throw 'Preserve first attempt'}
New-Item -ItemType Directory -Path $dir|Out-Null
$si=[Diagnostics.ProcessStartInfo]::new()
$si.FileName="$root/lifecycle-20260907-r1/hybrid-tooling/portable/scrcpy-win64-v4.1/scrcpy.exe"
$si.UseShellExecute=$false;$si.CreateNoWindow=$true
$si.RedirectStandardOutput=$true;$si.RedirectStandardError=$true
foreach($arg in @('--serial=emulator-5556','--no-control','--no-window','--no-audio','--time-limit=10',"--record=$dir/video.mp4")){$si.ArgumentList.Add($arg)}
$p=[Diagnostics.Process]::Start($si)
$stdout=$p.StandardOutput.ReadToEndAsync();$stderr=$p.StandardError.ReadToEndAsync()
$ok=$p.WaitForExit(20000)
if(-not $ok){$p.Kill();$p.WaitForExit(5000)|Out-Null}
$stdout.Result|Set-Content "$dir/stdout.txt" -Encoding utf8
$stderr.Result|Set-Content "$dir/stderr.txt" -Encoding utf8
@{arguments=@($si.ArgumentList);pid=$p.Id;exit_code=$p.ExitCode;timed_out=(-not $ok);timestamp=(Get-Date).ToString('o')}|ConvertTo-Json|Set-Content "$dir/result.json" -Encoding utf8
if(-not $ok-or $p.ExitCode-ne 0){throw 'Recorder canary failed; no retry'}
$f=Get-Item "$dir/video.mp4"
if($f.Length-le 1024){throw 'No useful video payload'}
Get-FileHash $f.FullName|Format-List
