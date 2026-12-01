$ErrorActionPreference='Stop'
Set-Location -LiteralPath (Resolve-Path -LiteralPath "$PSScriptRoot/../../..").Path
$p='scripts/qa/day122-closure'; $b='output-evidence/ui-v033-v034-runtime/day-122'
. "$p/DeviceBootstrap.ps1"
. "$p/PermissionHostR47.ps1"
function Pin($path){@{path=$path;sha256=(Get-Day122ConfigHash $path);bytes=(Get-Item -LiteralPath $path).Length}}
$baseline=Read-Day122PermissionJson "$b/closure-20261020-r4/baseline.json"
$inputs=Read-Day122PermissionJson "$b/closure-20261110-r28/build-inputs.json"
$c=Read-Day122PermissionJson "$b/closure-20261118-r46/contract.json"
foreach($pin in @($baseline.source)+@($inputs.files|ForEach-Object {$_.pin})+@($c.original_gate,$c.launcher,$c.qa_apk)){
 if(!$pin.path -or (Get-Day122ConfigHash $pin.path) -cne $pin.sha256 -or (Get-Item -LiteralPath $pin.path).Length -ne $pin.bytes){throw "Preflight pin drift: $($pin.path)"}
}
$prior=Pin "$b/publication-20261118-r46-terminal/manifest.json"
if($prior.sha256 -cne '4c89bdad5c5439810c1d40597225d06addf027a30bd0de9edec69bce944e9a30'){throw 'R46 manifest drift'}
$old=Read-Day122PermissionJson "$b/closure-20261118-r46/owner.json"
if(Get-Process -Id $old.pid -ErrorAction SilentlyContinue){
 $same=Get-CimInstance Win32_Process -Filter "ProcessId=$($old.pid)"
 if($same -and $same.CreationDate.ToUniversalTime().ToString('o') -ceq $old.creation_date){throw 'Prior owned process remains; do not start'}
}
if(Get-CimInstance Win32_Process -Filter "Name='qemu-system-x86_64-headless.exe'" | Where-Object {$_.CommandLine -clike '*d122-r46-avd/PawMate_API_35.avd*'}){throw 'Prior owned QEMU remains; do not start'}
$before=& 'C:/Users/duongnx/AppData/Local/Android/Sdk/platform-tools/adb.exe' devices -l
if($LASTEXITCODE -ne 0 -or ($before -join "`n") -match '(?m)^emulator-5556\s'){throw 'ADB serial not free'}
$o="$b/closure-20261118-r47"; if(Test-Path -LiteralPath $o){throw 'R47 evidence exists'}
$proofTest=& pwsh -NoProfile -NonInteractive -File "$p/Test-PermissionSettingsRestore.ps1" 2>&1
if($LASTEXITCODE -ne 0){throw "Settings targets test failed: $proofTest"}
. "$p/PermissionSettingsRestore.ps1"
Assert-Day122R47CloneShape 'D:/mp/PawMate/_scratch/d122-r47-avd/PawMate_API_35.avd' 'D:/mp/PawMate/_scratch/d122-r47-avd/PawMate_API_35.avd/config.ini'
$candidate=& pwsh -NoProfile -File "$p/Test-PermissionOfflineSequence.ps1" 2>&1
if($LASTEXITCODE -ne 0){throw "Offline sequence regression failed: $candidate"}
$null=New-Item -ItemType Directory -Path $o
Write-Day122PermissionJson "$o/source-preflight.json" @{
 source_baseline=(Pin "$b/closure-20261020-r4/baseline.json");build_inputs=(Pin "$b/closure-20261110-r28/build-inputs.json")
 source_count=$baseline.source.Count;build_count=$inputs.files.Count;original_gate=$c.original_gate;qa_apk=$c.qa_apk;adb_inventory=$before;at=[DateTimeOffset]::UtcNow.ToString('o')
}
Write-Day122PermissionJson "$o/local-preflight.json" @{result='PASS';output=($proofTest -join "`n");offline_output=($candidate -join "`n");scope='Exact Settings controls and ordered no-cloud admission'}
$c.previous_case_deadline=$c.deadline
$c.Remove('successor_started_at')
$now=[DateTimeOffset]::UtcNow
$c.started_at=$now.ToString('o');$c.deadline=$now.AddMinutes(12).ToString('o')
$c.run='R47';$c.case_id='D122-PERM-04';$c.depends_on='R46';$c.r46_publication=$prior
$c.runner_sources=@('Start-PermissionR47.ps1','Invoke-PermissionR47.ps1','PermissionHostR47.ps1','DeviceBootstrap.ps1','PermissionNetworkReadiness.ps1','PermissionOfflineSequence.ps1','Test-PermissionOfflineSequence.ps1','PermissionRestoreReadiness.ps1','PermissionRestoreSample.ps1','ForegroundPermissionGrant.ps1','PermissionDialogReadiness.ps1','PermissionControllerLocator.ps1','RepeatedPermissionDialog.ps1','RepeatedPermissionTransition.ps1','PermissionSettingsRestore.ps1','Test-PermissionSettingsRestore.ps1','permission-service-recovery-proof.mjs','seal-permission-r47.mjs'|ForEach-Object {Pin "$p/$_"})
$c.oracle='Native clean denial, Settings UI foreground regrant, real process relaunch without reinstall or clear, GPS and one Confirm, exact cleanup'
Write-Day122PermissionJson "$o/contract.json" $c
& "$p/Invoke-PermissionR47.ps1"
exit $LASTEXITCODE
