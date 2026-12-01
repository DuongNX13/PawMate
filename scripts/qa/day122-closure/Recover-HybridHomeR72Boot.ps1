# Narrow rollback for R72's pre-ADB deadlock. Never run on a booted target
# or after settings mutation. This is not a general emulator cleanup tool.
$ErrorActionPreference='Stop'
. "$PSScriptRoot/DeviceBootstrap.ps1"
$out=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../../../output-evidence/ui-v033-v034-runtime/day-122/closure-20261118-r72-hybrid-home'))
$report="$out/pre-adb-rollback.json"
if(Test-Path -LiteralPath $report){throw 'Rollback already recorded'}
foreach($entry in @('device-before.json','setup.json','native','manifest.json')){
 if(Test-Path -LiteralPath "$out/$entry"){throw "R72 advanced beyond pre-ADB rollback: $entry"}
}
$result=[IO.File]::ReadAllText("$out/runner-result.json")|ConvertFrom-Json
if($result.failure -ne 'Boot deadline' -or $result.cleanup -ne 'FAILED: Owned emulator console not proven; no broad kill'){throw 'Not the recorded R72 pre-ADB failure'}
$owner=[IO.File]::ReadAllText("$out/owner.json")|ConvertFrom-Json
$plan=[IO.File]::ReadAllText("$out/bootstrap-intent.json")|ConvertFrom-Json
if($plan.serial -ne 'emulator-5556' -or ($plan.args -join ' ') -cne '-avd PawMate_API_35 -port 5556 -read-only -no-snapshot-load -no-snapshot-save -gpu swiftshader_indirect -no-audio'){throw 'Wrong rollback target'}
$adb='C:/Users/duongnx/AppData/Local/Android/Sdk/platform-tools/adb.exe'
function AssertNoR72Console {
 $devices=Invoke-Day122BootstrapAdb $adb 'devices -l'
 if($devices -match '(?m)^emulator-5556\s' -or (Get-NetTCPConnection -LocalPort 5556,5557 -State Listen -ErrorAction SilentlyContinue)){throw '5556 console exists; pre-ADB rollback not applicable'}
 return $devices
}
$before=AssertNoR72Console
$parent=Get-Process -Id $owner.pid -ErrorAction Stop
$identity=Get-Day122BootstrapIdentity $parent $plan
$start=if($owner.start_time -is [DateTime]){$owner.start_time.ToUniversalTime()}else{[DateTimeOffset]::Parse($owner.start_time).UtcDateTime}
if($start.Ticks -ne $parent.StartTime.ToUniversalTime().Ticks -or $identity.command_line -cne $owner.command_line){throw 'Owner receipt does not match live parent'}
$sdk=Split-Path -Parent $owner.executable
$qemu=Join-Path $sdk 'qemu/windows-x86_64/qemu-system-x86_64.exe'
$crashpad=Join-Path $sdk 'crashpad_handler.exe'
$children=@(Get-CimInstance Win32_Process -Filter "ParentProcessId=$($parent.Id)" -ErrorAction Stop)
$targets=@($children|Where-Object {$_.ExecutablePath -eq $qemu -and $_.CommandLine.TrimEnd().EndsWith(($plan.args -join ' '),[StringComparison]::Ordinal)})
if($targets.Count -ne 1){throw 'Owned QEMU child not uniquely proven'}
$targets+=@($children|Where-Object {$_.ExecutablePath -eq $crashpad -and $_.CommandLine.Contains('--initial-client-data=')})
if(@($children|Where-Object {$_.Name -ne 'conhost.exe'}).Count -ne $targets.Count){throw 'Unidentified emulator descendant; stop cleanup'}
$handles=@()
foreach($target in $targets) {
 $handle=Get-Process -Id $target.ProcessId -ErrorAction Stop
 $null=$handle.Handle
 $live=Get-CimInstance Win32_Process -Filter "ProcessId=$($handle.Id)" -ErrorAction Stop
 if(-not $live -or $live.ParentProcessId -ne $parent.Id -or $live.CreationDate -ne $target.CreationDate -or $live.CommandLine -cne $target.CommandLine -or
    [Math]::Abs(($handle.StartTime.ToUniversalTime()-$live.CreationDate.ToUniversalTime()).Ticks) -ge 10 -or $handle.StartTime -lt $parent.StartTime){throw 'Child ownership changed; no kill'}
 $handles+=$handle
}
$null=$parent.Handle
$null=AssertNoR72Console
$null=Get-Day122BootstrapIdentity $parent $plan
# Use captured process handles only, never a broad name kill or an ADB reset.
foreach($handle in (@($handles)+@($parent))) {
 if(-not $handle.HasExited){$handle.Kill()}
 if(-not $handle.WaitForExit(5000)){throw "Owned process $($handle.Id) still active"}
}
$after=AssertNoR72Console
if(($before -match '(?m)^emulator-5554\s+device\s') -and ($after -notmatch '(?m)^emulator-5554\s+device\s')){throw 'Other emulator is no longer connected'}
if((Get-Day122ConfigHash $plan.config) -ne $plan.config_hash){throw 'AVD config changed'}
Write-Day122BootstrapJson $report @{
 decision='PASS_OWNED_RESOURCE_CLEANUP_ONLY';at=[DateTimeOffset]::UtcNow.ToString('o')
 failure_receipt='runner-result.json';settings_changed=$false;serial_absent=$true;ports_absent=$true
 avd_config_unchanged=$true;adb_before=$before;adb_after=$after;owner=$identity
 children=@($targets|Select-Object ProcessId,ParentProcessId,CreationDate,ExecutablePath)
}
Write-Output 'R72 pre-ADB owned handles closed; other emulator retained'
