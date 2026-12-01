param(
 [Parameter(Mandatory)][ValidateSet('Check','Run','Probe')][string]$Mode,
 [switch]$OperatorReady
)
$ErrorActionPreference='Stop'
if($PSVersionTable.PSEdition -ne 'Desktop'){throw 'Run with Windows PowerShell 5.1 (powershell.exe)'}
if($Mode -eq 'Run' -and -not $OperatorReady){throw 'Operator must be available before boot'}
$readinessOnly=$Mode -eq 'Probe'
if($readinessOnly -and $OperatorReady){throw 'Probe does not admit operator input'}
$repo=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../../..'))
$runs=Join-Path $repo 'output-evidence/ui-v033-v034-runtime/day-122'
$runDir=if($readinessOnly){'closure-20261118-r75-readiness'}else{'closure-20261118-r74-hybrid-home'}
$runId=if($readinessOnly){'closure-r75-passive-readiness'}else{'closure-r74-home-pet'}
$out=Join-Path $runs $runDir
$adb='C:/Users/duongnx/AppData/Local/Android/Sdk/platform-tools/adb.exe'
$device=Join-Path $PSScriptRoot 'DeviceHybridHomeR74.ps1'
$journey=Join-Path $PSScriptRoot 'hybrid-home-native-r74.mjs'
$node=(Get-Command node.exe -CommandType Application | Select-Object -First 1).Source
function ReadJson($file) {
 [IO.File]::ReadAllText($file)|ConvertFrom-Json
}
function WriteNew($file,$value) {
 $stream=[IO.File]::Open($file,[IO.FileMode]::CreateNew)
 try {
  $bytes=[Text.UTF8Encoding]::new($false).GetBytes(($value|ConvertTo-Json -Depth 10))
  $stream.Write($bytes,0,$bytes.Length)
 } finally {$stream.Dispose()}
}
if(Test-Path -LiteralPath $out){throw 'Selected run root already exists; do not replay'}
$prior=ReadJson (Join-Path $runs 'closure-20261118-r71-hybrid-home-c1/cleanup.json')
if($prior.decision -ne 'PASS' -or -not $prior.settings_restored_readback -or -not $prior.serial_absent){throw 'R71 cleanup is not verified'}
$last=ReadJson (Join-Path $runs 'closure-20261118-r73-boot-only-c1/result.json')
$avdHash=(Get-FileHash -LiteralPath 'C:/Users/duongnx/.android/avd/PawMate_API_35.avd/config.ini' -Algorithm SHA256).Hash
if($last.primary_failure -or $last.boot.boot_completed -ne '1' -or $last.boot.api -ne '35' -or $last.boot.serial -ne 'emulator-5556' -or
 $last.boot.avd -ne 'PawMate_API_35' -or $last.cleanup.decision -ne 'PASS' -or $last.cleanup.owner.config_hash -ne $avdHash -or
 ($last.cleanup.owner.args -join ' ') -notmatch ' -crash-report-mode never$'){throw 'R73 boot-only c1 proof/config mismatch'}
