param([ValidateSet('Start','ProbeStress','RestoreStop')][string]$Phase)
$ErrorActionPreference='Stop'
$out='D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/onboarding-20261020-r3'
$adb='C:/Users/duongnx/AppData/Local/Android/Sdk/platform-tools/adb.exe'
$exe='C:/Users/duongnx/AppData/Local/Android/Sdk/emulator/emulator.exe'
$serial='emulator-5556'
function Save($name,$obj){$p="$out/$name.json";if(Test-Path -LiteralPath $p){throw 'Immutable receipt exists'};[IO.File]::WriteAllText($p,($obj|ConvertTo-Json -Depth 12),[Text.UTF8Encoding]::new($false))}
function Adb([string[]]$a){$r=& $adb -s $serial @a 2>&1;if($LASTEXITCODE -ne 0){throw "ADB failed: $a / $r"};return ($r -join "`n").Trim()}
if($Phase -eq 'Start'){
 if(-not(Test-Path "$out/baseline.json") -or -not(Test-Path "$out/local-validation.json")){throw 'Baseline and local gate required'}
 if(Test-Path "$out/owner.json"){throw 'No boot retry'}
 $devices=& $adb devices -l
 if($LASTEXITCODE -ne 0 -or (($devices -join "`n") -match '(?m)^emulator-5556\s')){throw 'Serial occupied'}
 if(Get-NetTCPConnection -LocalPort 5556,5557 -State Listen -ErrorAction SilentlyContinue){throw 'Port occupied'}
 $config='C:/Users/duongnx/.android/avd/PawMate_API_35.avd/config.ini'
 $args=@('-avd','PawMate_API_35','-port','5556','-read-only','-no-snapshot-load','-no-snapshot-save','-gpu','swiftshader_indirect','-no-audio','-no-window')
 $p=Start-Process -FilePath $exe -ArgumentList $args -WindowStyle Hidden -PassThru -RedirectStandardOutput "$out/emulator.stdout.log" -RedirectStandardError "$out/emulator.stderr.log"
 Save 'owner' @{pid=$p.Id;start_time=$p.StartTime.ToUniversalTime().ToString('o');serial=$serial;args=$args;executable=$exe;config=$config;config_hash=(Get-FileHash $config -Algorithm SHA256).Hash.ToLower()}
 Write-Output 'Owned read-only API35 start issued'
}
if($Phase -eq 'ProbeStress'){
 $clock=[Diagnostics.Stopwatch]::StartNew();$boot=''
 while($clock.Elapsed.TotalSeconds -lt 120){
  $boot=& $adb -s $serial shell getprop sys.boot_completed 2>$null
  if($LASTEXITCODE -eq 0 -and "$boot".Trim() -eq '1'){break}
  Start-Sleep -Milliseconds 1000
 }
 if("$boot".Trim() -ne '1'){throw 'Boot deadline'}
 if((Adb @('shell','getprop','ro.build.version.sdk')) -ne '35'){throw 'Wrong API'}
 $snap=@{at=(Get-Date).ToString('o');serial=$serial;wm_size=(Adb @('shell','wm','size'));wm_density=(Adb @('shell','wm','density'));settings=@()}
 foreach($e in @(@('system','font_scale'),@('secure','accessibility_enabled'),@('secure','enabled_accessibility_services'),@('secure','touch_exploration_enabled'),@('secure','location_mode'))){$snap.settings+=@{space=$e[0];key=$e[1];value=(Adb @('shell','settings','get',$e[0],$e[1]))}}
 Save 'device-before' $snap
 $null=Adb @('shell','wm','density','480');$null=Adb @('shell','wm','size','960x1704');$null=Adb @('shell','settings','put','system','font_scale','2.0')
 $size=Adb @('shell','wm','size');$scale=Adb @('shell','settings','get','system','font_scale')
 if($size -notmatch '960x1704' -or [double]$scale -ne 2){throw 'Stress setup mismatch'}
 Save 'stress-setup' @{size=$size;density=(Adb @('shell','wm','density'));font_scale=$scale;api=35;serial=$serial;at=(Get-Date).ToString('o')}
 Write-Output 'Native 320x568 font2 verified'
}
if($Phase -eq 'RestoreStop'){
 $owner=Get-Content "$out/owner.json" -Raw|ConvertFrom-Json
 $p=Get-Process -Id $owner.pid -ErrorAction SilentlyContinue
 # PowerShell 7.5 parses ISO JSON timestamps into DateTime. Compare exact UTC
 # ticks, not its locale-dependent string rendering; never relax PID identity.
 $expectedStart=if($owner.start_time -is [DateTime]){$owner.start_time.ToUniversalTime()}else{[DateTime]::Parse($owner.start_time,[Globalization.CultureInfo]::InvariantCulture,[Globalization.DateTimeStyles]::RoundtripKind).ToUniversalTime()}
 if(-not $p -or $p.StartTime.ToUniversalTime().Ticks -ne $expectedStart.Ticks){throw 'Owner mismatch; no kill'}
 $process=Get-CimInstance Win32_Process -Filter "ProcessId=$($owner.pid)"
 if(-not $process -or [IO.Path]::GetFullPath($process.ExecutablePath) -ne [IO.Path]::GetFullPath($owner.executable) -or $process.CommandLine -notmatch 'PawMate_API_35' -or $process.CommandLine -notmatch '5556'){throw 'Owner executable/command mismatch'}
 Save 'owner-cleanup-verification' @{pid=$owner.pid;expected_start_utc=$expectedStart.ToString('o');live_start_utc=$p.StartTime.ToUniversalTime().ToString('o');executable=$process.ExecutablePath;command_line=$process.CommandLine;serial=$serial;at=(Get-Date).ToString('o')}
 $snap=Get-Content "$out/device-before.json" -Raw|ConvertFrom-Json
 foreach($s in $snap.settings){
  if($s.value -eq 'null'){$null=Adb @('shell','settings','delete',$s.space,$s.key)}else{$null=Adb @('shell','settings','put',$s.space,$s.key,$s.value)}
  if((Adb @('shell','settings','get',$s.space,$s.key)) -ne $s.value){throw "Restore mismatch $($s.key)"}
 }
 $size='reset';$density='reset'
 if($snap.wm_size -match 'Override size: (\d+x\d+)'){$size=$Matches[1]}
 if($snap.wm_density -match 'Override density: (\d+)'){$density=$Matches[1]}
 $null=Adb @('shell','wm','size',$size);$null=Adb @('shell','wm','density',$density)
 if((Adb @('shell','wm','size')) -ne $snap.wm_size -or (Adb @('shell','wm','density')) -ne $snap.wm_density){throw 'Display restore mismatch'}
 Save 'restore' @{decision='PASS';settings=$snap.settings;display_matches=$true;at=(Get-Date).ToString('o')}
 $null=Adb @('emu','kill');$null=$p.WaitForExit(15000)
 $clock=[Diagnostics.Stopwatch]::StartNew()
 do{$d=& $adb devices -l;if($LASTEXITCODE -ne 0){throw 'Inventory failure'};$present=($d -join "`n") -match '(?m)^emulator-5556\s';if(-not $present){break};Start-Sleep -Milliseconds 200}while($clock.Elapsed.TotalSeconds -lt 15)
 if($present -or (Get-Process -Id $owner.pid -ErrorAction SilentlyContinue)){throw 'Owner/serial remains'}
 if(Get-NetTCPConnection -LocalPort 5556,5557 -State Listen -ErrorAction SilentlyContinue){throw 'Port remains'}
 if((Get-FileHash $owner.config -Algorithm SHA256).Hash.ToLower() -ne $owner.config_hash){throw 'AVD config drift'}
 Save 'cleanup' @{decision='PASS';settings_restored_readback=$true;owner_pid_absent=$true;serial_absent=$true;ports_absent=$true;avd_config_unchanged=$true;shared_adb_retained=$true;at=(Get-Date).ToString('o')}
 Write-Output 'Restore and owned-process cleanup verified'
}
