param(
 [Parameter(Mandatory)][ValidateSet('Check','Run')][string]$Mode,
 [switch]$OperatorReady
)
$ErrorActionPreference='Stop'
if($PSVersionTable.PSEdition -ne 'Desktop'){throw 'Run with Windows PowerShell 5.1 (powershell.exe)'}
if($Mode -eq 'Run' -and -not $OperatorReady){throw 'Operator must be available before boot'}
$repo=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../../..'))
$runs=Join-Path $repo 'output-evidence/ui-v033-v034-runtime/day-122'
$out=Join-Path $runs 'closure-20261118-r72-hybrid-home'
$adb='C:/Users/duongnx/AppData/Local/Android/Sdk/platform-tools/adb.exe'
$device=Join-Path $PSScriptRoot 'DeviceHybridHomeR72.ps1'
$journey=Join-Path $PSScriptRoot 'hybrid-home-native-r72.mjs'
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
if(Test-Path -LiteralPath $out){throw 'R72 root already exists; do not replay'}
$prior=ReadJson (Join-Path $runs 'closure-20261118-r71-hybrid-home-c1/cleanup.json')
if($prior.decision -ne 'PASS' -or -not $prior.settings_restored_readback -or -not $prior.serial_absent){throw 'Prior cleanup is not verified'}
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
 run='closure-r72-home-pet';operator_ready=$true;max_boots=1;journey='TB-HOME-PET'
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
 & $node $journey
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
if($primary -or $cleanup -ne 'PASS'){throw "R72 primary: $primary; cleanup: $cleanup"}
Write-Output 'R72 capture closed; manual video review is still required'
