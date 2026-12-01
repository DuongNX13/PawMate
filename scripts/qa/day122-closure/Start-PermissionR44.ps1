$ErrorActionPreference='Stop'
Set-Location -LiteralPath (Resolve-Path -LiteralPath "$PSScriptRoot/../../..").Path
$p='scripts/qa/day122-closure'; $b='output-evidence/ui-v033-v034-runtime/day-122'
. "$p/DeviceBootstrap.ps1"
. "$p/PermissionHostR44.ps1"
function Pin($path){@{path=$path;sha256=(Get-Day122ConfigHash $path);bytes=(Get-Item -LiteralPath $path).Length}}
$baseline=Read-Day122PermissionJson "$b/closure-20261020-r4/baseline.json"
$inputs=Read-Day122PermissionJson "$b/closure-20261110-r28/build-inputs.json"
$c=Read-Day122PermissionJson "$b/closure-20261111-r43/contract.json"
foreach($pin in @($baseline.source)+@($inputs.files|ForEach-Object {$_.pin})+@($c.original_gate,$c.launcher,$c.qa_apk)){
 if(!$pin.path -or (Get-Day122ConfigHash $pin.path) -cne $pin.sha256 -or (Get-Item -LiteralPath $pin.path).Length -ne $pin.bytes){throw "Preflight pin drift: $($pin.path)"}
}
$previous=Pin "$b/publication-20261111-r43-terminal/manifest.json"
if($previous.sha256 -cne 'a4b539e6a589a372491bab0923c323b6ce1412e33cccae8fa939ef5d8384678c'){throw 'R43 receipt hash drift'}
$failure=Pin "$b/closure-20261111-r43/first-failure.json"
if((Read-Day122PermissionJson "$b/closure-20261111-r43/first-failure.json").message -cne 'No-cloud isolation not verified: wifi_disabled'){throw 'Unexpected R43 first failure'}
if((Read-Day122PermissionJson "$b/closure-20261111-r43/owned-stop.json").decision -cne 'PASS'){throw 'Prior owned stop not verified'}
$before=& 'C:/Users/duongnx/AppData/Local/Android/Sdk/platform-tools/adb.exe' devices -l
if($LASTEXITCODE -ne 0 -or ($before -join "`n") -match '(?m)^emulator-5556\s'){throw 'ADB serial not free'}
$o="$b/closure-20261111-r44"; if(Test-Path -LiteralPath $o){throw 'R44 evidence exists'}
$selector=& pwsh -NoProfile -File "$p/Test-RepeatedPermissionDialog.ps1" 2>&1
if($LASTEXITCODE -ne 0){throw "Repeated denial selector test failed: $selector"}
$proofTest=& node --test "$p/permission-repeat-proof.test.mjs" 2>&1
if($LASTEXITCODE -ne 0){throw "Repeated denial oracle tests failed: $proofTest"}
$legacy=& pwsh -NoProfile -File "$p/Test-PermissionOfflineSequence.ps1" -Mode Legacy 2>&1
$red=$LASTEXITCODE
$candidate=& pwsh -NoProfile -File "$p/Test-PermissionOfflineSequence.ps1" 2>&1
$green=$LASTEXITCODE
if($red -ne 1 -or $green -ne 0 -or "$legacy" -notlike 'RED: recorded R43 order*'){throw "Wrong isolation counterfactual result red=$red green=$green"}
$transition=& pwsh -NoProfile -File "$p/Test-RepeatedPermissionTransition.ps1" 2>&1
if($LASTEXITCODE -ne 0){throw "Opening-controller fixture failed: $transition"}
$null=New-Item -ItemType Directory -Path $o
Write-Day122PermissionJson "$o/source-preflight.json" @{
 source_baseline=(Pin "$b/closure-20261020-r4/baseline.json");build_inputs=(Pin "$b/closure-20261110-r28/build-inputs.json")
 source_count=$baseline.source.Count;build_count=$inputs.files.Count;original_gate=$c.original_gate;qa_apk=$c.qa_apk;adb_inventory=$before;at=[DateTimeOffset]::UtcNow.ToString('o')
}
Write-Day122PermissionJson "$o/correction-regression.json" @{result='RED_1_GREEN_0';red=$red;green=$green;legacy_output="$legacy";candidate_output="$candidate";selector_output="$selector";transition_output="$transition";scope='Ordered no-cloud admission';first_failure=$failure}
$c.previous_case_deadline=$c.deadline
$c.Remove('successor_started_at')
$now=[DateTimeOffset]::UtcNow
$c.run='R44';$c.case_id='D122-PERM-03';$c.started_at=$now.ToString('o');$c.deadline=$now.AddMinutes(12).ToString('o')
$c.depends_on='R43';$c.r43_publication=$previous;$c.max_corrections=0;$c.require_android_decisions=$true
$c.oracle='Fresh permission; two distinct native Deny actions; three UID-bound Android decisions 6/7/2; no third denial input; manual blank to Confirm; exact rollback twice'
$c.correction='One successor correction for R43 no-cloud preflight: disable Wi-Fi, wait two exact off readings, only then airplane; same permission input budget'
$c.runner_sources=@('Start-PermissionR44.ps1','Invoke-PermissionR44.ps1','PermissionHostR44.ps1','DeviceBootstrap.ps1','PermissionNetworkReadiness.ps1','PermissionOfflineSequence.ps1','Test-PermissionOfflineSequence.ps1','PermissionControllerLocator.ps1','PermissionRestoreReadiness.ps1','PermissionDialogReadiness.ps1','RepeatedPermissionDialog.ps1','RepeatedPermissionTransition.ps1','Test-RepeatedPermissionTransition.ps1','Test-RepeatedPermissionDialog.ps1','PermissionRestoreSample.ps1','permission-repeat-proof.mjs','permission-repeat-proof.test.mjs','seal-permission-r44.mjs'|ForEach-Object {Pin "$p/$_"})
Write-Day122PermissionJson "$o/contract.json" $c
& "$p/Invoke-PermissionR44.ps1"
exit $LASTEXITCODE
