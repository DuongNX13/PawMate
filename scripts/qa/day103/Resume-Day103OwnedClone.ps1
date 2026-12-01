param([Parameter(Mandatory)][ValidatePattern('^closure-[0-9-]+-r3$')][string]$RunId)
$ErrorActionPreference='Stop'
$root=(Resolve-Path "$PSScriptRoot/../../..").Path;$run="$root/output-evidence/ui-v033-v034-runtime/day-103/android-emulator/$RunId"
$budget=Get-Content "$run/input-budget.json" -Raw|ConvertFrom-Json -DateKind String
if([DateTimeOffset]::UtcNow-ge [DateTimeOffset]::Parse($budget.deadline)){throw 'Input budget expired'}
$old=Get-Content "$run/device-owner.json" -Raw|ConvertFrom-Json
$sdk='C:/Users/duongnx/AppData/Local/Android/Sdk';$adb="$sdk/platform-tools/adb.exe"
$devices=& $adb devices -l;if($LASTEXITCODE-ne 0-or ($devices-join '')-match 'emulator-5556'){throw 'Serial occupied'}
if(Test-Path "$run/resume-owner.json"){throw 'Resume already attempted'}
$original=Get-Content "$run/original-avd-before.json" -Raw|ConvertFrom-Json
if(@($original|Where-Object {(Get-FileHash -LiteralPath $_.path).Hash-ne $_.sha256}).Count){throw 'Original AVD changed'}
$prior=$env:ANDROID_AVD_HOME
try{
 $env:ANDROID_AVD_HOME=$old.avd_home
 $p=Start-Process "$sdk/emulator/emulator.exe" -ArgumentList @('-avd','PawMate_API_35','-port','5556','-no-snapshot-load','-no-snapshot-save','-no-boot-anim','-gpu','software') -WindowStyle Hidden -RedirectStandardOutput "$run/resume-emulator.stdout.log" -RedirectStandardError "$run/resume-emulator.stderr.log" -PassThru
 @{pid=$p.Id;serial='emulator-5556';avd_home=$old.avd_home;started_at=(Get-Date).ToString('o');reason='Prior owned emulator absent on continuation; no driver configuration change'}|ConvertTo-Json|Set-Content "$run/resume-owner.json" -Encoding utf8
}finally{$env:ANDROID_AVD_HOME=$prior}
$timer=[Diagnostics.Stopwatch]::StartNew()
while($timer.Elapsed.TotalSeconds-lt 150){
 $boot=& $adb -s emulator-5556 shell getprop sys.boot_completed 2> "$run/resume-boot.stderr.log"
 if($LASTEXITCODE-eq 0-and ($boot-join '').Trim()-eq '1'){break}
 if($p.HasExited){throw 'Owned emulator exited'};Start-Sleep -Milliseconds 500
}
if(($boot-join '').Trim()-ne '1'){throw 'Boot timeout'}
& $adb -s emulator-5556 shell dumpsys accessibility > "$run/resume-accessibility.txt"
Write-Output 'OWNED_CLONE_RESUMED'
