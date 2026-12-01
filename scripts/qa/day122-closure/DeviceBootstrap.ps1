# QA-only bootstrap. All dependency/config work precedes spawn; post-spawn
# failure always invokes the caller's identity-verified rollback, even without owner.json.
function Write-Day122BootstrapJson {
 param([string]$Path,$Value)
 $json=$Value | ConvertTo-Json -Depth 16
 $stream=[IO.File]::Open($Path,[IO.FileMode]::CreateNew,[IO.FileAccess]::Write,[IO.FileShare]::Read)
 try {$bytes=[Text.UTF8Encoding]::new($false).GetBytes($json);$stream.Write($bytes,0,$bytes.Length);$stream.Flush()}
 finally {$stream.Dispose()}
}
function Get-Day122ConfigHash {
 param([string]$Path)
 $stream=[IO.File]::OpenRead($Path);$sha=[Security.Cryptography.SHA256]::Create()
 try {return ([BitConverter]::ToString($sha.ComputeHash($stream))).Replace('-','').ToLowerInvariant()}
 finally {$sha.Dispose();$stream.Dispose()}
}
function Get-Day122BootstrapIdentity {
 param([Diagnostics.Process]$Process,$Plan)
 $start=$Process.StartTime.ToUniversalTime().ToString('o')
 $live=Get-CimInstance Win32_Process -Filter "ProcessId=$($Process.Id)" -ErrorAction Stop
 if(-not $live -or $live.ParentProcessId -ne $Plan.parent_pid -or
    [IO.Path]::GetFullPath($live.ExecutablePath) -ne [IO.Path]::GetFullPath($Plan.executable) -or
    -not $live.CommandLine.TrimEnd().EndsWith(($Plan.args -join ' '),[StringComparison]::Ordinal)) {throw 'Bootstrap process identity mismatch; no kill'}
 $again=Get-Process -Id $Process.Id -ErrorAction Stop
 if($again.StartTime.ToUniversalTime().ToString('o') -ne $start){throw 'Bootstrap PID reused; no kill'}
 return @{pid=$Process.Id;start_time=$start;creation_date=$live.CreationDate.ToUniversalTime().ToString('o');
  parent_pid=$live.ParentProcessId;command_line=$live.CommandLine;serial=$Plan.serial;args=$Plan.args;
  executable=$Plan.executable;config=$Plan.config;config_hash=$Plan.config_hash}
}
function Start-Day122OwnedProcess {
 [CmdletBinding()]
 param([string]$EvidenceRoot,[string]$Executable,[string[]]$Arguments,[string]$Config,[string]$Serial,
  [Parameter(Mandatory)][scriptblock]$Rollback,
  [scriptblock]$BeforeSpawn={param($plan)},
  [scriptblock]$WriteOwner={param($owner,$root) Write-Day122BootstrapJson "$root/owner.json" $owner})
 $ErrorActionPreference='Stop';$process=$null;$plan=$null
 try {
  foreach($name in @('Start-Process','Get-CimInstance','Get-Process','ConvertTo-Json','ConvertFrom-Json')){$null=Get-Command $name -ErrorAction Stop}
  if(-not [IO.Directory]::Exists($EvidenceRoot)){throw 'Evidence directory missing'}
  foreach($name in @('owner.json','bootstrap-intent.json','bootstrap-failure.json')) {
   if([IO.File]::Exists("$EvidenceRoot/$name")){throw 'Bootstrap receipt exists; no retry'}
  }
  if(-not [IO.File]::Exists($Executable)){throw 'Bootstrap executable missing'}
  $plan=@{executable=[IO.Path]::GetFullPath($Executable);args=$Arguments;config=$Config;
   config_hash=(Get-Day122ConfigHash $Config);serial=$Serial;parent_pid=$PID;at=(Get-Date).ToUniversalTime().ToString('o')}
  & $BeforeSpawn $plan
  Write-Day122BootstrapJson "$EvidenceRoot/bootstrap-intent.json" $plan
  $process=Start-Process -FilePath $plan.executable -ArgumentList $Arguments -WindowStyle Hidden -PassThru -RedirectStandardOutput "$EvidenceRoot/emulator.stdout.log" -RedirectStandardError "$EvidenceRoot/emulator.stderr.log"
  $owner=Get-Day122BootstrapIdentity $process $plan
  & $WriteOwner $owner $EvidenceRoot
  $receipt=[IO.File]::ReadAllText("$EvidenceRoot/owner.json")|ConvertFrom-Json
  if($receipt.pid -ne $owner.pid -or $receipt.start_time -ne $owner.start_time -or $receipt.config_hash -ne $owner.config_hash){throw 'Owner receipt readback mismatch'}
  return $owner
 } catch {
  $primary=$_;$cleanup=@{decision='NOT_NEEDED_NO_PROCESS_CREATED'}
  if($process) {
   try {$proof=& $Rollback $process $plan;if(-not $proof -or $proof.decision -ne 'PASS'){throw 'Rollback did not provide PASS proof'};$cleanup=$proof}
   catch {$cleanup=@{decision='INCOMPLETE';message=$_.Exception.Message;script_stack=$_.ScriptStackTrace}}
  }
  $failure=@{at=(Get-Date).ToUniversalTime().ToString('o');spawned=($null -ne $process);
   primary=@{message=$primary.Exception.Message;exception_type=$primary.Exception.GetType().FullName;
    fully_qualified_error_id=$primary.FullyQualifiedErrorId;category=$primary.CategoryInfo.ToString();
    script_stack=$primary.ScriptStackTrace;position=$primary.InvocationInfo.PositionMessage};cleanup=$cleanup}
  try {Write-Day122BootstrapJson "$EvidenceRoot/bootstrap-failure.json" $failure}
  catch {Write-Warning "Bootstrap diagnostic write failed; primary failure retained: $($_.Exception.Message)"}
  $PSCmdlet.ThrowTerminatingError($primary)
 }
}
function Invoke-Day122BootstrapAdb {
 param([string]$Executable,[string]$Arguments)
 $p=[Diagnostics.Process]::new();$started=$false;$p.StartInfo.FileName=$Executable;$p.StartInfo.Arguments=$Arguments
 $p.StartInfo.UseShellExecute=$false;$p.StartInfo.CreateNoWindow=$true
 $p.StartInfo.RedirectStandardOutput=$true;$p.StartInfo.RedirectStandardError=$true
 try {
  $null=$p.Start();$started=$true;$output=$p.StandardOutput.ReadToEndAsync();$errorOutput=$p.StandardError.ReadToEndAsync()
  if(-not $p.WaitForExit(10000)){throw 'Bootstrap cleanup ADB deadline; cleanup INCOMPLETE'}
  if(-not [Threading.Tasks.Task]::WaitAll(@($output,$errorOutput),2000)){throw 'Bootstrap cleanup ADB pipe deadline'}
  if($p.ExitCode -ne 0){throw "Bootstrap cleanup ADB exit $($p.ExitCode): $($errorOutput.Result)"}
  return $output.Result
 } finally {
  if($started -and -not $p.HasExited) {
   $live=Get-CimInstance Win32_Process -Filter "ProcessId=$($p.Id)" -ErrorAction Stop
   $again=Get-Process -Id $p.Id -ErrorAction Stop
   if($live -and $live.ParentProcessId -eq $PID -and [IO.Path]::GetFullPath($live.ExecutablePath) -eq [IO.Path]::GetFullPath($Executable) -and
      $live.CommandLine.TrimEnd().EndsWith($Arguments,[StringComparison]::Ordinal) -and $again.StartTime.Ticks -eq $p.StartTime.Ticks){$p.Kill();$null=$p.WaitForExit(1000)}
   else {throw 'ADB cleanup child identity mismatch; no kill'}
  }
  $p.Dispose()
 }
}
function Stop-Day122BootstrapEmulator {
 param([Diagnostics.Process]$Process,$Plan,[string]$Adb)
 $before=Get-Day122BootstrapIdentity $Process $Plan
 if($Plan.serial -ne 'emulator-5556' -or ($Plan.args -join ' ') -notmatch '^-avd PawMate_API_35 -port 5556 -read-only -no-snapshot-load -no-snapshot-save '){throw 'Bootstrap rollback target not allowed'}
 # Poll only for the owned console to become available; never boot a replacement.
 $clock=[Diagnostics.Stopwatch]::StartNew();$ready=$false
 do {
  $children=@(Get-CimInstance Win32_Process -Filter "ParentProcessId=$($before.pid)" -ErrorAction Stop)
  $ports=@(Get-NetTCPConnection -LocalPort 5556,5557 -State Listen -ErrorAction SilentlyContinue)
  $owners=@($children | Where-Object {$_.Name -like 'qemu-system-*' -and $_.CommandLine -match '-port 5556'})
  if($ports.Count -and $owners.Count -eq 1 -and @($ports|Where-Object {$_.OwningProcess -ne $owners[0].ProcessId}).Count -eq 0){$ready=$true;break}
  Start-Sleep -Milliseconds 100
 } while($clock.ElapsedMilliseconds -lt 5000)
 if(-not $ready){throw 'Owned emulator console not proven; no broad kill'}
 $null=Get-Day122BootstrapIdentity $Process $Plan
 $null=Invoke-Day122BootstrapAdb $Adb "-s $($Plan.serial) emu kill"
 $null=$Process.WaitForExit(15000)
 $clock.Restart();$absent=$false
 do {
  $devices=Invoke-Day122BootstrapAdb $Adb 'devices -l'
  if($devices -notmatch '(?m)^emulator-5556\s' -and -not (Get-Process -Id $before.pid -ErrorAction SilentlyContinue) -and
    -not (Get-Process -Id $owners[0].ProcessId -ErrorAction SilentlyContinue) -and
    -not (Get-NetTCPConnection -LocalPort 5556,5557 -State Listen -ErrorAction SilentlyContinue)){$absent=$true;break}
  Start-Sleep -Milliseconds 200
 } while($clock.ElapsedMilliseconds -lt 15000)
 if(-not $absent){throw 'Owned emulator cleanup not complete'}
 if((Get-Day122ConfigHash $Plan.config) -ne $Plan.config_hash){throw 'AVD config drift'}
 return @{decision='PASS';scope='BOOTSTRAP_OWNED_RESOURCES_ONLY';owner=$before;serial_absent=$true;ports_absent=$true;avd_config_unchanged=$true;settings_changed=$false}
}
