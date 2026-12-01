param([Parameter(Mandatory)][ValidateSet('Check','Run')][string]$Mode)
$ErrorActionPreference='Stop'
if($PSVersionTable.PSEdition -ne 'Desktop'){throw 'Use Windows PowerShell 5.1'}
. "$PSScriptRoot/DeviceBootstrap.ps1"
$sdk='C:/Users/duongnx/AppData/Local/Android/Sdk'
$adb="$sdk/platform-tools/adb.exe"
$exe="$sdk/emulator/emulator.exe"
$qemu=[IO.Path]::GetFullPath("$sdk/emulator/qemu/windows-x86_64/qemu-system-x86_64.exe")
$crashpad=[IO.Path]::GetFullPath("$sdk/emulator/crashpad_handler.exe")
$config='C:/Users/duongnx/.android/avd/PawMate_API_35.avd/config.ini'
$root=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../../../output-evidence/ui-v033-v034-runtime/day-122'))
$out=Join-Path $root 'closure-20261118-r81-primary-touch'
$serial='emulator-5556'
# Keep the proven boot flags; no app, settings write or input gesture.
$arguments=@('-avd','PawMate_API_35','-port','5556','-read-only','-no-snapshot-load','-no-snapshot-save','-gpu','swiftshader_indirect','-no-audio','-crash-report-mode','never')
function State {
 $devices=Invoke-Day122BootstrapAdb $adb 'devices -l'
 $line=@($devices -split '\r?\n' | Where-Object {$_ -match '^emulator-5556\s'})
 $ports=@(Get-NetTCPConnection -LocalPort 5556,5557 -State Listen -ErrorAction SilentlyContinue)
 [pscustomobject]@{devices=$devices;serialLine=$line;portOwners=@($ports | Select-Object LocalPort,OwningProcess)}
}
function StopOwned($process,$plan) {
 $owner=Get-Day122BootstrapIdentity $process $plan
 $state=State
 if($state.serialLine.Count -or $state.portOwners.Count) {
  return (Stop-Day122BootstrapEmulator -Process $process -Plan $plan -Adb $adb)
 }
 # R72 proved this pre-console branch. Do not stop by image name or reset ADB.
 $children=@(Get-CimInstance Win32_Process -Filter "ParentProcessId=$($process.Id)" -ErrorAction Stop)
 $targets=@($children|Where-Object {
  ($_.ExecutablePath -eq $qemu -and $_.CommandLine.TrimEnd().EndsWith(($plan.args -join ' '),[StringComparison]::Ordinal)) -or
  ($_.ExecutablePath -eq $crashpad -and $_.CommandLine.Contains('--initial-client-data='))
 })
 if(@($children|Where-Object {$_.Name -ne 'conhost.exe'}).Count -ne $targets.Count){throw 'Unidentified descendant; no force stop'}
 $handles=@()
 foreach($target in $targets){
  $child=Get-Process -Id $target.ProcessId -ErrorAction Stop
  $null=$child.Handle
  $live=Get-CimInstance Win32_Process -Filter "ProcessId=$($child.Id)" -ErrorAction Stop
  if(-not $live -or $live.ParentProcessId -ne $process.Id -or $live.CreationDate -ne $target.CreationDate -or
     $live.CommandLine -cne $target.CommandLine -or [Math]::Abs(($child.StartTime.ToUniversalTime()-$live.CreationDate.ToUniversalTime()).Ticks) -ge 10 -or
     $child.StartTime -lt $process.StartTime){throw 'Child identity drift; no force stop'}
  $handles+=$child
 }
 $state=State
 if($state.serialLine.Count -or $state.portOwners.Count){
  return (Stop-Day122BootstrapEmulator -Process $process -Plan $plan -Adb $adb)
 }
 $null=Get-Day122BootstrapIdentity $process $plan
 $null=$process.Handle
 foreach($handle in (@($handles)+@($process))){
  if(-not $handle.HasExited){$handle.Kill()}
  if(-not $handle.WaitForExit(5000)){throw 'Owned handle did not exit'}
 }
 $state=State
 if($state.serialLine.Count -or $state.portOwners.Count -or (Get-Day122ConfigHash $plan.config) -ne $plan.config_hash){throw 'Pre-ADB cleanup verification failed'}
 return @{decision='PASS';scope='PRE_ADB_OWNED_HANDLES_ONLY';owner=$owner;children=@($targets|Select-Object ProcessId,ParentProcessId,ExecutablePath);settings_changed=$false}
}
if(Test-Path -LiteralPath $out){throw 'R81 already used; no replay'}
foreach($f in @($adb,$exe,$qemu,$config)){if(-not [IO.File]::Exists($f)){throw "Missing $f"}}
$before=State
if($before.serialLine.Count -or $before.portOwners.Count){throw 'No ownership of occupied 5556/5557'}
$configBefore=Get-Day122ConfigHash $config
$prior=[IO.File]::ReadAllText("$root/closure-20261118-r72-hybrid-home/pre-adb-rollback.json")|ConvertFrom-Json
if($prior.decision -ne 'PASS_OWNED_RESOURCE_CLEANUP_ONLY' -or $prior.owner.config_hash -ne $configBefore){throw 'R72 rollback or AVD config pin mismatch'}
function ConfirmTarget($api,$avd) {
 $tokens=@($avd -split '\s+' | Where-Object {$_})
 return ($api.Trim() -ceq '35' -and ($tokens -join ' ') -ceq 'PawMate_API_35 OK')
}
$priorRun=[IO.File]::ReadAllText("$root/closure-20261118-r73-boot-only/result.json")|ConvertFrom-Json
if($priorRun.primary_failure -ne 'Wrong native target' -or $priorRun.cleanup.decision -ne 'PASS'){throw 'Do not expand beyond the recorded R73 validator failure'}
$r78=[IO.File]::ReadAllText("$root/closure-20261118-r78-hybrid-home/cleanup.json")|ConvertFrom-Json
if($r78.decision -ne 'PASS' -or -not $r78.serial_absent){throw 'R78 cleanup is not proven'}
$r79=[IO.File]::ReadAllText("$root/closure-20261118-r79-touch-observation/result.json")|ConvertFrom-Json
if($r79.cleanup.decision -ne 'PASS' -or -not $r79.cleanup.serial_absent -or $r79.touch.status -ne 'WITNESS_UNAVAILABLE'){
 throw 'R79 bounded failure and cleanup not proven'
}
$r80=[IO.File]::ReadAllText("$root/closure-20261118-r80-input-topology/result.json")|ConvertFrom-Json
if($r80.cleanup.decision -ne 'PASS' -or -not $r80.cleanup.serial_absent -or $r80.touch.status -ne 'TOUCH_DEVICE_UNRESOLVED'){
 throw 'R80 terminal and cleanup not proven'
}
$node=(Get-Command node.exe -CommandType Application | Select-Object -First 1).Source
$probeScript=Join-Path $PSScriptRoot 'primary-touch.mjs'
& $node --check $probeScript
if($LASTEXITCODE -ne 0){throw 'Touch witness syntax failed'}
if($Mode -eq 'Check'){
 Write-Output 'R81_PRIMARY_TOUCH_CHECK_OK: exact AVD/serial guard and local dependencies; no device started'
 return
}
$null=New-Item -ItemType Directory -Path $out
$clock=[Diagnostics.Stopwatch]::StartNew()
$owner=$null;$proof=$null;$failure=$null;$cleanup=$null;$touch=$null
try {
 $owner=Start-Day122OwnedProcess -EvidenceRoot $out -Executable $exe -Arguments $arguments -Config $config -Serial $serial -Rollback {
  param($process,$plan) StopOwned $process $plan
 }
 while($clock.Elapsed.TotalSeconds -lt 120){
  $state=State
  $attempt=@{at=[DateTimeOffset]::UtcNow.ToString('o');elapsed_ms=$clock.ElapsedMilliseconds;ports=$state.portOwners;serial=$state.serialLine;boot='NOT_OBSERVED'}
  if(($state.serialLine -join ' ') -match '^emulator-5556\s+device\s'){
   try {$attempt.boot=(Invoke-Day122BootstrapAdb $adb "-s $serial shell getprop sys.boot_completed").Trim()}catch{$attempt.boot_error=$_.Exception.Message}
  }
  $kids=@(Get-CimInstance Win32_Process -Filter "ParentProcessId=$($owner.pid)" | Where-Object {$_.ExecutablePath -eq $qemu})
  $attempt.qemu=@($kids | ForEach-Object {Get-Process -Id $_.ProcessId -ErrorAction SilentlyContinue | Select-Object Id,CPU,MainWindowTitle})
  [IO.File]::AppendAllText("$out/boot-poll.jsonl",($attempt|ConvertTo-Json -Depth 5 -Compress)+[Environment]::NewLine,[Text.UTF8Encoding]::new($false))
  if($attempt.boot -eq '1'){
   $api=(Invoke-Day122BootstrapAdb $adb "-s $serial shell getprop ro.build.version.sdk").Trim()
   $avd=(Invoke-Day122BootstrapAdb $adb "-s $serial emu avd name").Trim()
   Write-Day122BootstrapJson "$out/target-reply.json" @{api=$api;avd=$avd;avd_codes=@($avd.ToCharArray()|ForEach-Object {[int]$_});ports=$state.portOwners}
   if(-not (ConfirmTarget $api $avd)){throw 'Target reply does not identify API 35 and PawMate_API_35'}
   $proof=@{serial=$serial;api=$api;avd='PawMate_API_35';boot_completed='1';elapsed_ms=$clock.ElapsedMilliseconds}
   Write-Day122BootstrapJson "$out/boot-ready.json" $proof
   break
  }
  if(-not (Get-Process -Id $owner.pid -ErrorAction SilentlyContinue)){throw 'Emulator exited before readiness'}
  Start-Sleep -Seconds 2
 }
 if(-not $proof){throw 'Boot deadline before boot_completed'}
 $probeOutput=& $node $probeScript --probe $serial
 $probeExit=$LASTEXITCODE
 $touch=($probeOutput -join "`n")|ConvertFrom-Json
 Write-Day122BootstrapJson "$out/primary-touch.json" @{exit_code=$probeExit;serial=$serial;api=$proof.api;at=[DateTimeOffset]::UtcNow.ToString('o');result=$touch}
 if($probeExit -ne 0){throw "Primary touch probe failed: $($touch.status): $($touch.reason)"}
} catch {$failure=$_.ToString()} finally {
 try {
  if($owner){
   $plan=[IO.File]::ReadAllText("$out/bootstrap-intent.json")|ConvertFrom-Json
   $cleanup=StopOwned (Get-Process -Id $owner.pid -ErrorAction Stop) $plan
  }elseif([IO.File]::Exists("$out/bootstrap-failure.json")){
   $cleanup=([IO.File]::ReadAllText("$out/bootstrap-failure.json")|ConvertFrom-Json).cleanup
  }
  $after=State
  if($after.serialLine.Count -or $after.portOwners.Count -or (Get-Day122ConfigHash $config) -ne $configBefore){throw 'Post-cleanup drift'}
  if(($before.devices -match '(?m)^emulator-5554\s+device\s') -and ($after.devices -notmatch '(?m)^emulator-5554\s+device\s')){throw 'Other device no longer online'}
 }catch {$cleanup=@{decision='FAILED';reason=$_.ToString()}}
 Write-Day122BootstrapJson "$out/result.json" @{at=[DateTimeOffset]::UtcNow.ToString('o');boot=$proof;primary_failure=$failure;cleanup=$cleanup;case='PRIMARY_TOUCH_ADMISSION_ONLY';touch=$touch;app_install=$false;settings_written=$false;talkback_acceptance=$false}
}
if($failure -or $cleanup.decision -ne 'PASS'){throw "R81 failure: $failure; cleanup: $($cleanup.decision)"}
Write-Output "R81 primary touch: $($touch.status); owned cleanup passed"
