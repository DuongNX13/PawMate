$ErrorActionPreference='Stop'
$root='D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-103/android-emulator'
$dir="$root/closure-20260907-152224-r3/touch-input-correction"
if(Test-Path $dir){throw 'One correction only; preserve evidence'}
$q=Get-CimInstance Win32_Process -Filter 'ProcessId=25616'
if(-not $q -or $q.Name-ne 'qemu-system-x86_64.exe' -or $q.CommandLine-notmatch 'PawMate_API_35'){throw 'Ownership mismatch'}
New-Item -ItemType Directory -Path $dir|Out-Null
$q|Select-Object ProcessId,ParentProcessId,ExecutablePath,CommandLine|ConvertTo-Json|Set-Content "$dir/owner-before.json"
$adb='C:/Users/duongnx/AppData/Local/Android/Sdk/platform-tools/adb.exe'
& $adb -s emulator-5556 shell dumpsys input 1> "$dir/input-before.txt" 2> "$dir/input-before.stderr.txt"
if($LASTEXITCODE-ne 0){throw 'Snapshot failed'}
& $adb -s emulator-5556 emu kill 1> "$dir/stop.txt" 2> "$dir/stop.stderr.txt"
if($LASTEXITCODE-ne 0){throw 'Stop failed'}
$deadline=(Get-Date).AddSeconds(20)
while((Get-Process -Id 25616 -ErrorAction SilentlyContinue)-and (Get-Date)-lt $deadline){Start-Sleep -Milliseconds 250}
if(Get-Process -Id 25616 -ErrorAction SilentlyContinue){throw 'Owned process still running; no force retry'}
$old=$env:ANDROID_AVD_HOME
try{
 $env:ANDROID_AVD_HOME="$root/lifecycle-20260907-r1/avd-working"
 $argsList=@('-avd','PawMate_API_35','-port','5556','-no-snapshot-load','-no-snapshot-save','-no-boot-anim','-gpu','software','-feature','-VirtioMouse,-VirtioTablet,-VirtioDualModeMouse')
 $p=Start-Process 'C:/Users/duongnx/AppData/Local/Android/Sdk/emulator/emulator.exe' -ArgumentList $argsList -PassThru -RedirectStandardOutput "$dir/emulator.stdout.txt" -RedirectStandardError "$dir/emulator.stderr.txt"
 @{pid=$p.Id;serial='emulator-5556';arguments=$argsList;started_at=(Get-Date).ToString('o');rollback='Restart same clone without feature overrides; original AVD and config unchanged'}|ConvertTo-Json|Set-Content "$dir/owner-after.json"
}finally{$env:ANDROID_AVD_HOME=$old}
$deadline=(Get-Date).AddSeconds(120)
do{
 if($p.HasExited){throw 'Emulator exited; inspect logs, no retry'}
 $boot=& $adb -s emulator-5556 shell getprop sys.boot_completed 2> "$dir/boot.stderr.txt"
 if($LASTEXITCODE-eq 0-and ($boot-join '').Trim()-eq '1'){break}
 Start-Sleep -Milliseconds 1000
}while((Get-Date)-lt $deadline)
if(($boot-join '').Trim()-ne '1'){throw 'Boot deadline exceeded'}
& $adb -s emulator-5556 shell dumpsys input 1> "$dir/input-after.txt" 2> "$dir/input-after.stderr.txt"
if($LASTEXITCODE-ne 0){throw 'Input proof failed'}
$packageDeadline=(Get-Date).AddSeconds(15)
do{
 $resolved=& $adb -s emulator-5556 shell cmd package resolve-activity --brief com.pawmate.pawmate_mobile 2> "$dir/package-ready.stderr.txt"
 if($LASTEXITCODE-eq 0-and ($resolved-join "`n")-match 'com.pawmate.pawmate_mobile/.MainActivity'){break}
 Start-Sleep -Milliseconds 250
}while((Get-Date)-lt $packageDeadline)
$resolved|Set-Content "$dir/package-ready.txt"
if(($resolved-join "`n")-notmatch 'com.pawmate.pawmate_mobile/.MainActivity'){throw 'Package not ready; do not launch'}
& $adb -s emulator-5556 shell am start -W -n com.pawmate.pawmate_mobile/.MainActivity 1> "$dir/launch.txt" 2> "$dir/launch.stderr.txt"
if($LASTEXITCODE-ne 0){throw 'App launch failed'}
Write-Output 'BOOTED: human gesture proof still required'
