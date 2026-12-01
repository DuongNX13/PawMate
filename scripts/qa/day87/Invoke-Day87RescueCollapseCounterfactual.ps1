param(
  [string]$RepositoryRoot = (Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path,
  [string]$FlutterPath = 'D:\mp\tools\flutter\bin\flutter.bat'
)

$ErrorActionPreference = 'Stop'
$evidence = Join-Path $RepositoryRoot 'output-evidence/ui-v033-v034-runtime/day-87/windows'
$source = Join-Path $RepositoryRoot 'mobile/lib/features/rescue/presentation/rescue_home_screen.dart'
$rollback = Join-Path $evidence 'rollback/mobile__lib__features__rescue__presentation__rescue_home_screen.dart'
$backup = Join-Path $evidence 'rescue-home-current-before-counterfactual.dart'
$stdout = Join-Path $evidence 'red-before-rescue-collapse.stdout.log'
$stderr = Join-Path $evidence 'red-before-rescue-collapse.stderr.log'
$resultPath = Join-Path $evidence 'red-before-rescue-collapse.result.json'
$arguments = @(
  'test',
  '--no-pub',
  'test/features/rescue/rescue_home_live_screen_test.dart',
  '--plain-name',
  'browse-enabled home renders real cases and privacy-safe map'
)
$startedAt = Get-Date
$stopwatch = [System.Diagnostics.Stopwatch]::StartNew()

Copy-Item -LiteralPath $source -Destination $backup -Force
try {
  Copy-Item -LiteralPath $rollback -Destination $source -Force
  Push-Location (Join-Path $RepositoryRoot 'mobile')
  try {
    & $FlutterPath @arguments 1> $stdout 2> $stderr
    $exitCode = $LASTEXITCODE
  } finally {
    Pop-Location
  }
} finally {
  Copy-Item -LiteralPath $backup -Destination $source -Force
  $stopwatch.Stop()
}

$restored = (Get-FileHash -LiteralPath $source -Algorithm SHA256).Hash -eq
  (Get-FileHash -LiteralPath $backup -Algorithm SHA256).Hash
$result = [ordered]@{
  schema_version = 1
  name = 'red-before-rescue-collapse'
  command = $FlutterPath
  arguments = $arguments
  working_directory = (Join-Path $RepositoryRoot 'mobile')
  started_at = $startedAt.ToString('o')
  finished_at = (Get-Date).ToString('o')
  duration_ms = $stopwatch.ElapsedMilliseconds
  exit_code = $exitCode
  controlled_mutation = 'Restore pre-Day87 Rescue home source while retaining the new collapsed-preview assertion.'
  production_source_restored = $restored
  stdout = $stdout
  stderr = $stderr
  stdout_sha256 = (Get-FileHash -LiteralPath $stdout -Algorithm SHA256).Hash.ToLowerInvariant()
  stderr_sha256 = (Get-FileHash -LiteralPath $stderr -Algorithm SHA256).Hash.ToLowerInvariant()
}
$result | ConvertTo-Json -Depth 5 | Set-Content -LiteralPath $resultPath -Encoding utf8
$result | ConvertTo-Json -Depth 5

if (-not $restored) { throw 'The Day87 Rescue source was not restored after the counterfactual.' }
if ($exitCode -eq 0) { throw 'The controlled pre-fix implementation unexpectedly passed.' }
