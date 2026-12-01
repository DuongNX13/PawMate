param(
  [Parameter(Mandatory=$true)][string]$Name,
  [Parameter(Mandatory=$true)][string]$FilePath,
  [string[]]$Arguments=@(),
  [string]$WorkingDirectory='D:/mp/PawMate/mobile',
  [string]$EvidenceDirectory='D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-116/run-20261013-r1',
  [string]$CaptureDirectory=''
)
$ErrorActionPreference='Stop'
foreach ($suffix in @('stdout.log','stderr.log','result.json')) {
  if (Test-Path -LiteralPath (Join-Path $EvidenceDirectory "$Name.$suffix")) { throw 'Fresh command name required' }
}
$previousCapture=$env:D116_SCREENSHOTS
$started=(Get-Date).ToString('o')
Push-Location $WorkingDirectory
try {
  if ($CaptureDirectory) { $env:D116_SCREENSHOTS=$CaptureDirectory } else { Remove-Item Env:D116_SCREENSHOTS -ErrorAction SilentlyContinue }
  & $FilePath @Arguments 1> (Join-Path $EvidenceDirectory "$Name.stdout.log") 2> (Join-Path $EvidenceDirectory "$Name.stderr.log")
  $code=$LASTEXITCODE
} finally {
  Pop-Location
  if ($null -eq $previousCapture) { Remove-Item Env:D116_SCREENSHOTS -ErrorAction SilentlyContinue } else { $env:D116_SCREENSHOTS=$previousCapture }
}
$result=[ordered]@{name=$Name;command=@($FilePath)+$Arguments;working_directory=$WorkingDirectory;started_at=$started;finished_at=(Get-Date).ToString('o');exit_code=$code;stdout=(Join-Path $EvidenceDirectory "$Name.stdout.log");stderr=(Join-Path $EvidenceDirectory "$Name.stderr.log")}
[IO.File]::WriteAllText((Join-Path $EvidenceDirectory "$Name.result.json"),($result|ConvertTo-Json -Depth 6),[Text.UTF8Encoding]::new($false))
$result|ConvertTo-Json -Depth 6
exit $code
