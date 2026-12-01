$ErrorActionPreference='Stop'
Set-Location -LiteralPath (Resolve-Path -LiteralPath "$PSScriptRoot/../../..").Path
$p='scripts/qa/day122-closure'; $b='output-evidence/ui-v033-v034-runtime/day-122'
. "$p/DeviceBootstrap.ps1"
. "$p/PermissionHostR44.ps1"
function Pin($path){@{path=$path;sha256=(Get-Day122ConfigHash $path);bytes=(Get-Item -LiteralPath $path).Length}}
$baseline=Read-Day122PermissionJson "$b/closure-20261020-r4/baseline.json"
$inputs=Read-Day122PermissionJson "$b/closure-20261110-r28/build-inputs.json"
$c=Read-Day122PermissionJson "$b/closure-20261111-r44/contract.json"
foreach($pin in @($baseline.source)+@($inputs.files|ForEach-Object {$_.pin})+@($c.original_gate,$c.launcher,$c.qa_apk)){
 if(!$pin.path -or (Get-Day122ConfigHash $pin.path) -cne $pin.sha256 -or (Get-Item -LiteralPath $pin.path).Length -ne $pin.bytes){throw "Preflight pin drift: $($pin.path)"}
}
$previous=Pin "$b/publication-20261111-r44-terminal/manifest.json"
if($previous.sha256 -cne '4bce5adf8421e51250537f20a377b58c7db1efd1abc28e1ec98d8918d4a1389c'){throw 'R44 receipt hash drift'}
if((Read-Day122PermissionJson "$b/closure-20261111-r44/owned-stop.json").decision -cne 'PASS'){throw 'Prior owned stop not verified'}
$before=& 'C:/Users/duongnx/AppData/Local/Android/Sdk/platform-tools/adb.exe' devices -l
if($LASTEXITCODE -ne 0 -or ($before -join "`n") -match '(?m)^emulator-5556\s'){throw 'ADB serial not free'}
$o="$b/closure-20261118-r45"; if(Test-Path -LiteralPath $o){throw 'R45 evidence exists'}
$proofTest=& node --test "$p/permission-service-recovery-proof.test.mjs" 2>&1
if($LASTEXITCODE -ne 0){throw "Service recovery oracle tests failed: $proofTest"}
$candidate=& pwsh -NoProfile -File "$p/Test-PermissionOfflineSequence.ps1" 2>&1
if($LASTEXITCODE -ne 0){throw "Offline sequence regression failed: $candidate"}
$null=New-Item -ItemType Directory -Path $o
Write-Day122PermissionJson "$o/source-preflight.json" @{
 source_baseline=(Pin "$b/closure-20261020-r4/baseline.json");build_inputs=(Pin "$b/closure-20261110-r28/build-inputs.json")
 source_count=$baseline.source.Count;build_count=$inputs.files.Count;original_gate=$c.original_gate;qa_apk=$c.qa_apk;adb_inventory=$before;at=[DateTimeOffset]::UtcNow.ToString('o')
}
Write-Day122PermissionJson "$o/local-preflight.json" @{result='PASS';output=($proofTest -join "`n");offline_output=($candidate -join "`n");scope='Local recovery oracle and ordered no-cloud admission'}
$c.previous_case_deadline=$c.deadline
$c.Remove('correction')
$c.Remove('require_android_decisions')
$now=[DateTimeOffset]::UtcNow
$c.run='R45';$c.case_id='D122-PERM-05';$c.started_at=$now.ToString('o');$c.deadline=$now.AddMinutes(12).ToString('o')
$c.depends_on='R44';$c.r44_publication=$previous;$c.max_corrections=0
$c.oracle='Location OFF error and blank manual Confirm; location ON and new GPS from distinct injected coordinates; same installed app and PID; no pre-Confirm commit; exact rollback twice'
$c.runner_sources=@('Start-PermissionR45.ps1','Invoke-PermissionR45.ps1','PermissionHostR44.ps1','DeviceBootstrap.ps1','PermissionNetworkReadiness.ps1','PermissionOfflineSequence.ps1','Test-PermissionOfflineSequence.ps1','PermissionRestoreReadiness.ps1','PermissionRestoreSample.ps1','ForegroundPermissionGrant.ps1','permission-service-recovery-proof.mjs','permission-service-recovery-proof.test.mjs','seal-permission-r45.mjs'|ForEach-Object {Pin "$p/$_"})
Write-Day122PermissionJson "$o/contract.json" $c
& "$p/Invoke-PermissionR45.ps1"
exit $LASTEXITCODE
