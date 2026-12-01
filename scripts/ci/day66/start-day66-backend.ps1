param(
  [string]$Root = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path,
  [int]$TimeoutSeconds = 30
)

$ErrorActionPreference = 'Stop'
$backend = Join-Path $Root 'backend'
$output = Join-Path $Root 'output-evidence\day66'
$stdoutPath = Join-Path $output 'backend.stdout.raw.txt'
$stderrPath = Join-Path $output 'backend.stderr.raw.txt'
$runtimePath = Join-Path $output 'backend-runtime.json'
$node = (Get-Command node -ErrorAction Stop).Source
$curl = 'C:\Windows\System32\curl.exe'
$tsx = Join-Path $backend 'node_modules\tsx\dist\cli.mjs'
$tsxArgument = 'node_modules/tsx/dist/cli.mjs'
New-Item -ItemType Directory -Force -Path $output | Out-Null

if (-not (Test-Path -LiteralPath $tsx)) {
  throw "tsx entrypoint is missing: $tsx"
}
if (-not (Test-Path -LiteralPath $curl)) {
  throw "curl executable is missing: $curl"
}

$listener = Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue
if ($listener) {
  throw "Port 3000 is already owned by PID $($listener.OwningProcess); refusing to reuse an unowned backend."
}

Remove-Item -LiteralPath $stdoutPath, $stderrPath -Force -ErrorAction SilentlyContinue
$startedAt = Get-Date
$process = Start-Process `
  -FilePath $node `
  -ArgumentList @($tsxArgument, 'src/index.ts') `
  -WorkingDirectory $backend `
  -RedirectStandardOutput $stdoutPath `
  -RedirectStandardError $stderrPath `
  -WindowStyle Hidden `
  -PassThru

$healthBody = $null
$healthStatus = $null
$deadline = $startedAt.AddSeconds($TimeoutSeconds)
while ((Get-Date) -lt $deadline) {
  if ($process.HasExited) {
    $stderr = if (Test-Path -LiteralPath $stderrPath) {
      Get-Content -Raw -LiteralPath $stderrPath
    } else {
      ''
    }
    throw "Backend exited before health check; PID=$($process.Id), exit=$($process.ExitCode), stderr=$stderr"
  }
  try {
    $probe = & $curl --noproxy '*' --max-time 3 -sS -w "`n%{http_code}" 'http://127.0.0.1:3000/health' 2>$null
    $probeLines = @($probe | ForEach-Object { "$_" })
    $healthStatus = [int]($probeLines[-1])
    $healthBody = ($probeLines[0..($probeLines.Count - 2)] -join "`n")
    if ($healthStatus -eq 200 -and $healthBody -match '"status"\s*:\s*"ok"') {
      break
    }
  } catch {
    Start-Sleep -Milliseconds 500
  }
}

if ($healthStatus -ne 200 -or $healthBody -notmatch '"status"\s*:\s*"ok"') {
  throw "Backend did not pass /health within $TimeoutSeconds seconds."
}

$healthBody | Set-Content -LiteralPath (Join-Path $output 'backend-health.raw.json') -Encoding UTF8
$nodeVersion = (& $node --version).Trim()
$listener = Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction Stop
$runtime = [ordered]@{
  status = 'PASS'
  testOnly = $true
  rootProcessId = $process.Id
  listenerProcessId = $listener.OwningProcess
  startedAt = $startedAt.ToString('o')
  healthVerifiedAt = (Get-Date).ToString('o')
  node = $node
  nodeVersion = $nodeVersion
  endpoint = 'http://127.0.0.1:3000/health'
  statusCode = $healthStatus
  response = ConvertFrom-Json $healthBody
}
$runtime | ConvertTo-Json -Depth 5 | Set-Content -LiteralPath $runtimePath -Encoding UTF8
$runtime | ConvertTo-Json -Depth 5

$listenerProcess = Get-CimInstance Win32_Process -Filter "ProcessId=$($runtime.listenerProcessId)"
if (-not $listenerProcess -or $listenerProcess.CommandLine -notmatch 'PawMate.*backend|backend.*PawMate|src[/\\]index\.ts') {
  throw "Backend listener ownership mismatch: listener $($runtime.listenerProcessId) is not the Day66 backend process."
}
