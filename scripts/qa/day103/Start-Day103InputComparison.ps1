param([Parameter(Mandatory)][ValidatePattern('^closure-[0-9-]+-r3$')][string]$RunId,[ValidateRange(1,45)][int]$Minutes=30)
$ErrorActionPreference='Stop'
$root=(Resolve-Path "$PSScriptRoot/../../..").Path
$day="$root/output-evidence/ui-v033-v034-runtime/day-103/android-emulator"
$prior="$day/closure-20260909-1010-r3"
& "$PSScriptRoot/Start-Day103CollectorClosure.ps1" -RunId $RunId
$run="$day/$RunId"
New-Item -ItemType Directory "$run/collector-build","$run/native-build"|Out-Null
$copies=@(
 @('collector-build/collector.jar','collector-build/collector.jar'),
 @('native-build/native-fixture.apk','native-build/native-fixture.apk')
)
$provenance=@(foreach($pair in $copies){
 Copy-Item -LiteralPath "$prior/$($pair[0])" -Destination "$run/$($pair[1])"
 $original=(Get-FileHash "$prior/$($pair[0])").Hash
 $copy=(Get-FileHash "$run/$($pair[1])").Hash
 if($original-ne $copy){throw 'Reused artifact mismatch'}
 @{source="$prior/$($pair[0])";destination=$pair[1];sha256=$copy;bytes=(Get-Item "$run/$($pair[1])").Length}
})
$provenance|ConvertTo-Json|Set-Content "$run/reused-artifacts.json" -Encoding utf8
$start=[DateTimeOffset]::UtcNow
@{approval='User requested continued Day103 closure; bounded device envelope announced before start';minutes=$Minutes;started_at=$start.ToString('o');deadline=$start.AddMinutes($Minutes).ToString('o');driver_sha256=(Get-FileHash "$PSScriptRoot/native-gesture.mjs").Hash;driver_changes_allowed=$false;production_changes_allowed=$false;status='ACTIVE'}|ConvertTo-Json|Set-Content "$run/input-budget.json" -Encoding utf8
& "$PSScriptRoot/Start-Day103CollectorDevice.ps1" -RunId $RunId
Copy-Item "$run/device-owner.json" "$run/resume-owner.json"
$adb='C:/Users/duongnx/AppData/Local/Android/Sdk/platform-tools/adb.exe'
& $adb -s emulator-5556 install "$run/native-build/native-fixture.apk" 1> "$run/native-install.stdout.log" 2> "$run/native-install.stderr.log"
if($LASTEXITCODE-ne 0){throw 'Native fixture installation failed'}
& $adb -s emulator-5556 shell am start -n com.pawmate.qa.inputfixture/.InputFixture
if($LASTEXITCODE-ne 0){throw 'Native fixture launch failed'}
