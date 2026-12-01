param(
 [Parameter(Mandatory)][string]$RunId,
 [switch]$FreshClone,
 [ValidateRange(15,120)][int]$Minutes=120,
 [ValidateRange(0,65535)][int]$GrpcPort=0,
 [ValidateSet('native','grpc')][string]$InputDriver='native',
 [string]$Authority='Approved Day103 completion envelope; one correction per failure class; no driver replacement'
)
$ErrorActionPreference='Stop'
$root=(Resolve-Path "$PSScriptRoot/../../..").Path
$run="$root/output-evidence/ui-v033-v034-runtime/day-103/android-emulator/$RunId"
if(Test-Path "$run/input-budget.json"){throw 'Device envelope already started; never reset its deadline'}
$qa="$run/qa-final.apk"; if(-not(Test-Path $qa)){throw 'Final QA APK missing'}
if($InputDriver-eq 'grpc' -and $GrpcPort-eq 0){throw 'gRPC input driver requires an owned nonzero emulator gRPC port'}
$driverPath=if($InputDriver-eq 'grpc'){"$PSScriptRoot/grpc-touch.mjs"}else{"$PSScriptRoot/native-gesture.mjs"}
$driverMethod=if($InputDriver-eq 'grpc'){'automated_emulator_grpc_touch'}else{'automated_native_gesture'}
if(-not(Test-Path $driverPath)){throw "Input driver missing: $driverPath"}
$result=Get-Content "$root/output-evidence/ui-v033-v034-runtime/day-103/windows/closure-final-production-build.result.json" -Raw|ConvertFrom-Json
if($result.exit_code-ne 0){throw 'Production build not green'}
if(Test-Path "$run/production-final.apk"){throw 'Preserve final APK'}
Copy-Item "$root/mobile/build/app/outputs/flutter-apk/app-debug.apk" "$run/production-final.apk"
$paths=@('mobile/lib/core/widgets/pawmate_text_field.dart','mobile/lib/features/rescue/presentation/rescue_location_picker_sheet.dart','mobile/lib/features/rescue/data/rescue_location_service.dart','mobile/integration_test/day103_android_emulator_revalidation_app.dart','mobile/pubspec.lock')
$files=@($paths|ForEach-Object{@{path=$_;sha256=(Get-FileHash "$root/$_").Hash}})
$identity=($files|ConvertTo-Json -Compress)
$digest=[Convert]::ToHexString([Security.Cryptography.SHA256]::HashData([Text.Encoding]::UTF8.GetBytes($identity)))
$driverHash=(Get-FileHash $driverPath).Hash
@{run_id=$RunId;source_sha256=$digest;source_files=$files;qa_apk_sha256=(Get-FileHash $qa).Hash;production_apk_sha256=(Get-FileHash "$run/production-final.apk").Hash;collector_sha256=(Get-FileHash "$run/collector-build/collector.jar").Hash;driver_sha256=$driverHash;driver_path=(Resolve-Path $driverPath).Path;input_method=$driverMethod;grpc_port=$GrpcPort}|ConvertTo-Json -Depth 5|Set-Content "$run/final-builds.json" -Encoding utf8
$now=[DateTimeOffset]::UtcNow
@{started_at=$now.ToString('o');deadline=$now.AddMinutes($Minutes).ToString('o');minutes=$Minutes;driver_sha256=$driverHash;driver_path=(Resolve-Path $driverPath).Path;input_method=$driverMethod;grpc_port=$GrpcPort;authority=$Authority}|ConvertTo-Json|Set-Content "$run/input-budget.json" -Encoding utf8
& "$PSScriptRoot/Start-Day103CollectorDevice.ps1" -RunId $RunId -FreshClone:$FreshClone -GrpcPort $GrpcPort
$adb='C:/Users/duongnx/AppData/Local/Android/Sdk/platform-tools/adb.exe'
$network=@{}
foreach($key in @('wifi_on','mobile_data')){$network[$key]=((& $adb -s emulator-5556 shell settings get global $key)-join '').Trim();if($LASTEXITCODE-ne 0){throw 'Network snapshot failed'}}
$network|ConvertTo-Json|Set-Content "$run/network-before.json" -Encoding utf8
& $adb -s emulator-5556 shell dumpsys package com.google.android.marvin.talkback | Set-Content "$run/talkback-version.txt" -Encoding utf8
Write-Output "FINAL_DEVICE_READY budget ends $($now.AddMinutes($Minutes).ToString('o'))"
