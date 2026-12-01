param([Parameter(Mandatory)][ValidatePattern('^closure-[0-9-]+-r3$')][string]$RunId)
$ErrorActionPreference='Stop'
$root=(Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path
$day=Join-Path $root 'output-evidence/ui-v033-v034-runtime/day-103/android-emulator'
$out=Join-Path $day $RunId
if(Test-Path -LiteralPath $out){throw 'Preserve previous run'}
$adb='C:/Users/duongnx/AppData/Local/Android/Sdk/platform-tools/adb.exe'
$devices=& $adb devices -l
if($LASTEXITCODE -ne 0 -or ($devices -join "`n") -match 'emulator-5556'){throw 'Device preflight failed or serial occupied'}
New-Item -ItemType Directory -Path "$out/before"|Out-Null
$paths=@('mobile/lib/features/rescue/data/rescue_location_service.dart','mobile/lib/features/rescue/presentation/rescue_location_picker_sheet.dart','mobile/integration_test/day103_android_emulator_revalidation_app.dart','mobile/pubspec.lock','mobile/pubspec.yaml','mobile/android/local.properties','docs/management/gates/D103-EXIT-20260904.json','docs/management/gates/D103-ANDROID-REVALIDATION-20260904.json','scripts/qa/day103/Day103AccessibilityDump.java','scripts/qa/day103/Invoke-Day103DeviceStep.ps1','scripts/qa/day103/Invoke-Day103HybridCapture.ps1')
$protected=Get-Content "$root/output-evidence/ui-v033-v034-runtime/day-103/windows/protected-before.json" -Raw|ConvertFrom-Json
$paths+=@($protected|ForEach-Object {$_.Path})
$rows=@(foreach($path in ($paths|Sort-Object -Unique)){
 $file=if([IO.Path]::IsPathRooted($path)){$path}else{Join-Path $root $path}
 $relative=[IO.Path]::GetRelativePath($root,$file).Replace('\','/')
 Copy-Item -LiteralPath $file -Destination (Join-Path "$out/before" ($relative.Replace('/','__')))
 [ordered]@{path=$relative;sha256=(Get-FileHash -LiteralPath $file).Hash;bytes=(Get-Item -LiteralPath $file).Length}
})
$rows|ConvertTo-Json -Depth 5|Set-Content "$out/baseline.json" -Encoding utf8
$dirty=@(git -C $root ls-files --modified --others --exclude-standard -- mobile/lib mobile/test mobile/integration_test mobile/android/app mobile/pubspec.yaml mobile/pubspec.lock scripts/qa/day103 docs/management docs/qa/day103 |Sort-Object -Unique|ForEach-Object {
 $f=Join-Path $root $_;if(Test-Path -LiteralPath $f -PathType Leaf){[ordered]@{path=$_;sha256=(Get-FileHash -LiteralPath $f).Hash;bytes=(Get-Item -LiteralPath $f).Length}}
})
$dirty|ConvertTo-Json -Depth 4|Set-Content "$out/dirty-content.json" -Encoding utf8
git -C $root rev-parse HEAD|Set-Content "$out/head.txt" -Encoding utf8
git -C $root status --porcelain=v1 --untracked-files=no|Set-Content "$out/dirty-status.txt" -Encoding utf8
$devices|Set-Content "$out/devices-before.txt" -Encoding utf8
$apks=@("$root/output-evidence/ui-v033-v034-runtime/day-103/windows/pawmate-day103-location-picker-debug.apk","$day/lifecycle-20260907-r1/pawmate-lifecycle-qa.apk","$day/lifecycle-20260907-r1/pawmate-lifecycle-production.apk")
@($apks|ForEach-Object {[ordered]@{path=$_;sha256=(Get-FileHash -LiteralPath $_).Hash;bytes=(Get-Item -LiteralPath $_).Length}})|ConvertTo-Json|Set-Content "$out/apks.json" -Encoding utf8
Copy-Item -LiteralPath "$day/closure-20260907-r2/collector137-diagnostic/logcat.txt" -Destination "$out/collector137-regression.log"
Copy-Item -LiteralPath "$day/lifecycle-20260907-r1/original-avd-before.json" -Destination "$out/original-avd-before.json"
[ordered]@{run_id=$RunId;created_at=(Get-Date).ToString('o');serial='emulator-5556';scope='QA collector, runner, tests, evidence and Day103 addendum only';production_edit_allowed=$false;day104='NOT_STARTED';day105='NOT_STARTED'}|ConvertTo-Json|Set-Content "$out/run.json" -Encoding utf8
Write-Output $out
