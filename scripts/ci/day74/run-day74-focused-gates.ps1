[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
$mobile = Join-Path $root 'mobile'
$backend = Join-Path $root 'backend'
$output = Join-Path $root 'output-evidence\day74'
$flutter = Join-Path $root 'scripts\dev\pawmate-flutter.ps1'

function Invoke-Gate([string]$Id, [string]$WorkingDirectory, [scriptblock]$Command) {
  $rawPath = Join-Path $output "day74-$Id.raw.txt"
  $startedAt = Get-Date
  Push-Location $WorkingDirectory
  try {
    $previous = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    & $Command 2>&1 | Tee-Object -FilePath $rawPath | Out-Null
    $exitCode = $LASTEXITCODE
    $ErrorActionPreference = $previous
  } finally {
    Pop-Location
  }
  return [ordered]@{
    id = $Id
    status = if ($exitCode -eq 0) { 'PASS' } else { 'FAIL' }
    exitCode = $exitCode
    startedAt = $startedAt.ToString('o')
    finishedAt = (Get-Date).ToString('o')
    rawLog = "output-evidence/day74/day74-$Id.raw.txt"
    rawLogSha256 = (
      Get-FileHash -LiteralPath $rawPath -Algorithm SHA256
    ).Hash.ToLowerInvariant()
  }
}
New-Item -ItemType Directory -Path $output -Force | Out-Null
$gates = @()
$gates += Invoke-Gate 'mobile-affected' $mobile {
  & $flutter test --no-pub `
    test/features/auth `
    test/features/pets `
    test/features/profile `
    test/features/health `
    test/features/rescue `
    test/features/adoption
}
$gates += Invoke-Gate 'flutter-analyze' $mobile {
  & $flutter analyze --no-pub
}
$gates += Invoke-Gate 'backend-affected' $backend {
  & npm.cmd test -- `
    --runInBand `
    tests/auth.routes.test.ts `
    tests/pet.routes.test.ts `
    tests/phase1.integration.test.ts `
    tests/rescue.routes.test.ts `
    tests/adoption.routes.test.ts
}
$gates += Invoke-Gate 'backend-lint' $backend {
  & npm.cmd run lint -- --quiet
}
$gates += Invoke-Gate 'backend-build' $backend {
  & npm.cmd run build
}
$status = if (@($gates | Where-Object status -eq 'FAIL').Count -eq 0) {
  'PASS'
} else {
  'FAIL'
}
$result = [ordered]@{
  schemaVersion = 1
  day = 74
  status = $status
  attempt = 'FIRST'
  retries = 0
  generatedAt = (Get-Date).ToString('o')
  gates = $gates
}
[System.IO.File]::WriteAllText(
  (Join-Path $output 'day74-focused-gates-result.json'),
  "$($result | ConvertTo-Json -Depth 10)`n",
  [System.Text.UTF8Encoding]::new($false)
)
$result | ConvertTo-Json -Depth 10
if ($status -ne 'PASS') { exit 1 }
