param(
  [string]$EvidenceRoot = 'D:\My Playground\PawMate\output-evidence\security\day-132\local-regression-20260925'
)

$ErrorActionPreference = 'Stop'
$repo = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
$backend = Join-Path $repo 'backend'
if (-not (Test-Path -LiteralPath (Join-Path $backend 'node_modules') -PathType Container)) {
  throw 'Backend dependencies are not installed; no package operation will be attempted.'
}
New-Item -ItemType Directory -Path $EvidenceRoot -Force | Out-Null
$checks = @(
  @{ name = 'build'; cwd = $backend; exe = 'npm.cmd'; arguments = @('run', 'build') },
  @{ name = 'lint'; cwd = $backend; exe = 'npm.cmd'; arguments = @('run', 'lint') },
  @{ name = 'prisma-validate'; cwd = $backend; exe = 'npm.cmd'; arguments = @('run', 'prisma:validate') },
  @{ name = 'production-audit'; cwd = $backend; exe = 'npm.cmd'; arguments = @('audit', '--omit=dev', '--audit-level=high') },
  @{ name = 'coverage'; cwd = $backend; exe = 'npm.cmd'; arguments = @('run', 'test:coverage') },
  @{ name = 'day132-harness-tests'; cwd = $repo; exe = 'node.exe'; arguments = @('--test', 'scripts/qa/day132/validate-prelaunch-main-authorization.test.mjs', 'scripts/qa/day132/validate-live-target.test.mjs', 'scripts/qa/day132/run-chat-media-migration-dry-run.test.mjs') },
  @{ name = 'day132-validator-self-test'; cwd = $repo; exe = 'node.exe'; arguments = @('scripts/qa/day132/validate-day132-live.mjs', '--self-test') },
  @{ name = 'day132-manifest-verify'; cwd = $repo; exe = 'node.exe'; arguments = @('scripts/qa/day132/validate-day132-live.mjs', '--verify-manifest', 'd132-20260925-live-a5') }
)
$results = @()
foreach ($check in $checks) {
  $stdout = Join-Path $EvidenceRoot "$($check.name).stdout.log"
  $stderr = Join-Path $EvidenceRoot "$($check.name).stderr.log"
  $started = (Get-Date).ToUniversalTime().ToString('o')
  Push-Location $check.cwd
  try {
    & $check.exe @($check.arguments) 1> $stdout 2> $stderr
    $code = $LASTEXITCODE
  } finally {
    Pop-Location
  }
  $results += [ordered]@{
    name = $check.name
    command = "$($check.exe) $($check.arguments -join ' ')"
    cwd = $check.cwd.Replace('\', '/')
    startedAt = $started
    endedAt = (Get-Date).ToUniversalTime().ToString('o')
    exitCode = $code
    stdout = [IO.Path]::GetFileName($stdout)
    stderr = [IO.Path]::GetFileName($stderr)
  }
  if ($code -ne 0) { break }
}
$result = [ordered]@{
  verdict = if ($results.Count -eq $checks.Count -and @($results | Where-Object { $_.exitCode -ne 0 }).Count -eq 0) { 'PASS' } else { 'FAIL' }
  results = $results
}
$result | ConvertTo-Json -Depth 6 | Set-Content -LiteralPath (Join-Path $EvidenceRoot 'backend-regression.json') -Encoding utf8
$result | ConvertTo-Json -Depth 6
if ($result.verdict -ne 'PASS') { exit 1 }
