[CmdletBinding()]
param(
  [string]$WorkspaceRoot = 'D:\My Playground',
  [string]$EvidenceDirectory = 'D:\My Playground\PawMate\output-evidence\ui-v033-v034-runtime\day-83\windows'
)

$ErrorActionPreference = 'Stop'
New-Item -ItemType Directory -Force -Path $EvidenceDirectory | Out-Null
$stdoutPath = Join-Path $EvidenceDirectory 'android-debug-build-subst.stdout.log'
$stderrPath = Join-Path $EvidenceDirectory 'android-debug-build-subst.stderr.log'
$resultPath = Join-Path $EvidenceDirectory 'android-debug-build-subst.result.json'
$before = @(& cmd.exe /c subst)
$pMappingBefore = @($before | Where-Object { $_ -match '^P:\\:' })
if ($pMappingBefore.Count -gt 0) {
  throw "P: is already mapped; refusing to replace an existing runtime mapping: $pMappingBefore"
}

$startedAt = Get-Date
$stopwatch = [System.Diagnostics.Stopwatch]::StartNew()
$mappingCreated = $false
$exitCode = 1
try {
  & cmd.exe /c subst P: "$WorkspaceRoot"
  if ($LASTEXITCODE -ne 0) { throw "subst P: failed with exit $LASTEXITCODE" }
  $mappingCreated = $true
  $mapping = @(& cmd.exe /c subst | Where-Object { $_ -match '^P:\\:' })
  if ($mapping.Count -ne 1 -or $mapping[0] -notmatch [regex]::Escape($WorkspaceRoot)) {
    throw "P: mapping verification failed: $mapping"
  }

  Push-Location 'P:\PawMate\mobile'
  try {
    & 'P:\tools\flutter\bin\flutter.bat' build apk --debug --no-pub 1> $stdoutPath 2> $stderrPath
    $exitCode = $LASTEXITCODE
  } finally {
    Pop-Location
  }
} finally {
  $stopwatch.Stop()
  if ($mappingCreated) {
    & cmd.exe /c subst P: /D | Out-Null
  }
}

$pMappingAfter = @(& cmd.exe /c subst | Where-Object { $_ -match '^P:\\:' })
$apkPath = Join-Path $WorkspaceRoot 'PawMate\mobile\build\app\outputs\flutter-apk\app-debug.apk'
$apkExists = Test-Path -LiteralPath $apkPath -PathType Leaf
$result = [ordered]@{
  schema_version = 1
  name = 'android-debug-build-subst'
  command = 'P:\tools\flutter\bin\flutter.bat build apk --debug --no-pub'
  working_directory = 'P:\PawMate\mobile'
  started_at = $startedAt.ToString('o')
  finished_at = (Get-Date).ToString('o')
  duration_ms = $stopwatch.ElapsedMilliseconds
  exit_code = $exitCode
  subst_before = $pMappingBefore
  subst_after = $pMappingAfter
  rollback_pass = $pMappingAfter.Count -eq 0
  stdout = $stdoutPath
  stderr = $stderrPath
  stdout_sha256 = if (Test-Path $stdoutPath) { (Get-FileHash $stdoutPath -Algorithm SHA256).Hash.ToLowerInvariant() } else { $null }
  stderr_sha256 = if (Test-Path $stderrPath) { (Get-FileHash $stderrPath -Algorithm SHA256).Hash.ToLowerInvariant() } else { $null }
  apk = [ordered]@{
    path = $apkPath
    exists = $apkExists
    bytes = if ($apkExists) { (Get-Item $apkPath).Length } else { 0 }
    sha256 = if ($apkExists) { (Get-FileHash $apkPath -Algorithm SHA256).Hash.ToLowerInvariant() } else { $null }
  }
}
$result | ConvertTo-Json -Depth 6 | Set-Content -LiteralPath $resultPath -Encoding utf8
$result | ConvertTo-Json -Depth 6
if ($exitCode -ne 0 -or -not $apkExists -or $pMappingAfter.Count -ne 0) { exit 1 }
