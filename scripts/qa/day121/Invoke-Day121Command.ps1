param(
  [Parameter(Mandatory=$true)][ValidatePattern('^[a-z0-9-]+$')][string]$Name,
  [Parameter(Mandatory=$true)][string]$Executable,
  [Parameter(Mandatory=$true)][string[]]$CommandArgs,
  [string]$WorkingDirectory='D:/mp/PawMate/mobile',
  [string]$CaptureDirectory
)
$ErrorActionPreference='Stop'
$root='D:/My Playground/PawMate'
$out=Join-Path $root 'output-evidence/ui-v033-v034-runtime/day-121/run-20261019-r1'
foreach($suffix in @('result.json','stdout.log','stderr.log')) {
  if(Test-Path -LiteralPath (Join-Path $out "$Name.$suffix")){throw 'Immutable receipt already exists'}
}
if($CaptureDirectory) {
  if(Test-Path -LiteralPath (Join-Path $out $CaptureDirectory)){throw 'Fresh capture directory required'}
  $env:D121_SCREENSHOTS=Join-Path $out $CaptureDirectory
  Push-Location $root
  try {
    $env:D121_SOURCE_FINGERPRINT=& node --input-type=module -e "import {inventory} from './scripts/qa/day113/reconcile.mjs';import {fingerprint} from './scripts/qa/day116/evidence.mjs';process.stdout.write(fingerprint(inventory()));"
    if($LASTEXITCODE -ne 0){throw 'Fingerprint failed'}
  } finally {Pop-Location}
}
$started=Get-Date
$stdout=Join-Path $out "$Name.stdout.log"
$stderr=Join-Path $out "$Name.stderr.log"
Push-Location $WorkingDirectory
try {
  & $Executable @CommandArgs 1> $stdout 2> $stderr
  $code=$LASTEXITCODE
} finally {Pop-Location}
$receipt=[ordered]@{name=$Name;command=@($Executable)+$CommandArgs;working_directory=$WorkingDirectory;started_at=$started.ToString('o');finished_at=(Get-Date).ToString('o');exit_code=$code;stdout=$stdout;stderr=$stderr}
[IO.File]::WriteAllText((Join-Path $out "$Name.result.json"),($receipt|ConvertTo-Json -Depth 8),[Text.UTF8Encoding]::new($false))
$receipt|ConvertTo-Json -Depth 8
exit $code