$null=Get-Command ffmpeg.exe,ffprobe.exe -CommandType Application
foreach($file in @($adb,'C:/Users/duongnx/AppData/Local/Android/Sdk/emulator/emulator.exe','D:/flutter/bin/flutter.bat','C:/Users/duongnx/.android/avd/PawMate_API_35.avd/config.ini')) {
 if(-not [IO.File]::Exists($file)){throw "Missing pinned tool or AVD config: $file"}
}
$parseTokens=$null;$parseErrors=$null
$null=[Management.Automation.Language.Parser]::ParseFile($device,[ref]$parseTokens,[ref]$parseErrors)
if($parseErrors.Count){throw "Device script syntax invalid: $parseErrors"}
& $node --check $journey
if($LASTEXITCODE -ne 0){throw 'Journey syntax invalid'}
$proof=& $node (Join-Path $PSScriptRoot 'hybrid-home-preflight.mjs') --verify
if($LASTEXITCODE -ne 0){throw 'Pinned host inputs failed verification'}
$inventory=& $adb devices -l
if($LASTEXITCODE -ne 0 -or (($inventory -join "`n") -match '(?m)^emulator-5556\s')){throw 'Cannot claim serial 5556'}
if(Get-NetTCPConnection -LocalPort 5556,5557 -State Listen -ErrorAction SilentlyContinue){throw 'Owned serial ports occupied'}
$budgetModule=([Uri]::new((Join-Path $PSScriptRoot 'hybrid-home-preflight.mjs'))).AbsoluteUri
function CheckBootBudget($deadline) {
 $result=& $node --input-type=module -e "import {requireHybridStartBudget} from '$budgetModule'; console.log(JSON.stringify(requireHybridStartBudget({nowMs:Date.now(),deadlineMs:Number(process.argv[1]),stage:'beforeBoot'})))" -- $deadline.ToUnixTimeMilliseconds()
 if($LASTEXITCODE -ne 0){throw 'Boot budget rejected'}
 return ($result|ConvertFrom-Json)
}
if($Mode -eq 'Check'){
 $null=CheckBootBudget ([DateTimeOffset]::UtcNow.AddMinutes(12))
 Write-Output 'CHECK_OK: pins, budget and runtime dependencies verified, no emulator started'
 return
}

# Allocate time only after static checks. Capture proof and budget before boot.
$null=New-Item -ItemType Directory -Path $out -ErrorAction Stop
WriteNew (Join-Path $out 'host-preflight.json') ($proof|ConvertFrom-Json)
[IO.File]::Copy((Join-Path $runs 'closure-20261110-r26/apk.json'),(Join-Path $out 'apk.json'),$false)
$start=[DateTimeOffset]::UtcNow
$deadline=$start.AddMinutes(12)
WriteNew (Join-Path $out 'native-authority.json') @{
 run=$runId;operator_ready=[bool]$OperatorReady;readiness_only=$readinessOnly;max_boots=1;journey='TB-HOME-PET'
 start=$start.ToString('o');deadline=$deadline.ToString('o');serial='emulator-5556'
}
WriteNew (Join-Path $out 'boot-admission.json') (CheckBootBudget $deadline)
$primary=$null;$cleanup=$null
try {
 & $device -Phase Start -EvidenceRoot $out
 & $device -Phase Setup -EvidenceRoot $out
 # Preserve Node stderr and use exit status; WinPS 5.1 generates ErrorRecords
 # for native stderr even when the process exits successfully.
 $ErrorActionPreference='Continue'
 if($readinessOnly){ & $node $journey --readiness-only }else{ & $node $journey }
 $code=$LASTEXITCODE
 $ErrorActionPreference='Stop'
 if($code -ne 0){throw "Native journey exited $code"}
} catch {$primary=$_.ToString()} finally {
 $ErrorActionPreference='Stop'
 try {
  if(Test-Path -LiteralPath (Join-Path $out 'owner.json')){
   & $device -Phase RestoreStop -EvidenceRoot $out
   $cleanup=(ReadJson (Join-Path $out 'cleanup.json')).decision
  } elseif(Test-Path -LiteralPath (Join-Path $out 'bootstrap-failure.json')){
   $cleanup='SEE_BOOTSTRAP_ROLLBACK_RECEIPT'
  } else {$cleanup='NO_OWNER_CREATED'}
 } catch {$cleanup='FAILED: '+$_.ToString()}
 WriteNew (Join-Path $out 'runner-result.json') @{failure=$primary;cleanup=$cleanup;at=[DateTimeOffset]::UtcNow.ToString('o')}
}
if($primary -or $cleanup -ne 'PASS'){throw "$runId primary: $primary; cleanup: $cleanup"}
if($readinessOnly){Write-Output 'R75 readiness closed; no input or video; NOT_RUN for TalkBack acceptance'}
else{Write-Output 'R74 capture closed; manual video review is still required'}
