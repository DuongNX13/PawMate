$ErrorActionPreference='Stop'
$out='D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/run-20261020-r1'
$target="$out/cleanup-host-validation.json"
if(Test-Path -LiteralPath $target){throw 'Immutable cleanup exists'}
$owner=Get-Content "$out/emulator-owner.json" -Raw|ConvertFrom-Json
$restore=Get-Content "$out/restore-validation.json" -Raw|ConvertFrom-Json
if($restore.decision-ne 'PASS'){throw 'Readback rollback absent'}
$process=Get-CimInstance Win32_Process -Filter "ProcessId=$($owner.pid)"
if($process){throw 'Owner PID present; identity must be reconciled, no blind kill'}
$qemu=@(Get-CimInstance Win32_Process -Filter "Name='qemu-system-x86_64.exe'")
if($qemu.Count){throw 'QEMU remains; inspect exact owner'}
$configHash=(Get-FileHash -LiteralPath $owner.config -Algorithm SHA256).Hash.ToLower()
if($configHash-ne $owner.config_hash){throw 'AVD config drift'}
$adb='C:/Users/duongnx/AppData/Local/Android/Sdk/platform-tools/adb.exe'
& $adb devices -l 1> "$out/cleanup-devices.stdout.log" 2> "$out/cleanup-devices.stderr.log"
$code=$LASTEXITCODE
$devices=[IO.File]::ReadAllText("$out/cleanup-devices.stdout.log")
if($code-ne 0 -or $devices-match '(?m)^emulator-5556\s'){throw 'Device absence not proven'}
if(Get-PSDrive P -ErrorAction SilentlyContinue){throw 'P drive mapping needs reconciliation'}
$writers=@(Get-CimInstance Win32_Process -Filter "Name='dart.exe'"|Where-Object{$_.CommandLine-match 'day122|flutter_tools.snapshot.+drive'})
if($writers.Count){throw 'Flutter writer remains'}
$value=@{decision='PASS';scope='Declared settings readback completed before device loss; owned runtime absent and read-only AVD config unchanged';settings_readback='restore-validation.json';owner=$owner;owner_pid_absent=$true;qemu_absent=$true;serial_absent=$true;avd_config_unchanged=$true;no_p_mapping=$true;no_flutter_writer=$true;shared_adb_retained=$true;persistent_userdata='Run used read-only/no-snapshot overlay; no new snapshot saved';limitation='Runtime was already absent when continuation inspected it. This script did not claim to issue emu kill; final device diagnostics and additional smoke steps were not completed.';at=(Get-Date).ToString('o')}
[IO.File]::WriteAllText($target,($value|ConvertTo-Json -Depth 9),[Text.UTF8Encoding]::new($false))
'Declared rollback and host cleanup verified; interruption retained'
