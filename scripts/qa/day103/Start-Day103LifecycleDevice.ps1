$ErrorActionPreference='Stop'
$root='D:\My Playground\PawMate'
$e=Join-Path $root 'output-evidence/ui-v033-v034-runtime/day-103/android-emulator/lifecycle-20260907-r1'
$sdk='C:\Users\duongnx\AppData\Local\Android\Sdk'
$adb="$sdk/platform-tools/adb.exe"
$devices=(& $adb devices -l | Out-String)
if($LASTEXITCODE -ne 0 -or $devices -match 'emulator-5556'){throw 'Serial unavailable'}
if(Test-Path "$e/avd-working"){throw 'Preserve existing clone'}
$source='C:\Users\duongnx\.android\avd\PawMate_API_35.avd'
Get-ChildItem -LiteralPath $source -Recurse -File | ForEach-Object {
 [ordered]@{path=$_.FullName;bytes=$_.Length;sha256=(Get-FileHash -LiteralPath $_.FullName).Hash}
} | ConvertTo-Json | Set-Content "$e/original-avd-before.json" -Encoding utf8
New-Item -ItemType Directory "$e/avd-working"|Out-Null
Copy-Item -LiteralPath $source -Destination "$e/avd-working/PawMate_API_35.avd" -Recurse
$ini="avd.ini.encoding=UTF-8`npath=$e\avd-working\PawMate_API_35.avd`ntarget=android-35`n"
[IO.File]::WriteAllText("$e/avd-working/PawMate_API_35.ini",$ini,[Text.UTF8Encoding]::new($false))
$old=$env:ANDROID_AVD_HOME
try {
 $env:ANDROID_AVD_HOME="$e/avd-working"
 $p=Start-Process "$sdk/emulator/emulator.exe" -ArgumentList @('-avd','PawMate_API_35','-port','5556','-no-snapshot-load','-no-snapshot-save','-no-boot-anim','-gpu','swiftshader_indirect') -WindowStyle Hidden -PassThru -RedirectStandardOutput "$e/emulator.stdout.log" -RedirectStandardError "$e/emulator.stderr.log"
 [ordered]@{pid=$p.Id;serial='emulator-5556';started_at=(Get-Date).ToString('o');avd_home=$env:ANDROID_AVD_HOME} | ConvertTo-Json | Set-Content "$e/device-owner.json" -Encoding utf8
} finally {$env:ANDROID_AVD_HOME=$old}
$deadline=(Get-Date).AddMinutes(3)
do {
 Start-Sleep -Seconds 2
 $boot=(& $adb -s emulator-5556 shell getprop sys.boot_completed 2>$null | Out-String).Trim()
 if($boot -eq '1'){break}
} while((Get-Date) -lt $deadline)
if($boot -ne '1'){throw 'Boot deadline exceeded; owned process requires cleanup'}
foreach($svc in @('accessibility','location','connectivity')){& $adb -s emulator-5556 shell dumpsys $svc | Set-Content "$e/initial-$svc.txt" -Encoding utf8}
$settings=[ordered]@{}
foreach($key in @('accessibility_enabled','enabled_accessibility_services','touch_exploration_enabled')){$settings[$key]=(& $adb -s emulator-5556 shell settings get secure $key | Out-String).Trim()}
$settings.font_scale=(& $adb -s emulator-5556 shell settings get system font_scale | Out-String).Trim()
$settings | ConvertTo-Json | Set-Content "$e/initial-settings.json" -Encoding utf8
& $adb -s emulator-5556 shell dumpsys package com.google.android.marvin.talkback | Set-Content "$e/talkback-package.txt" -Encoding utf8
Write-Output 'CLONED_DEVICE_BOOTED'
