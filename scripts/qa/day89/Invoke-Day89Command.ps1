param(
  [Parameter(Mandatory = $true)][string]$Name,
  [Parameter(Mandatory = $true)][string]$FilePath,
  [string[]]$Arguments = @(),
  [string]$WorkingDirectory = 'D:\mp\PawMate\mobile',
  [string]$EvidenceDirectory = 'D:\My Playground\PawMate\output-evidence\ui-v033-v034-runtime\day-89\windows'
)

$ErrorActionPreference = 'Stop'
New-Item -ItemType Directory -Force -Path $EvidenceDirectory | Out-Null
$stdoutPath = Join-Path $EvidenceDirectory "$Name.stdout.log"
$stderrPath = Join-Path $EvidenceDirectory "$Name.stderr.log"
$resultPath = Join-Path $EvidenceDirectory "$Name.result.json"
$startedAt = Get-Date
$stopwatch = [Diagnostics.Stopwatch]::StartNew()

Push-Location $WorkingDirectory
try {
  & $FilePath @Arguments 1> $stdoutPath 2> $stderrPath
  $exitCode = $LASTEXITCODE
} finally {
  Pop-Location
  $stopwatch.Stop()
}

$result = [ordered]@{
  schema_version = 1
  name = $Name
  command = $FilePath
  arguments = $Arguments
  working_directory = $WorkingDirectory
  started_at = $startedAt.ToString('o')
  finished_at = (Get-Date).ToString('o')
  duration_ms = $stopwatch.ElapsedMilliseconds
  exit_code = $exitCode
  stdout = $stdoutPath
  stderr = $stderrPath
  stdout_sha256 = (Get-FileHash -LiteralPath $stdoutPath -Algorithm SHA256).Hash.ToLowerInvariant()
  stderr_sha256 = (Get-FileHash -LiteralPath $stderrPath -Algorithm SHA256).Hash.ToLowerInvariant()
}
[IO.File]::WriteAllText(
  $resultPath,
  "$($result | ConvertTo-Json -Depth 5)`n",
  [Text.UTF8Encoding]::new($false)
)
[pscustomobject]$result | ConvertTo-Json -Depth 5
exit $exitCode

