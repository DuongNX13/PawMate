param([Parameter(Mandatory=$true)][ValidateSet('Start','Probe','Smoke','Resize','Restore','Stop')][string]$Phase,[ValidatePattern('^[a-z0-9-]*$')][string]$Attempt='',[ValidateSet('320x568','360x800','390x844','430x932')][string]$Viewport='390x844')
$ErrorActionPreference='Stop'
$root='D:/My Playground/PawMate'
$out=Join-Path $root 'output-evidence/ui-v033-v034-runtime/day-122/run-20261020-r1'
$adb='C:/Users/duongnx/AppData/Local/Android/Sdk/platform-tools/adb.exe'
$emulator='C:/Users/duongnx/AppData/Local/Android/Sdk/emulator/emulator.exe'
$serial='emulator-5556'
$utf8=[Text.UTF8Encoding]::new($false)
function Save($Name,$Value){
 $p=Join-Path $out $Name
 if(Test-Path -LiteralPath $p){throw "Immutable artifact exists: $p"}
 [IO.File]::WriteAllText($p,($Value|ConvertTo-Json -Depth 18),$utf8)
}
function Adb($Name,[string[]]$Arguments,[int]$Timeout=15000){
 if($Attempt){$Name="$Attempt-$Name"}
 $stdout=Join-Path $out "$Name.stdout.log"; $stderr=Join-Path $out "$Name.stderr.log"
 if((Test-Path -LiteralPath $stdout) -or (Test-Path -LiteralPath $stderr)){throw "Receipt exists: $Name"}
 $started=Get-Date
 $p=[Diagnostics.Process]::new()
 $p.StartInfo.FileName=$adb
 $p.StartInfo.Arguments=(@('-s',$serial)+$Arguments) -join ' '
 $p.StartInfo.UseShellExecute=$false
 $p.StartInfo.CreateNoWindow=$true
 $p.StartInfo.RedirectStandardOutput=$true
 $p.StartInfo.RedirectStandardError=$true
 if(-not $p.Start()){throw 'ADB start failed'}
 $outRead=$p.StandardOutput.ReadToEndAsync()
 $errRead=$p.StandardError.ReadToEndAsync()
 $identity=$p.StartTime
 if(-not $p.WaitForExit($Timeout)){
  if(-not $p.HasExited -and $p.StartTime -eq $identity){$p.Kill();$p.WaitForExit()}
  Save "$Name.result.json" @{exit_code=-1;timeout=$true;command=$Arguments;started_at=$started.ToString('o')}
  throw "Bounded adb timeout: $Name"
 }
 $p.WaitForExit()
 [IO.File]::WriteAllText($stdout,$outRead.GetAwaiter().GetResult(),$utf8)
 [IO.File]::WriteAllText($stderr,$errRead.GetAwaiter().GetResult(),$utf8)
 Save "$Name.result.json" @{exit_code=$p.ExitCode;command=@($adb,'-s',$serial)+$Arguments;started_at=$started.ToString('o');ended_at=(Get-Date).ToString('o')}
 if($p.ExitCode -ne 0){throw "ADB nonzero $Name : $($p.ExitCode)"}
 return [IO.File]::ReadAllText($stdout)
}
if(-not(Test-Path -LiteralPath (Join-Path $out 'baseline.json'))){throw 'Baseline required'}
if($Phase -eq 'Start'){
 if(Test-Path -LiteralPath (Join-Path $out 'emulator-owner.json')){throw 'Owner exists; inspect, do not retry boot'}
 $devices=& $adb devices -l
 if($LASTEXITCODE -ne 0 -or ($devices -match '^emulator-5556\s')){throw 'Serial unavailable'}
 if(Get-NetTCPConnection -LocalPort 5556,5557 -State Listen -ErrorAction SilentlyContinue){throw 'Port occupied'}
 $config='C:/Users/duongnx/.android/avd/PawMate_API_35.avd/config.ini'
 $args=@('-avd','PawMate_API_35','-port','5556','-read-only','-no-snapshot-load','-no-snapshot-save','-gpu','swiftshader_indirect','-no-audio','-no-window')
 $p=Start-Process -FilePath $emulator -ArgumentList $args -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $out 'emulator.stdout.log') -RedirectStandardError (Join-Path $out 'emulator.stderr.log')
 Save 'emulator-owner.json' @{pid=$p.Id;start_time=$p.StartTime.ToUniversalTime().ToString('o');executable=$emulator;serial=$serial;args=$args;config=$config;config_hash=(Get-FileHash -LiteralPath $config -Algorithm SHA256).Hash.ToLower();persistent_userdata_writes=$false}
 Write-Output 'STARTED: poll Probe separately; no boot claim yet'
}
if($Phase -eq 'Probe'){
 $boot=Adb 'boot-state' @('shell','getprop','sys.boot_completed')
 if($boot.Trim() -ne '1'){throw 'Boot not complete; retained first probe'}
 $metadata=Adb 'metadata' @('shell','getprop','ro.build.version.sdk')
 if($metadata.Trim() -ne '35'){throw 'Expected API35'}
 $snapshot=Adb 'settings-before' @('shell','settings','list','secure')
 $system=Adb 'system-before' @('shell','settings','list','system')
 $global=Adb 'global-before' @('shell','settings','list','global')
 $location=Adb 'location-before' @('shell','dumpsys','location')
 $accessibility=Adb 'accessibility-before' @('shell','dumpsys','accessibility')
 $talkback=Adb 'talkback-package' @('shell','dumpsys','package','com.google.android.marvin.talkback')
 $size=Adb 'wm-size-before' @('shell','wm','size')
 $density=Adb 'wm-density-before' @('shell','wm','density')
 Save 'preflight.json' @{api=35;serial=$serial;boot=$boot.Trim();talkback_installed=($talkback -match 'versionName=');settings_snapshot=$true;wm_size=$size;wm_density=$density}
 Write-Output 'API35 PREFLIGHT COLLECTED'
}
if($Phase -eq 'Smoke'){
 $apk=Join-Path $root 'output-evidence/ui-v033-v034-runtime/day-121/closure-20261020-r2/production-debug.apk'
 $baseline=Get-Content (Join-Path $out 'baseline.json') -Raw|ConvertFrom-Json
 if((Get-FileHash -LiteralPath $apk -Algorithm SHA256).Hash.ToLower() -ne $baseline.immutable_apk.sha256){throw 'APK drift'}
 $installed=Adb 'install-production' @('install','-r',('"'+$apk+'"')) 120000
 if($installed -notmatch 'Success'){throw 'Install not confirmed'}
 $package=Adb 'production-package' @('shell','dumpsys','package','com.pawmate.pawmate_mobile')
 $remote=Adb 'production-path' @('shell','pm','path','com.pawmate.pawmate_mobile')
 $path=($remote.Trim() -replace '^package:','')
 if($path -notmatch '^/data/app/.+/base.apk$'){throw 'Unexpected installed path'}
 $hash=Adb 'installed-sha256' @('shell','sha256sum',$path)
 if($hash -notmatch $baseline.immutable_apk.sha256){throw 'Installed hash mismatch'}
 $null=Adb 'force-stop-production' @('shell','am','force-stop','com.pawmate.pawmate_mobile')
 $launch=Adb 'launch-production' @('shell','am','start','-W','-n','com.pawmate.pawmate_mobile/.MainActivity') 30000
 $pidText=Adb 'production-pid' @('shell','pidof','com.pawmate.pawmate_mobile')
 if(-not $pidText.Trim()){throw 'No app process'}
 $null=Adb 'production-screenshot-device' @('shell','screencap','-p','/sdcard/day122-production.png')
 $null=Adb 'production-screenshot-pull' @('pull','/sdcard/day122-production.png',('"'+(Join-Path $out 'production-cold-launch.png')+'"'))
 $log=Adb 'production-logcat' @('logcat','-d','-t','1200','-v','threadtime')
 Save 'production-smoke-observation.json' @{installed_hash_matches=$true;pid=$pidText.Trim();launch=$launch;fatal_candidates=@($log -split "`n"|Where-Object{$_ -match 'FATAL EXCEPTION|ANR in|Fatal signal|E/flutter'});verdict='REVIEW_REQUIRED';native_ui_assertions='Screenshot, activity stability and PID-correlated errors require review'}
 Write-Output 'PRODUCTION INSTALLED/LAUNCHED: review screenshot and log; not blanket PASS'
}
if($Phase -eq 'Stop'){
 $owner=Get-Content (Join-Path $out 'emulator-owner.json') -Raw|ConvertFrom-Json
 $p=Get-Process -Id $owner.pid -ErrorAction SilentlyContinue
 if(-not $p -or $p.StartTime.ToUniversalTime().ToString('o') -ne $owner.start_time){throw 'Owner mismatch; no kill'}
 $null=Adb 'stop-owned-emulator' @('emu','kill')
 $p.WaitForExit(15000)|Out-Null
 $devices=& $adb devices -l
 if($devices -match '^emulator-5556\s'){throw 'Owned serial remains'}
 $same=(Get-FileHash -LiteralPath $owner.config -Algorithm SHA256).Hash.ToLower() -eq $owner.config_hash
 if(-not $same){throw 'AVD config drift'}
 Save 'cleanup-observation.json' @{serial_absent=$true;avd_config_unchanged=$same;no_persistent_userdata='read-only overlay discarded';shared_adb_server_retained=$true;at=(Get-Date).ToString('o')}
 Write-Output 'OWNED EMULATOR STOPPED'
}
if($Phase -eq 'Resize'){
 if(-not(Test-Path -LiteralPath (Join-Path $out 'preflight.json'))){throw 'Snapshot required'}
 $wh=$Viewport.Split('x');$w=[int]$wh[0]*3;$h=[int]$wh[1]*3
 $null=Adb "resize-$Viewport-density" @('shell','wm','density','480')
 $null=Adb "resize-$Viewport-size" @('shell','wm','size',"${w}x${h}")
 $size=Adb "resize-$Viewport-size-readback" @('shell','wm','size')
 $density=Adb "resize-$Viewport-density-readback" @('shell','wm','density')
 $effectiveSize=if($size -match 'Override size: (\d+x\d+)'){$Matches[1]}elseif($size -match 'Physical size: (\d+x\d+)'){$Matches[1]}else{''}
 $effectiveDensity=if($density -match 'Override density: (\d+)'){$Matches[1]}elseif($density -match 'Physical density: (\d+)'){$Matches[1]}else{''}
 if($effectiveSize -ne "${w}x${h}" -or $effectiveDensity -ne '480'){throw 'Resize readback mismatch'}
 Write-Output "OS viewport configured $Viewport at DPR3; native test must independently assert it"
}
if($Phase -eq 'Restore'){
 $pre=Get-Content (Join-Path $out 'preflight.json') -Raw|ConvertFrom-Json
 $sizeTarget='reset';$densityTarget='reset'
 if($pre.wm_size -match 'Override size: (\d+x\d+)'){$sizeTarget=$Matches[1]}
 if($pre.wm_density -match 'Override density: (\d+)'){$densityTarget=$Matches[1]}
 $null=Adb 'restore-size' @('shell','wm','size',$sizeTarget)
 $null=Adb 'restore-density' @('shell','wm','density',$densityTarget)
 $size=Adb 'restore-size-readback' @('shell','wm','size')
 $density=Adb 'restore-density-readback' @('shell','wm','density')
 if($size.Trim() -ne $pre.wm_size.Trim() -or $density.Trim() -ne $pre.wm_density.Trim()){throw 'Restore mismatch'}
 $fontOriginal=(Get-Content (Join-Path $out 'font-Large.json') -Raw|ConvertFrom-Json).before
 $font=Adb 'restore-font-readback' @('shell','settings','get','system','font_scale')
 if($font.Trim() -ne $fontOriginal){throw 'Font restore not proven'}
 $unchanged=@{}
 $secureOriginal=[IO.File]::ReadAllLines((Join-Path $out 'r2-settings-before.stdout.log'))
 foreach($key in @('accessibility_enabled','enabled_accessibility_services','touch_exploration_enabled','location_mode')){
  $line=@($secureOriginal|Where-Object{$_ -like "$key=*"})
  if($line.Count -gt 1){throw 'Ambiguous original setting'}
  $expected=if($line.Count -eq 1){$line[0].Substring($key.Length+1)}else{'null'}
  $actual=(Adb "restore-$key-readback" @('shell','settings','get','secure',$key)).Trim()
  if($actual -ne $expected){throw "Unchanged setting mismatch: $key"}
  $unchanged[$key]=@{before=$expected;after=$actual}
 }
 Save 'restore-validation.json' @{wm_size=$size;wm_density=$density;font_scale=$font.Trim();unchanged_settings=$unchanged;decision='PASS';settings_mutated=@('wm size','wm density','font_scale');scope='Readback of actual lane mutations and declared unchanged secure settings; not full device checksum'}
}
