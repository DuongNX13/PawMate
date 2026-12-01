param([ValidateSet('Start','Setup','RestoreStop')][string]$Phase,
 [string]$EvidenceRoot='D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/closure-20261020-r4/device-canary')
$ErrorActionPreference='Stop'
$out=[IO.Path]::GetFullPath($EvidenceRoot)
$allowedRoots=@('D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/closure-20261020-r4/device-canary','D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/closure-20261021-r5','D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/closure-20261021-r8','D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/closure-20261021-r9','D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/closure-20261021-r10')
$allowedRoots+='D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/closure-20261022-r11'
$allowedRoots+='D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/closure-20261022-r12'
$allowedRoots+='D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/closure-20261022-r13'
$allowedRoots+='D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/closure-20261022-r14'
$allowedRoots+='D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/closure-20261022-r15'
$allowedRoots+='D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/closure-20261022-r16'
$allowedRoots+='D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/closure-20261023-r17'
$allowedRoots+='D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/closure-20261028-r18'
$allowedRoots+='D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/closure-20261028-r19'
$allowedRoots+='D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/closure-20261110-r26'
if(-not ($allowedRoots | Where-Object { [IO.Path]::GetFullPath($_) -eq $out })){throw 'Unapproved evidence/owner root'}
if(Test-Path -LiteralPath "$out/manifest.json"){throw 'Sealed run is immutable'}
if(($out -like '*closure-20261021-r9' -or $out -like '*closure-20261021-r10' -or $out -like '*closure-20261022-r11' -or $out -like '*closure-20261022-r12' -or $out -like '*closure-20261022-r13' -or $out -like '*closure-20261022-r14' -or $out -like '*closure-20261022-r15' -or $out -like '*closure-20261022-r16' -or $out -like '*closure-20261023-r17' -or $out -like '*closure-20261028-r18' -or $out -like '*closure-20261028-r19' -or $out -like '*closure-20261110-r26') -and $Phase -ne 'RestoreStop') {
 $authority=Get-Content -LiteralPath "$out/native-authority.json" -Raw -Encoding UTF8 | ConvertFrom-Json
 if(-not $authority.authorized -or $authority.max_boots -ne 1){throw 'Explicit bounded native authority required'}
 if(($out -like '*closure-20261021-r10' -or $out -like '*closure-20261022-r11' -or $out -like '*closure-20261022-r12' -or $out -like '*closure-20261022-r13' -or $out -like '*closure-20261022-r14' -or $out -like '*closure-20261022-r15' -or $out -like '*closure-20261022-r16' -or $out -like '*closure-20261023-r17' -or $out -like '*closure-20261028-r18' -or $out -like '*closure-20261028-r19' -or $out -like '*closure-20261110-r26') -and (Get-Date).ToUniversalTime() -ge ([DateTime]::Parse($authority.deadline).ToUniversalTime().AddMinutes(-10))){throw 'Cleanup reserve reached'}
}
$adb='C:/Users/duongnx/AppData/Local/Android/Sdk/platform-tools/adb.exe'
$exe='C:/Users/duongnx/AppData/Local/Android/Sdk/emulator/emulator.exe'
$serial='emulator-5556'
. "$PSScriptRoot/DeviceBootstrap.ps1"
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
 if(Get-NetTCPConnection -LocalPort 5556,5557,8554 -State Listen -ErrorAction SilentlyContinue){throw 'Port occupied'}
 if(Test-Path "$out/owner.json"){throw 'No boot retry'}
 $config='C:/Users/duongnx/.android/avd/PawMate_API_35.avd/config.ini'
 $arguments=@('-avd','PawMate_API_35','-port','5556','-read-only','-no-snapshot-load','-no-snapshot-save','-gpu','swiftshader_indirect','-no-audio','-no-window','-grpc','8554')
 # Hash/dependency validation occurs before spawn. Rollback is independent of
 # owner.json, so identity/serialization/write failure cannot bypass cleanup.
 $owner=Start-Day122OwnedProcess -EvidenceRoot $out -Executable $exe -Arguments $arguments -Config $config -Serial $serial -Rollback {
  param($created,$plan) Stop-Day122BootstrapEmulator -Process $created -Plan $plan -Adb $adb
 }
 Write-Output 'Owned API35 read-only canary start issued'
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
 # No accessibility/permission changes in this single entry diagnostic.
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
  $proof=Stop-Day122BootstrapEmulator -Process $process -Plan $plan -Adb $adb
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
 $null=Adb @('emu','kill');$null=$process.WaitForExit(15000)
 $clock=[Diagnostics.Stopwatch]::StartNew()
 do {
  $devices=& $adb devices -l
  if($LASTEXITCODE -ne 0){throw 'ADB inventory failed'}
  $present=($devices -join "`n") -match '(?m)^emulator-5556\s'
  if(-not $present){break};Start-Sleep -Milliseconds 200
 }while($clock.Elapsed.TotalSeconds -lt 15)
 if($present -or (Get-Process -Id $owner.pid -ErrorAction SilentlyContinue)){throw 'Owned process/serial remains'}
 if(Get-NetTCPConnection -LocalPort 5556,5557,8554 -State Listen -ErrorAction SilentlyContinue){throw 'Port remains'}
 if((Get-Day122ConfigHash $owner.config) -ne $owner.config_hash){throw 'AVD config drift'}
 Save 'cleanup' @{decision='PASS';settings_restored_readback=$true;owner_pid_absent=$true;serial_absent=$true;ports_absent=$true;avd_config_unchanged=$true;shared_adb_retained=$true;at=(Get-Date).ToUniversalTime().ToString('o')}
 Write-Output 'Restore/readback and owned-emulator cleanup verified'
}
