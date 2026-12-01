param([ValidateSet('Start','Setup','RestoreStop')][string]$Phase,
 [Parameter(Mandatory)][string]$EvidenceRoot)
$ErrorActionPreference='Stop'
if($PSVersionTable.PSEdition -ne 'Desktop'){throw 'Windows PowerShell 5.1 is required for owner timestamp readback'}
$out=[IO.Path]::GetFullPath($EvidenceRoot)
$expected=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../../../output-evidence/ui-v033-v034-runtime/day-122/closure-20261118-r74-hybrid-home'))
$probeRoot=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../../../output-evidence/ui-v033-v034-runtime/day-122/closure-20261118-r75-readiness'))
$readinessOnly=$out -eq $probeRoot
if($out -ne $expected -and -not $readinessOnly){throw 'Unexpected evidence root'}
if(Test-Path -LiteralPath "$out/manifest.json"){throw 'Sealed run is immutable'}
if($Phase -ne 'RestoreStop') {
 $authority=Get-Content -LiteralPath "$out/native-authority.json" -Raw -Encoding UTF8 | ConvertFrom-Json
 if($authority.max_boots -ne 1 -or $authority.journey -ne 'TB-HOME-PET' -or $authority.serial -ne 'emulator-5556'){throw 'Bounded device session required'}
 if($readinessOnly){
  if($authority.operator_ready -or -not $authority.readiness_only -or $authority.run -ne 'closure-r75-passive-readiness'){throw 'Invalid R75 readiness authority'}
 }elseif(-not $authority.operator_ready -or $authority.readiness_only -or $authority.run -ne 'closure-r74-home-pet'){throw 'Bounded R74 operator session required'}
 if([DateTimeOffset]::UtcNow -ge [DateTimeOffset]$authority.deadline){throw 'Run deadline reached'}
}
$adb='C:/Users/duongnx/AppData/Local/Android/Sdk/platform-tools/adb.exe'
$exe='C:/Users/duongnx/AppData/Local/Android/Sdk/emulator/emulator.exe'
$serial='emulator-5556'
. "$PSScriptRoot/DeviceBootstrap.ps1"
$sdk=Split-Path -Parent (Split-Path -Parent $exe)
$qemu=[IO.Path]::GetFullPath("$sdk/emulator/qemu/windows-x86_64/qemu-system-x86_64.exe")
$crashpad=[IO.Path]::GetFullPath("$sdk/emulator/crashpad_handler.exe")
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
function Save($name,$obj) {
 $file="$out/$name.json"
 if(Test-Path -LiteralPath $file){throw 'Immutable receipt exists'}
 [IO.File]::WriteAllText($file,($obj|ConvertTo-Json -Depth 12),[Text.UTF8Encoding]::new($false))
}
function Adb([string[]]$a) {
 $result=& $adb -s $serial @a 2>&1
 if($LASTEXITCODE -ne 0){throw "ADB failed: $a / $result"}
 return ($result -join "`n").Trim()
}
if($Phase -eq 'Start') {
 if(-not(Test-Path "$out/apk.json")){throw 'Pinned QA build required'}
 $devices=& $adb devices -l
 if($LASTEXITCODE -ne 0 -or (($devices -join "`n") -match '(?m)^emulator-5556\s')){throw 'Serial occupied'}
 # This operator/ADB-screenrecord lane never enables the optional gRPC control
 # endpoint; its occupied default port can belong to another emulator.
 if(Get-NetTCPConnection -LocalPort 5556,5557 -State Listen -ErrorAction SilentlyContinue){throw 'Owned serial port occupied'}
 if(Test-Path "$out/owner.json"){throw 'No boot retry'}
 $config='C:/Users/duongnx/.android/avd/PawMate_API_35.avd/config.ini'
 $arguments=@('-avd','PawMate_API_35','-port','5556','-read-only','-no-snapshot-load','-no-snapshot-save','-gpu','swiftshader_indirect','-no-audio','-crash-report-mode','never')
 # Hash/dependency validation occurs before spawn. Rollback is independent of
 # owner.json, so identity/serialization/write failure cannot bypass cleanup.
 $owner=Start-Day122OwnedProcess -EvidenceRoot $out -Executable $exe -Arguments $arguments -Config $config -Serial $serial -Rollback {
  param($created,$plan) StopOwned $created $plan
 }
 Write-Output 'Owned API35 native-window boot started; wait before gestures'
}
if($Phase -eq 'Setup') {
 $clock=[Diagnostics.Stopwatch]::StartNew();$boot=''
 while($clock.Elapsed.TotalSeconds -lt 120) {
  # Windows PowerShell 5 promotes native stderr to a terminating exception
  # under Stop even during the expected bounded offline->online boot phase.
  $probe=New-Object Diagnostics.Process
  $probe.StartInfo.FileName=$adb
  $probe.StartInfo.Arguments="-s $serial shell getprop sys.boot_completed"
  $probe.StartInfo.UseShellExecute=$false
  $probe.StartInfo.CreateNoWindow=$true
  $probe.StartInfo.RedirectStandardOutput=$true
  $probe.StartInfo.RedirectStandardError=$true
  $null=$probe.Start()
  if(-not $probe.WaitForExit(10000)){throw 'ADB boot probe deadline'}
  $boot=$probe.StandardOutput.ReadToEnd();$bootError=$probe.StandardError.ReadToEnd()
  if($probe.ExitCode -eq 0 -and "$boot".Trim() -eq '1'){$probe.Dispose();break}
  $probe.Dispose()
  Start-Sleep -Milliseconds 1000
 }
 if("$boot".Trim() -ne '1'){throw 'Boot deadline'}
 if((Adb @('shell','getprop','ro.build.version.sdk')) -ne '35'){throw 'Wrong API'}
 $snapshot=@{at=(Get-Date).ToUniversalTime().ToString('o');serial=$serial;wm_size=(Adb @('shell','wm','size'));wm_density=(Adb @('shell','wm','density'));settings=@()}
 foreach($item in @(@('system','font_scale'),@('secure','accessibility_enabled'),@('secure','enabled_accessibility_services'),@('secure','touch_exploration_enabled'),@('secure','location_mode'))) {
  $snapshot.settings+=@{space=$item[0];key=$item[1];value=(Adb @('shell','settings','get',$item[0],$item[1]))}
 }
 Save 'device-before' $snapshot
 $null=Adb @('shell','wm','density','480');$null=Adb @('shell','wm','size','1080x2400')
 $null=Adb @('shell','settings','put','system','font_scale','1.0')
 # TalkBack settings are changed later by the native runner.
 Save 'setup' @{serial=$serial;api=35;size=(Adb @('shell','wm','size'));density=(Adb @('shell','wm','density'));font_scale=(Adb @('shell','settings','get','system','font_scale'));at=(Get-Date).ToUniversalTime().ToString('o')}
 Write-Output 'Canary 360x800 native metrics prepared'
}
if($Phase -eq 'RestoreStop') {
 $owner=Get-Content "$out/owner.json" -Raw|ConvertFrom-Json
 $process=Get-Process -Id $owner.pid -ErrorAction SilentlyContinue
 $start=if($owner.start_time -is [DateTime]){$owner.start_time.ToUniversalTime()}else{[DateTime]::Parse($owner.start_time,[Globalization.CultureInfo]::InvariantCulture,[Globalization.DateTimeStyles]::RoundtripKind).ToUniversalTime()}
 if(-not $process -or $process.StartTime.ToUniversalTime().Ticks -ne $start.Ticks){throw 'Owner mismatch; no kill'}
 $live=Get-CimInstance Win32_Process -Filter "ProcessId=$($owner.pid)"
 if(-not $live -or [IO.Path]::GetFullPath($live.ExecutablePath) -ne [IO.Path]::GetFullPath($owner.executable) -or $live.CommandLine -notmatch 'PawMate_API_35' -or $live.CommandLine -notmatch '5556'){throw 'Owner command/executable mismatch'}
 Save 'owner-cleanup-verification' @{pid=$owner.pid;start_time=$start.ToString('o');executable=$live.ExecutablePath;command_line=$live.CommandLine;serial=$serial}
 if(-not [IO.File]::Exists("$out/device-before.json")) {
  # Setup records this snapshot before any settings mutation. A boot/Setup
  # failure before it exists still needs owned-resource cleanup, not fake restore.
  $plan=[IO.File]::ReadAllText("$out/bootstrap-intent.json")|ConvertFrom-Json
  $proof=StopOwned $process $plan
  Save 'cleanup' @{decision='PASS_OWNED_RESOURCE_CLEANUP_ONLY';proof=$proof;settings_restore='NOT_APPLICABLE_NO_SETUP_SNAPSHOT_NO_LANE_SETTINGS_WRITES';at=(Get-Date).ToUniversalTime().ToString('o')}
  Write-Output 'Bootstrap-only cleanup verified; settings restoration not claimed'
  return
 }
 $snapshot=Get-Content "$out/device-before.json" -Raw|ConvertFrom-Json
 foreach($setting in $snapshot.settings) {
  if($setting.value -eq 'null'){$null=Adb @('shell','settings','delete',$setting.space,$setting.key)}else{$null=Adb @('shell','settings','put',$setting.space,$setting.key,$setting.value)}
  if((Adb @('shell','settings','get',$setting.space,$setting.key)) -ne $setting.value){throw "Restore mismatch $($setting.key)"}
 }
 $size='reset';$density='reset'
 if($snapshot.wm_size -match 'Override size: (\d+x\d+)'){$size=$Matches[1]}
 if($snapshot.wm_density -match 'Override density: (\d+)'){$density=$Matches[1]}
 $null=Adb @('shell','wm','size',$size);$null=Adb @('shell','wm','density',$density)
 if((Adb @('shell','wm','size')) -ne $snapshot.wm_size -or (Adb @('shell','wm','density')) -ne $snapshot.wm_density){throw 'Display restore mismatch'}
 Save 'restore' @{decision='PASS';settings=$snapshot.settings;display_matches=$true;at=(Get-Date).ToUniversalTime().ToString('o')}
 $plan=[IO.File]::ReadAllText("$out/bootstrap-intent.json")|ConvertFrom-Json
 $proof=Stop-Day122BootstrapEmulator -Process $process -Plan $plan -Adb $adb
 $clock=[Diagnostics.Stopwatch]::StartNew()
 do {
  $devices=& $adb devices -l
  if($LASTEXITCODE -ne 0){throw 'ADB inventory failed'}
  $present=($devices -join "`n") -match '(?m)^emulator-5556\s'
  if(-not $present){break};Start-Sleep -Milliseconds 200
 }while($clock.Elapsed.TotalSeconds -lt 15)
 if($present -or (Get-Process -Id $owner.pid -ErrorAction SilentlyContinue)){throw 'Owned process/serial remains'}
 if(Get-NetTCPConnection -LocalPort 5556,5557 -State Listen -ErrorAction SilentlyContinue){throw 'Owned serial port remains'}
 if((Get-Day122ConfigHash $owner.config) -ne $owner.config_hash){throw 'AVD config drift'}
 Save 'cleanup' @{decision='PASS';settings_restored_readback=$true;owner_pid_absent=$true;serial_absent=$true;ports_absent=$true;avd_config_unchanged=$true;shared_adb_retained=$true;at=(Get-Date).ToUniversalTime().ToString('o')}
 Write-Output 'Restore/readback and owned-emulator cleanup verified'
}
