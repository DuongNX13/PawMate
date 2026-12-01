param([ValidateSet('Start','Probe','Resize','Stress','RestoreStop','VerifyStopped')][string]$Phase,[string]$Viewport='390x844')
$ErrorActionPreference='Stop'
$out='D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/host-20261020-r2'
$adb='C:/Users/duongnx/AppData/Local/Android/Sdk/platform-tools/adb.exe'
$exe='C:/Users/duongnx/AppData/Local/Android/Sdk/emulator/emulator.exe'
$serial='emulator-5556'
function Save($name,$obj){$p="$out/$name.json";if(Test-Path -LiteralPath $p){throw 'Immutable receipt exists'};[IO.File]::WriteAllText($p,($obj|ConvertTo-Json -Depth 12),[Text.UTF8Encoding]::new($false))}
function Adb([string[]]$a){$r=& $adb -s $serial @a 2>&1;if($LASTEXITCODE -ne 0){throw "ADB failed: $a / $r"};return ($r -join "`n").Trim()}
if($Phase -eq 'Start'){
 if(Test-Path "$out/owner.json"){throw 'Owner exists; no reboot retry'}
 $devices=& $adb devices -l
 if($LASTEXITCODE -ne 0 -or $devices -match '^emulator-5556\s'){throw 'Serial occupied'}
 if(Get-NetTCPConnection -LocalPort 5556,5557 -State Listen -ErrorAction SilentlyContinue){throw 'Port occupied'}
 $config='C:/Users/duongnx/.android/avd/PawMate_API_35.avd/config.ini'
 $args=@('-avd','PawMate_API_35','-port','5556','-read-only','-no-snapshot-load','-no-snapshot-save','-gpu','swiftshader_indirect','-no-audio','-no-window')
 $p=Start-Process -FilePath $exe -ArgumentList $args -WindowStyle Hidden -PassThru -RedirectStandardOutput "$out/emulator.stdout.log" -RedirectStandardError "$out/emulator.stderr.log"
 Save 'owner' @{pid=$p.Id;start_time=$p.StartTime.ToUniversalTime().ToString('o');serial=$serial;args=$args;executable=$exe;config=$config;config_hash=(Get-FileHash $config -Algorithm SHA256).Hash.ToLower()}
 Write-Output 'Owned read-only API35 starting'
}
if($Phase -eq 'Probe'){
 $clock=[Diagnostics.Stopwatch]::StartNew();$boot=''
 while($clock.Elapsed.TotalSeconds -lt 120){
  $boot=& $adb -s $serial shell getprop sys.boot_completed 2>$null
  if($LASTEXITCODE -eq 0 -and "$boot".Trim() -eq '1'){break}
  Start-Sleep -Milliseconds 1000
 }
 if("$boot".Trim() -ne '1'){throw 'Boot deadline exceeded'}
 $api=Adb @('shell','getprop','ro.build.version.sdk');if($api -ne '35'){throw 'Wrong API'}
 $snap=@{at=(Get-Date).ToString('o');api=$api;serial=$serial;wm_size=(Adb @('shell','wm','size'));wm_density=(Adb @('shell','wm','density'));settings=@()}
 foreach($entry in @(@('system','font_scale'),@('secure','accessibility_enabled'),@('secure','enabled_accessibility_services'),@('secure','touch_exploration_enabled'),@('secure','location_mode'))){
  $snap.settings+=@{space=$entry[0];key=$entry[1];value=(Adb @('shell','settings','get',$entry[0],$entry[1]))}
 }
 Save 'device-before' $snap
 Write-Output 'API35 boot and original settings verified'
}
if($Phase -eq 'Resize'){
 if($Viewport -notin @('360x800','390x844','430x932')){throw 'Viewport not allowlisted'}
 $wh=$Viewport.Split('x');$w=3*[int]$wh[0];$h=3*[int]$wh[1]
 $null=Adb @('shell','wm','density','480');$null=Adb @('shell','wm','size',"${w}x${h}")
 $size=Adb @('shell','wm','size');$density=Adb @('shell','wm','density')
 if($size -notmatch "${w}x${h}" -or $density -notmatch '480'){throw 'Resize mismatch'}
 Save "resize-$Viewport" @{size=$size;density=$density;at=(Get-Date).ToString('o')}
}
if($Phase -eq 'Stress'){
 if($Viewport -notin @('320x568','360x800')){throw 'Stress viewport not allowlisted'}
 $wh=$Viewport.Split('x');$w=3*[int]$wh[0];$h=3*[int]$wh[1]
 $null=Adb @('shell','wm','density','480');$null=Adb @('shell','wm','size',"${w}x${h}")
 $null=Adb @('shell','settings','put','system','font_scale','2.0')
 $size=Adb @('shell','wm','size');$scale=Adb @('shell','settings','get','system','font_scale')
 if($size -notmatch "${w}x${h}" -or [double]$scale -ne 2){throw 'Stress setup mismatch'}
 Save "stress-$Viewport" @{size=$size;font_scale=$scale;at=(Get-Date).ToString('o')}
}
if($Phase -eq 'RestoreStop'){
 $owner=Get-Content "$out/owner.json" -Raw|ConvertFrom-Json
 $p=Get-Process -Id $owner.pid -ErrorAction SilentlyContinue
 if(-not $p -or $p.StartTime.ToUniversalTime().ToString('o') -ne $owner.start_time){throw 'Owner missing/mismatch; do not kill'}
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
 $devices=& $adb devices -l
 if($devices -match '^emulator-5556\s'){throw 'Serial remains'}
 if((Get-FileHash $owner.config -Algorithm SHA256).Hash.ToLower() -ne $owner.config_hash){throw 'Config drift'}
 Save 'cleanup' @{decision='PASS';owner_pid_absent=(-not(Get-Process -Id $owner.pid -ErrorAction SilentlyContinue));serial_absent=$true;avd_config_unchanged=$true;read_only_no_snapshot=$true;shared_adb_retained=$true;at=(Get-Date).ToString('o')}
}
if($Phase -eq 'VerifyStopped'){
 $owner=Get-Content "$out/owner.json" -Raw|ConvertFrom-Json
 $restored=Get-Content "$out/restore.json" -Raw|ConvertFrom-Json
 if($restored.decision -ne 'PASS'){throw 'No verified restore; cannot infer cleanup'}
 $watch=[Diagnostics.Stopwatch]::StartNew()
 do {
  $devices=& $adb devices -l
  if($LASTEXITCODE -ne 0){throw 'ADB inventory failed'}
  $present=([string]($devices -join "`n")) -match '(?m)^emulator-5556\s'
  if(-not $present){break}
  Start-Sleep -Milliseconds 200
 }while($watch.Elapsed.TotalSeconds -lt 15)
 if($present){throw 'Serial still present after bounded read-only observation'}
 if(Get-Process -Id $owner.pid -ErrorAction SilentlyContinue){throw 'Owner PID still present; do not kill'}
 if(Get-NetTCPConnection -LocalPort 5556,5557 -State Listen -ErrorAction SilentlyContinue){throw 'Owned ports still listening'}
 if((Get-FileHash $owner.config -Algorithm SHA256).Hash.ToLower() -ne $owner.config_hash){throw 'Config drift'}
 Save 'cleanup' @{decision='PASS';owner_pid_absent=$true;serial_absent=$true;owned_ports_absent=$true;avd_config_unchanged=$true;settings_restored_readback=$true;shared_adb_retained=$true;correction='Read-only verification after asynchronous ADB serial disappearance; no second kill or reboot';at=(Get-Date).ToString('o')}
}
