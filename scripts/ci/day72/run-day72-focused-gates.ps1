[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'
$repo = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
$mobile = Join-Path $repo 'mobile'
$backend = Join-Path $repo 'backend'
$output = Join-Path $repo 'output-evidence\day72'
$flutter = Join-Path $repo 'scripts\dev\pawmate-flutter.ps1'
$resultPath = Join-Path $output 'day72-focused-gates-result.json'

function Invoke-Gate {
  param(
    [string]$Id,
    [string]$WorkingDirectory,
    [scriptblock]$Command
  )
  $rawPath = Join-Path $output "day72-$Id.raw.txt"
  $startedAt = Get-Date
  Push-Location $WorkingDirectory
  try {
    $previousPreference = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    & $Command 2>&1 | Tee-Object -FilePath $rawPath | Out-Null
    $exitCode = $LASTEXITCODE
    $ErrorActionPreference = $previousPreference
  } finally {
    Pop-Location
  }
  return [ordered]@{
    id = $Id
    status = if ($exitCode -eq 0) { 'PASS' } else { 'FAIL' }
    exitCode = $exitCode
    startedAt = $startedAt.ToString('o')
    finishedAt = (Get-Date).ToString('o')
    rawLog = "output-evidence/day72/day72-$Id.raw.txt"
    rawLogBytes = (Get-Item -LiteralPath $rawPath).Length
    rawLogSha256 = (
      Get-FileHash -LiteralPath $rawPath -Algorithm SHA256
    ).Hash.ToLowerInvariant()
  }
}

$gates = @()
$gates += Invoke-Gate `
  -Id 'backend-focused' `
  -WorkingDirectory $backend `
  -Command {
    & npm.cmd test -- --runInBand `
      tests/adoption.repository.test.ts `
      tests/adoption.service.test.ts `
      tests/adoption.routes.test.ts
  }
$gates += Invoke-Gate `
  -Id 'mobile-day72-affected' `
  -WorkingDirectory $mobile `
  -Command {
    & $flutter test --no-pub `
      test/app/router/app_route_registry_test.dart `
      test/app/router/app_router_contract_test.dart `
      test/app/router/auth_route_guard_test.dart `
      test/features/adoption/adoption_request_chat_api_test.dart `
      test/features/adoption/day72_my_adoption_requests_provider_test.dart `
      test/features/adoption/day72_my_adoption_requests_screen_test.dart `
      test/visual/day54_adoption_golden_test.dart
  }
$gates += Invoke-Gate `
  -Id 'mobile-adoption-module' `
  -WorkingDirectory $mobile `
  -Command { & $flutter test --no-pub test/features/adoption }

$status = if (@($gates | Where-Object status -eq 'FAIL').Count -eq 0) {
  'PASS'
} else {
  'FAIL'
}
$result = [ordered]@{
  schemaVersion = 1
  day = 72
  status = $status
  attemptKind = 'FINAL_FOCUSED_RETEST'
  retries = 0
  gates = $gates
  generatedAt = (Get-Date).ToString('o')
}
[System.IO.File]::WriteAllText(
  $resultPath,
  "$($result | ConvertTo-Json -Depth 8)$([Environment]::NewLine)",
  [System.Text.UTF8Encoding]::new($false)
)
$result | ConvertTo-Json -Depth 8
if ($status -ne 'PASS') { exit 1 }
