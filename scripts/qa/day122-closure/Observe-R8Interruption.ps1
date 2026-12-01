# Read-only aftermath observation; never restores, boots or kills a process.
$ErrorActionPreference='Stop'
$out='D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/closure-20261021-r8'
$file="$out/interruption-observation.json"
if(Test-Path -LiteralPath $file){throw 'Immutable observation already exists'}
$owner=Get-Content -LiteralPath "$out/owner.json" -Raw -Encoding UTF8 | ConvertFrom-Json
$writers=Get-Content -LiteralPath "$out/native/tb-home-pet-360/writers.json" -Raw -Encoding UTF8 | ConvertFrom-Json
$processes=@()
foreach($id in @($owner.pid,$writers.driver.pid,$writers.logcat.pid)) {
 $p=Get-CimInstance Win32_Process -Filter "ProcessId=$id"
 $processes+=@{pid=$id;present=[bool]$p;creation_date=if($p){$p.CreationDate.ToUniversalTime().ToString('o')}else{$null};executable=if($p){$p.ExecutablePath}else{$null};command_line=if($p){$p.CommandLine}else{$null}}
}
$adb='C:/Users/duongnx/AppData/Local/Android/Sdk/platform-tools/adb.exe'
$devices=& $adb devices -l
$adbExit=$LASTEXITCODE
$listeners=@(Get-NetTCPConnection -LocalPort 5556,5557 -State Listen -ErrorAction SilentlyContinue | Select-Object LocalPort,OwningProcess)
$configHash=(Get-FileHash -LiteralPath $owner.config -Algorithm SHA256).Hash.ToLower()
$result=@{
 at=(Get-Date).ToUniversalTime().ToString('o');scope='READ_ONLY_AFTER_INTERRUPTION'
 adb=@{command=@($adb,'devices','-l');exit_code=$adbExit;stdout=($devices -join "`n")}
 process_observations=$processes;listeners=$listeners
 owner_config=@{path=$owner.config;expected_sha256=$owner.config_hash;actual_sha256=$configHash;unchanged=($configHash -eq $owner.config_hash)}
 serial_present=[bool](($devices -join "`n") -match '(?m)^emulator-5556\s')
 flutter_lock_present=(Test-Path -LiteralPath 'D:/My Playground/PawMate/mobile/.day122-closure-flutter.lock')
 restore=@{decision='INCONCLUSIVE';settings_readback=$false;reason='Owned emulator disappeared after interrupted turn; no device available for settings readback. Absence is not restoration proof.'}
 prior_restore_attempt=@{source='Current turn tool output';exit_code=1;actual='Owner mismatch; no kill';exact_timestamp=$null;not_retried=$true}
 boot_attempts=1;build_attempts=1;additional_boot_or_kill=$false
 acceptance='BLOCKED';day123='NOT_STARTED'
}
[IO.File]::WriteAllText($file,($result | ConvertTo-Json -Depth 12),[Text.UTF8Encoding]::new($false))
Write-Output "Read-only observation saved; restore remains INCONCLUSIVE"
