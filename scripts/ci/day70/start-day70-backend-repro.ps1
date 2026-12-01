[CmdletBinding()]
param(
  [string]$Root = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
)

$ErrorActionPreference = 'Stop'
$output = Join-Path $Root 'output-evidence\day70'
$node = (Get-Command node -ErrorAction Stop).Source
$stdout = Join-Path $output 'day70-backend-repro.stdout.raw.txt'
$stderr = Join-Path $output 'day70-backend-repro.stderr.raw.txt'
Remove-Item -LiteralPath $stdout, $stderr -Force -ErrorAction SilentlyContinue
$previous = @{
  PORT = $env:PORT
  DATABASE_URL = $env:DATABASE_URL
  REDIS_URL = $env:REDIS_URL
}
try {
  $env:PORT = '3000'
  $env:DATABASE_URL = 'postgresql://pawmate@127.0.0.1:5432/pawmate?schema=public'
  $env:REDIS_URL = 'redis://127.0.0.1:6379'
  $process = Start-Process `
    -FilePath $node `
    -ArgumentList @('node_modules/tsx/dist/cli.mjs', 'src/index.ts') `
    -WorkingDirectory (Join-Path $Root 'backend') `
    -RedirectStandardOutput $stdout `
    -RedirectStandardError $stderr `
    -WindowStyle Hidden `
    -PassThru
}
finally {
  $env:PORT = $previous.PORT
  $env:DATABASE_URL = $previous.DATABASE_URL
  $env:REDIS_URL = $previous.REDIS_URL
}

$deadline = (Get-Date).AddSeconds(30)
$health = $null
do {
  Start-Sleep -Milliseconds 500
  try {
    $health = Invoke-WebRequest -UseBasicParsing `
      -Uri 'http://127.0.0.1:3000/health' `
      -TimeoutSec 2
  }
  catch {
    $health = $null
  }
} while (-not $health -and (Get-Date) -lt $deadline)

[ordered]@{
  schemaVersion = 1
  day = 70
  pid = $process.Id
  healthStatus = if ($health) { $health.StatusCode } else { 'FAIL' }
  stdout = 'output-evidence/day70/day70-backend-repro.stdout.raw.txt'
  stderr = 'output-evidence/day70/day70-backend-repro.stderr.raw.txt'
} | ConvertTo-Json
if (-not $health) { exit 1 }
