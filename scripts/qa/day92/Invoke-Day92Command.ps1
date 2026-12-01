param(
  [Parameter(Mandatory = $true)][string]$Name,
  [Parameter(Mandatory = $true)][string]$FilePath,
  [string[]]$Arguments = @(),
  [Parameter(Mandatory = $true)][string]$WorkingDirectory,
  [string]$EvidenceDirectory = 'D:\My Playground\PawMate\output-evidence\ui-v033-v034-runtime\day-92\windows'
)
$ErrorActionPreference = 'Stop'
New-Item -ItemType Directory -Force -Path $EvidenceDirectory | Out-Null
$stdout = Join-Path $EvidenceDirectory "$Name.stdout.log"
$stderr = Join-Path $EvidenceDirectory "$Name.stderr.log"
$started = Get-Date
$watch = [Diagnostics.Stopwatch]::StartNew()
$process = Start-Process -FilePath $FilePath -ArgumentList $Arguments `
  -WorkingDirectory $WorkingDirectory -RedirectStandardOutput $stdout `
  -RedirectStandardError $stderr -NoNewWindow -Wait -PassThru
$watch.Stop()
$result = [ordered]@{
  schema_version = 1; name = $Name; command = $FilePath; arguments = $Arguments
  working_directory = $WorkingDirectory; started_at = $started.ToString('o')
  finished_at = (Get-Date).ToString('o'); duration_ms = $watch.ElapsedMilliseconds
  exit_code = $process.ExitCode; stdout = $stdout; stderr = $stderr
  stdout_sha256 = (Get-FileHash $stdout -Algorithm SHA256).Hash.ToLowerInvariant()
  stderr_sha256 = (Get-FileHash $stderr -Algorithm SHA256).Hash.ToLowerInvariant()
}
[IO.File]::WriteAllText((Join-Path $EvidenceDirectory "$Name.result.json"), "$($result | ConvertTo-Json -Depth 6)`n", [Text.UTF8Encoding]::new($false))
$result | ConvertTo-Json -Depth 6
exit $process.ExitCode
