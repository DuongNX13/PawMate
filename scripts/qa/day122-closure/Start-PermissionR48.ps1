$ErrorActionPreference='Stop'
Set-Location -LiteralPath (Resolve-Path -LiteralPath "$PSScriptRoot/../../..").Path
$p='scripts/qa/day122-closure'; $b='output-evidence/ui-v033-v034-runtime/day-122'
. "$p/DeviceBootstrap.ps1"
. "$p/PermissionHostR48.ps1"
function Pin($path){@{path=$path;sha256=(Get-Day122ConfigHash $path);bytes=(Get-Item -LiteralPath $path).Length}}
function FixedPin($path,$expected){
 $pin=Pin $path
 if($pin.sha256 -cne $expected){throw "Pinned artifact changed: $path"}
 $pin
}
$baseline=Read-Day122PermissionJson "$b/closure-20261020-r4/baseline.json"
$inputs=Read-Day122PermissionJson "$b/closure-20261110-r28/build-inputs.json"
$prior=Read-Day122PermissionJson "$b/closure-20261118-r46/contract.json"
if($baseline.source.Count -ne 852 -or $inputs.files.Count -ne 233 -or $prior.case_id -cne 'D122-PERM-05'){throw 'Baseline inventory mismatch'}
foreach($pin in @($baseline.source)+@($inputs.files|ForEach-Object {$_.pin})+@($prior.original_gate,$prior.launcher,$prior.qa_apk,$prior.avd)){
 if(!$pin.path -or (Get-Day122ConfigHash $pin.path) -cne $pin.sha256 -or (Get-Item -LiteralPath $pin.path).Length -ne $pin.bytes){throw "Preflight pin drift: $($pin.path)"}
}
$r46=FixedPin "$b/publication-20261118-r46-terminal/manifest.json" '4c89bdad5c5439810c1d40597225d06addf027a30bd0de9edec69bce944e9a30'
$replay=FixedPin "$b/diagnostic-20261118-r46-perm05-observation.json" '6c1f4462ac6bdbe543a407ecec4f9efd57955648ba6d2da823f049359d5526e4'
$r47=FixedPin "$b/publication-20261118-r47-terminal/manifest.json" '785f1f3175935eb61af08eb00ee14857981568bfc61bad00b22b8cc07478ca9e'
$lastStop=Read-Day122PermissionJson "$b/closure-20261118-r47/owned-stop.json"
if($lastStop.decision -cne 'PASS' -or -not $lastStop.owner_absent -or -not $lastStop.ports_absent){throw 'R47 owned stop not verified'}
$inventory=& 'C:/Users/duongnx/AppData/Local/Android/Sdk/platform-tools/adb.exe' devices -l
if($LASTEXITCODE -ne 0 -or ($inventory -join "`n") -match '(?m)^emulator-5556\s'){throw 'ADB serial not free'}
Assert-Day122R48CloneShape 'D:/mp/PawMate/_scratch/d122-r48-avd/PawMate_API_35.avd' 'D:/mp/PawMate/_scratch/d122-r48-avd/PawMate_API_35.avd/config.ini'
$o="$b/closure-20261118-r48";if(Test-Path -LiteralPath $o){throw 'R48 evidence exists'}
$tests=& node --test "$p/permission-service-recovery-proof.test.mjs" "$p/permission-service-off-observation.test.mjs" 2>&1
if($LASTEXITCODE -ne 0){throw "Service oracle tests failed: $tests"}
$offline=& pwsh -NoProfile -File "$p/Test-PermissionOfflineSequence.ps1" 2>&1
if($LASTEXITCODE -ne 0){throw "Offline proof test failed: $offline"}
$null=New-Item -ItemType Directory -Path $o
Write-Day122PermissionJson "$o/source-preflight.json" @{
 source_baseline=(Pin "$b/closure-20261020-r4/baseline.json");build_inputs=(Pin "$b/closure-20261110-r28/build-inputs.json")
 source_count=$baseline.source.Count;build_count=$inputs.files.Count;original_gate=$prior.original_gate;qa_apk=$prior.qa_apk;adb_inventory=$inventory;at=[DateTimeOffset]::UtcNow.ToString('o')
}
Write-Day122PermissionJson "$o/local-preflight.json" @{result='PASS';node=($tests -join "`n");offline=($offline -join "`n");scope='Offline admission and scoped service observation'}
$now=[DateTimeOffset]::UtcNow
$sources=@('Start-PermissionR48.ps1','Invoke-PermissionR48.ps1','PermissionHostR48.ps1','DeviceBootstrap.ps1','PermissionNetworkReadiness.ps1','PermissionOfflineSequence.ps1','Test-PermissionOfflineSequence.ps1','PermissionRestoreReadiness.ps1','PermissionRestoreSample.ps1','ForegroundPermissionGrant.ps1','permission-service-off-observation.mjs','permission-service-off-observation.test.mjs','permission-service-recovery-proof.mjs','permission-service-recovery-proof.test.mjs')
$c=@{
 run='R48';case_id='D122-PERM-05';started_at=$now.ToString('o');deadline=$now.AddMinutes(12).ToString('o')
 previous_case_deadline=$prior.deadline;cleanup_reserve_minutes=5;max_builds=0;max_boots=1;max_entries=1;max_corrections=0;talkback=$false
 original_gate=$prior.original_gate;avd=$prior.avd;source_fingerprint=$prior.source_fingerprint;launcher=$prior.launcher;qa_apk=$prior.qa_apk
 r46_publication=$r46;r46_replay=$replay;r47_publication=$r47;runner_sources=@($sources | ForEach-Object {Pin "$p/$_"})
 oracle='Cold OFF before app launch; one request observed to terminal or budget, no enable prompt accepted. Only exact serviceDisabled with visible copy allows manual and ON acceptance branch.'
}
Write-Day122PermissionJson "$o/contract.json" $c
& "$p/Invoke-PermissionR48.ps1"
exit $LASTEXITCODE
