# Test-only command monitor. A successful child exit is not successful capture.
# Event callbacks run in CLR threads, not PowerShell runspaces. Stop() locks out
# callbacks before closing files; an inherited pipe cannot keep an artifact writer alive.
if(-not ('Day122.CommandCapture' -as [type])) {
 Add-Type -TypeDefinition @'
using System;
using System.Diagnostics;
using System.IO;
using System.Text;
using System.Threading;
namespace Day122 {
 public sealed class CommandCapture {
  readonly object gate = new object();
  readonly StreamWriter stdout, stderr;
  readonly Process process;
  readonly ManualResetEventSlim outDone = new ManualResetEventSlim(false), errDone = new ManualResetEventSlim(false);
  bool accepting = true;
  public string Failure {get; private set;}
  public bool Flushed {get; private set;}
  public CommandCapture(Process p,string output,string error) {
   process=p;
   stdout=new StreamWriter(new FileStream(output,FileMode.CreateNew,FileAccess.Write,FileShare.Read),new UTF8Encoding(false));
   stderr=new StreamWriter(new FileStream(error,FileMode.CreateNew,FileAccess.Write,FileShare.Read),new UTF8Encoding(false));
   stdout.AutoFlush=true;stderr.AutoFlush=true;
   p.OutputDataReceived+=Output;p.ErrorDataReceived+=Error;
  }
  void Record(string value,StreamWriter writer,ManualResetEventSlim done) {
   lock(gate) {
    if(!accepting)return;
    if(value==null){done.Set();return;}
    try {writer.WriteLine(value);}catch(Exception e){Failure=e.ToString();}
   }
  }
  void Output(object sender,DataReceivedEventArgs e){Record(e.Data,stdout,outDone);}
  void Error(object sender,DataReceivedEventArgs e){Record(e.Data,stderr,errDone);}
  public void Begin(){process.BeginOutputReadLine();process.BeginErrorReadLine();}
  public bool AwaitEnd(int milliseconds) {
   var clock=Stopwatch.StartNew();
   while(!outDone.IsSet||!errDone.IsSet) {
    if(clock.ElapsedMilliseconds>=milliseconds)return false;
    Thread.Sleep(10);
   }
   return true;
  }
  public void Stop() {
   lock(gate) {
    accepting=false;
    try {stdout.Flush();stderr.Flush();Flushed=true;}catch(Exception e){Failure=e.ToString();}
    finally {stdout.Dispose();stderr.Dispose();}
   }
   process.OutputDataReceived-=Output;process.ErrorDataReceived-=Error;
   try {process.CancelOutputRead();}catch(InvalidOperationException){}
   try {process.CancelErrorRead();}catch(InvalidOperationException){}
  }
 }
}
'@
}
function Invoke-Day122BoundedCommand {
 [CmdletBinding()]
 param(
  [Parameter(Mandatory)][string]$FilePath,
  [string]$Arguments='',
  [Parameter(Mandatory)][string]$WorkingDirectory,
  [Parameter(Mandatory)][string]$OutputPrefix,
  [ValidateRange(100,1800000)][int]$ProcessTimeoutMs=120000,
  [ValidateRange(100,10000)][int]$DrainTimeoutMs=2000
 )
 $ErrorActionPreference='Stop'
 $started=(Get-Date).ToUniversalTime().ToString('o')
 foreach($extension in @('stdout.log','stderr.log','json')) {
  if(Test-Path -LiteralPath "$OutputPrefix.$extension"){throw 'Command artifacts must be fresh'}
 }
 $process=New-Object Diagnostics.Process
 $process.StartInfo.FileName=$FilePath
 $process.StartInfo.Arguments=$Arguments
 $process.StartInfo.WorkingDirectory=$WorkingDirectory
 $process.StartInfo.UseShellExecute=$false
 $process.StartInfo.CreateNoWindow=$true
 $process.StartInfo.RedirectStandardOutput=$true
 $process.StartInfo.RedirectStandardError=$true
 $capture=[Day122.CommandCapture]::new($process,"$OutputPrefix.stdout.log","$OutputPrefix.stderr.log")
 $classification='MONITOR_FAILED';$code=$null;$owner=$null;$stopped=$false;$flushed=$false;$failure=$null
 $pidOwned=$null
 try {
  $null=$process.Start();$pidOwned=$process.Id
  $capture.Begin()
  $live=Get-CimInstance Win32_Process -Filter "ProcessId=$pidOwned" -ErrorAction Stop
  if($live){$owner=@{pid=$pidOwned;created=$live.CreationDate.ToUniversalTime().ToString('o');executable=$live.ExecutablePath;command_line=$live.CommandLine}}
  if(-not $process.WaitForExit($ProcessTimeoutMs)) {
   $classification='PROCESS_DEADLINE'
   $now=Get-CimInstance Win32_Process -Filter "ProcessId=$pidOwned" -ErrorAction Stop
   if($now) {
    if(-not $owner -or $now.CreationDate.ToUniversalTime().ToString('o') -ne $owner.created -or
       $now.ExecutablePath -ne $owner.executable -or $now.CommandLine -ne $owner.command_line){throw 'Process ownership changed; do not terminate'}
    # Kill only the directly created root, never a tree or an unrelated PID.
    $process.Kill()
    if(-not $process.WaitForExit(1000)){throw 'Owned root failed to stop'}
   }
   $stopped=$true
  } else {$code=$process.ExitCode;$classification=if($code -eq 0){'PASS'}else{'COMMAND_FAILED'}}
  if(-not $capture.AwaitEnd($DrainTimeoutMs)) {
   if($classification -ne 'PROCESS_DEADLINE'){$classification='PIPE_DRAIN_DEADLINE'}
  }
 } catch {$failure=$_.Exception.Message;if($classification -notin @('PROCESS_DEADLINE','PIPE_DRAIN_DEADLINE')){$classification='MONITOR_FAILED'}}
 finally {
  $capture.Stop();$flushed=$capture.Flushed
  if($capture.Failure){$failure=$capture.Failure;$classification='MONITOR_FAILED'}
  $process.Dispose()
 }
 $result=[ordered]@{started_at=$started;finished_at=(Get-Date).ToUniversalTime().ToString('o');
  executable=$FilePath;arguments=$Arguments;process_timeout_ms=$ProcessTimeoutMs;drain_timeout_ms=$DrainTimeoutMs;
  pid=$pidOwned;owner=$owner;exit_code=$code;classification=$classification;owned_root_stopped=$stopped;
  capture_flushed=$flushed;failure=$failure}
 [IO.File]::WriteAllText("$OutputPrefix.json",($result|ConvertTo-Json -Depth 10),[Text.UTF8Encoding]::new($false))
 return [pscustomobject]$result
}
