param(
 [Parameter(Mandatory)][string]$RunRoot,
 [Parameter(Mandatory)][string]$Output,
 [ValidateRange(10,180)][int]$Seconds=60
)
$ErrorActionPreference='Stop'

function Start-OwnedProcess([string]$File,[string[]]$Arguments){
 $info=[Diagnostics.ProcessStartInfo]::new($File)
 $info.UseShellExecute=$false;$info.CreateNoWindow=$true
 $info.RedirectStandardOutput=$true;$info.RedirectStandardError=$true
 foreach($argument in $Arguments){$info.ArgumentList.Add($argument)}
 $process=[Diagnostics.Process]::new();$process.StartInfo=$info;$process.Start()|Out-Null
 return @{process=$process;stdout=$process.StandardOutput.ReadToEndAsync();stderr=$process.StandardError.ReadToEndAsync()}
}
function Wait-OwnedProcess($Worker,[int]$TimeoutMs){
 if(-not $Worker.process.WaitForExit($TimeoutMs)){
  $Worker.process.Kill();$Worker.process.WaitForExit(5000)|Out-Null
  throw "Owned process timeout pid=$($Worker.process.Id)"
 }
 return [pscustomobject]@{exit_code=$Worker.process.ExitCode;stdout=$Worker.stdout.GetAwaiter().GetResult();stderr=$Worker.stderr.GetAwaiter().GetResult()}
}
function Get-OwnedEmulatorWindow($Owner){
 $root=Get-CimInstance Win32_Process -Filter "ProcessId=$($Owner.pid)"
 if(-not $root){throw 'Owned emulator PID is absent'}
 $actualStart=[DateTimeOffset](Get-Process -Id $Owner.pid).StartTime
 $recordedStart=[DateTimeOffset]::Parse([string]$Owner.process_start_time)
 # CIM/Get-Process serialization can differ by one 100 ns tick. PID, command
 # line and start time within 1 ms jointly identify the owned emulator.
 if([Math]::Abs(($actualStart-$recordedStart).TotalMilliseconds)-gt 1-or $root.CommandLine-ne [string]$Owner.command_line){throw 'Owned emulator PID identity changed'}
 $known=@([int]$Owner.pid);$changed=$true
 while($changed){
  $changed=$false
  foreach($child in Get-CimInstance Win32_Process|Where-Object {$_.ParentProcessId-in $known}){
   if($child.ProcessId-notin $known){$known+=,[int]$child.ProcessId;$changed=$true}
  }
 }
 $windows=@($known|ForEach-Object{Get-Process -Id $_ -ErrorAction SilentlyContinue}|Where-Object{$_.MainWindowHandle-ne 0 -and $_.MainWindowTitle})
 if($windows.Count-ne 1){throw "Expected one owned emulator window, found $($windows.Count)"}
 return $windows[0]
}

if(-not(Test-Path -LiteralPath $RunRoot)){throw 'Run root missing'}
if(Test-Path -LiteralPath $Output){throw 'Preserve recording evidence'}
$owner=Get-Content (Join-Path $RunRoot 'device-owner.json') -Raw|ConvertFrom-Json -DateKind String
if($owner.serial-ne 'emulator-5556'){throw 'Unowned serial'}
$window=Get-OwnedEmulatorWindow $owner
New-Item -ItemType Directory -Path $Output|Out-Null
$ffmpeg=(Get-Command ffmpeg -ErrorAction Stop).Source
$ffprobe=(Get-Command ffprobe -ErrorAction Stop).Source
$input="title=$($window.MainWindowTitle)"
@{host_pid=$PID;emulator_pid=[int]$window.Id;emulator_title=$window.MainWindowTitle;capture_source='windows_gdigrab_owned_emulator_window';serial=$owner.serial;started_at=(Get-Date).ToString('o')}|ConvertTo-Json|Set-Content (Join-Path $Output 'owner.json') -Encoding utf8

try{
 $frame=Start-OwnedProcess $ffmpeg @('-hide_banner','-loglevel','error','-f','gdigrab','-draw_mouse','0','-i',$input,'-frames:v','1',(Join-Path $Output 'first-frame.png'))
 $frameResult=Wait-OwnedProcess $frame 15000
 $frameResult.stderr|Set-Content (Join-Path $Output 'first-frame.stderr.log') -Encoding utf8
 if($frameResult.exit_code-ne 0-or -not(Test-Path (Join-Path $Output 'first-frame.png'))-or (Get-Item (Join-Path $Output 'first-frame.png')).Length-lt 1000){throw 'HOST_WINDOW_FRAME_FAILED'}
 @{status='HOST_WINDOW_FRAME_DECODED';decoder_exit=0;capture_source='windows_gdigrab_owned_emulator_window';window_title=$window.MainWindowTitle;at=(Get-Date).ToString('o')}|ConvertTo-Json|Set-Content (Join-Path $Output 'ready.json') -Encoding utf8

 $videoPath=Join-Path $Output 'video.mkv'
 $record=Start-OwnedProcess $ffmpeg @('-hide_banner','-loglevel','error','-f','gdigrab','-draw_mouse','0','-framerate','10','-i',$input,'-t',[string]$Seconds,'-vf','pad=ceil(iw/2)*2:ceil(ih/2)*2','-c:v','libx264','-preset','ultrafast','-pix_fmt','yuv420p',$videoPath)
 $recordResult=Wait-OwnedProcess $record (($Seconds+20)*1000)
 $recordResult.stderr|Set-Content (Join-Path $Output 'producer.stderr.log') -Encoding utf8
 if($recordResult.exit_code-ne 0-or -not(Test-Path $videoPath)){throw "HOST_WINDOW_RECORD_FAILED_$($recordResult.exit_code)"}

 $probe=Start-OwnedProcess $ffprobe @('-v','error','-count_frames','-select_streams','v:0','-show_entries','stream=codec_name,width,height,nb_read_frames','-of','json',$videoPath)
 $probeResult=Wait-OwnedProcess $probe 20000;$probeResult.stderr|Set-Content (Join-Path $Output 'probe.stderr.log') -Encoding utf8
 if($probeResult.exit_code-ne 0){throw 'FINAL_PROBE_FAILED'}
 $stream=($probeResult.stdout|ConvertFrom-Json).streams[0];$count=[int]$stream.nb_read_frames
 if($count-lt 1-or [int]$stream.width-lt 1-or [int]$stream.height-lt 1){throw 'FINAL_PROBE_NO_VALID_VIDEO'}
 @{status='DECODED_REVIEW_REQUIRED';exit_code=0;capture_source='windows_gdigrab_owned_emulator_window';frame_count=$count;codec=$stream.codec_name;width=[int]$stream.width;height=[int]$stream.height;finished_at=(Get-Date).ToString('o')}|ConvertTo-Json|Set-Content (Join-Path $Output 'result.json') -Encoding utf8
}catch{
 @{status='BLOCKED';reason=$_.Exception.Message;exit_code=1;capture_source='windows_gdigrab_owned_emulator_window';finished_at=(Get-Date).ToString('o')}|ConvertTo-Json|Set-Content (Join-Path $Output 'result.json') -Encoding utf8
 throw
}
