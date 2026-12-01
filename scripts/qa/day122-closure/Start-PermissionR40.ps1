$ErrorActionPreference='Stop'
Set-Location -LiteralPath (Resolve-Path -LiteralPath "$PSScriptRoot/../../..").Path
$p='scripts/qa/day122-closure'; $b='output-evidence/ui-v033-v034-runtime/day-122'
. "$p/DeviceBootstrap.ps1"
. "$p/PermissionHostR40.ps1"
function Pin($path){@{path=$path;sha256=(Get-Day122ConfigHash $path);bytes=(Get-Item -LiteralPath $path).Length}}
$baseline=Read-Day122PermissionJson "$b/closure-20261020-r4/baseline.json"
$inputs=Read-Day122PermissionJson "$b/closure-20261110-r28/build-inputs.json"
$c=Read-Day122PermissionJson "$b/closure-20261111-r39/contract.json"
foreach($pin in @($baseline.source)+@($inputs.files|ForEach-Object {$_.pin})+@($c.original_gate,$c.launcher,$c.qa_apk)){
 if(!$pin.path -or (Get-Day122ConfigHash $pin.path) -cne $pin.sha256 -or (Get-Item -LiteralPath $pin.path).Length -ne $pin.bytes){throw "Preflight pin drift: $($pin.path)"}
}
$previous=Pin "$b/publication-20261111-r39-terminal/manifest.json"
if($previous.sha256 -cne 'af85400e8fa8ab4c897dbe713212c9474037699f0119e1ba62647dc37724a590'){throw 'R39 receipt hash drift'}
if((Read-Day122PermissionJson "$b/closure-20261111-r39/owned-stop.json").decision -cne 'PASS'){throw 'Prior owned stop not verified'}
$before=& 'C:/Users/duongnx/AppData/Local/Android/Sdk/platform-tools/adb.exe' devices -l
if($LASTEXITCODE -ne 0 -or ($before -join "`n") -match '(?m)^emulator-5556\s'){throw 'ADB serial not free'}
$o="$b/closure-20261111-r40"; if(Test-Path -LiteralPath $o){throw 'R40 evidence exists'}
$selector=& pwsh -NoProfile -File "$p/Test-ForegroundPermissionGrant.ps1" 2>&1
if($LASTEXITCODE -ne 0){throw "Foreground selector test failed: $selector"}
$legacy=& pwsh -NoProfile -File "$p/Test-PermissionRestoreTransient.ps1" -Mode Legacy 2>&1
$red=$LASTEXITCODE
$candidate=& pwsh -NoProfile -File "$p/Test-PermissionRestoreTransient.ps1" 2>&1
$green=$LASTEXITCODE
if($red -ne 1 -or $green -ne 0){throw "Wrong cleanup counterfactual result red=$red green=$green"}
$null=New-Item -ItemType Directory -Path $o
Write-Day122PermissionJson "$o/source-preflight.json" @{
 source_baseline=(Pin "$b/closure-20261020-r4/baseline.json");build_inputs=(Pin "$b/closure-20261110-r28/build-inputs.json")
 source_count=$baseline.source.Count;build_count=$inputs.files.Count;original_gate=$c.original_gate;qa_apk=$c.qa_apk;adb_inventory=$before;at=[DateTimeOffset]::UtcNow.ToString('o')
}
Write-Day122PermissionJson "$o/correction-regression.json" @{result='RED_1_GREEN_0';red=$red;green=$green;legacy_output="$legacy";candidate_output="$candidate";selector_output="$selector";scope='Read-only restore observation only'}
$c.previous_case_deadline=$c.deadline
$c.Remove('supersedes');$c.Remove('successor_started_at')
$now=[DateTimeOffset]::UtcNow
$c.run='R40';$c.case_id='D122-PERM-01';$c.started_at=$now.ToString('o');$c.deadline=$now.AddMinutes(12).ToString('o')
$c.depends_on='R39';$c.r39_publication=$previous;$c.max_corrections=0
$c.oracle='Fresh permission, real Precise foreground grant, post-acquisition single GPS fixture, <=8000ms app result, explicit Confirm'
$c.correction='Use read-only restore observation correction proven with R39 failure; no in-run correction'
$c.runner_sources=@('Start-PermissionR40.ps1','Invoke-PermissionR40.ps1','PermissionHostR40.ps1','DeviceBootstrap.ps1','PermissionNetworkReadiness.ps1','PermissionControllerLocator.ps1','PermissionRestoreReadiness.ps1','PermissionDialogReadiness.ps1','ForegroundPermissionGrant.ps1','Test-ForegroundPermissionGrant.ps1','PermissionRestoreTransient.ps1','Test-PermissionRestoreTransient.ps1'|ForEach-Object {Pin "$p/$_"})
Write-Day122PermissionJson "$o/contract.json" $c
& "$p/Invoke-PermissionR40.ps1"
