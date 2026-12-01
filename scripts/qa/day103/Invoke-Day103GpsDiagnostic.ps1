param([ValidateSet('Probe','Capture')][string]$Action='Capture')
$ErrorActionPreference='Stop'
$root=(Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path
$dir=Join-Path $root 'output-evidence/ui-v033-v034-runtime/day-103/android-emulator/gps-diagnostic-20260907'
$adb='C:\Users\duongnx\AppData\Local\Android\Sdk\platform-tools\adb.exe'
$serial='emulator-5556'
$pkg='com.pawmate.pawmate_mobile'
$script:sequence=0
function Invoke-Adb([string[]]$Arguments) {
  $script:sequence++
  $id=('{0}-{1:D3}' -f $Action,$script:sequence)
  $started=(Get-Date).ToString('o')
  $out=& $adb -s $serial @Arguments 2> (Join-Path $dir "$id.stderr.log")
  $ec=$LASTEXITCODE
  $out | Out-File (Join-Path $dir "$id.stdout.log") -Encoding utf8
  [ordered]@{id=$id;serial=$serial;command=@('adb','-s',$serial)+$Arguments;started_at=$started;finished_at=(Get-Date).ToString('o');exit_code=$ec} | ConvertTo-Json -Compress | Add-Content (Join-Path $dir 'commands.jsonl') -Encoding utf8
  if($ec -ne 0){throw "ADB $id failed: exit $ec"}
  return ($out -join "`n")
}
if($Action -eq 'Probe') {
  if(Test-Path (Join-Path $dir 'Probe-001.stdout.log')){throw 'Probe already exists; preserve first evidence.'}
  $boot=Invoke-Adb @('shell','getprop','sys.boot_completed')
  if($boot.Trim() -ne '1'){throw 'Boot incomplete; no test started.'}
  Invoke-Adb @('shell','dumpsys','location') | Out-Null
  Invoke-Adb @('shell','dumpsys','package',$pkg) | Out-Null
  Invoke-Adb @('shell','dumpsys','accessibility') | Out-Null
  Invoke-Adb @('install','-r',(Join-Path $root 'mobile/build/app/outputs/flutter-apk/app-debug.apk')) | Out-Null
  Invoke-Adb @('shell','pm','grant',$pkg,'android.permission.ACCESS_COARSE_LOCATION') | Out-Null
  Invoke-Adb @('shell','pm','grant',$pkg,'android.permission.ACCESS_FINE_LOCATION') | Out-Null
  Invoke-Adb @('shell','cmd','location','set-location-enabled','true') | Out-Null
  Invoke-Adb @('shell','am','force-stop',$pkg) | Out-Null
  Invoke-Adb @('logcat','-c') | Out-Null
  Invoke-Adb @('shell','am','start','-n',"$pkg/.MainActivity") | Out-Null
  for($i=0;$i -lt 48;$i++) {
    Invoke-Adb @('emu','geo','fix','106.7009','10.7769') | Out-Null
    if($i % 4 -eq 0) {Invoke-Adb @('shell','dumpsys','location') | Out-Null}
    Start-Sleep -Milliseconds 700
  }
}
Invoke-Adb @('logcat','-d','-v','threadtime') | Out-File (Join-Path $dir "$Action-logcat.txt") -Encoding utf8
Invoke-Adb @('shell','dumpsys','location') | Out-File (Join-Path $dir "$Action-location.txt") -Encoding utf8
Invoke-Adb @('shell','uiautomator','dump','/sdcard/d103-probe.xml') | Out-Null
Invoke-Adb @('pull','/sdcard/d103-probe.xml',(Join-Path $dir "$Action-screen.xml")) | Out-Null
Invoke-Adb @('shell','screencap','-p','/sdcard/d103-probe.png') | Out-Null
Invoke-Adb @('pull','/sdcard/d103-probe.png',(Join-Path $dir "$Action-screen.png")) | Out-Null
Select-String -Path (Join-Path $dir "$Action-logcat.txt") -Pattern 'D103_PROBE' | ForEach-Object {$_.Line}
