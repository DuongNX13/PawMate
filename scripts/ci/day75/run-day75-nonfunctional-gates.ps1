[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
$mobile = Join-Path $root 'mobile'
$backend = Join-Path $root 'backend'
$output = Join-Path $root 'output-evidence\day75'
$flutter = Join-Path $root 'scripts\dev\pawmate-flutter.ps1'

function Invoke-Gate([string]$Id, [string]$WorkingDirectory, [scriptblock]$Command) {
  $rawPath = Join-Path $output "day75-$Id.raw.txt"
  $startedAt = Get-Date
  $exitCode = 1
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
    rawLog = "output-evidence/day75/day75-$Id.raw.txt"
    rawLogSha256 = (
      Get-FileHash -LiteralPath $rawPath -Algorithm SHA256
    ).Hash.ToLowerInvariant()
  }
}

New-Item -ItemType Directory -Path $output -Force | Out-Null
$gates = @()
$gates += Invoke-Gate 'mobile-accessibility' $mobile {
  & $flutter test --no-pub `
    test/accessibility `
    test/core/widgets/pawmate_bottom_nav_accessibility_test.dart `
    test/features/auth/auth_accessibility_test.dart `
    test/core/widgets/pawmate_adaptive_test.dart
}
$gates += Invoke-Gate 'mobile-responsive' $mobile {
  & $flutter test --no-pub `
    test/features/onboarding/onboarding_screen_test.dart `
    test/features/adoption/day54_adoption_ui_test.dart `
    test/features/adoption/day55_adoption_request_chat_test.dart `
    test/features/adoption/day72_my_adoption_requests_screen_test.dart `
    test/features/preferences/day60_health_preferences_screen_test.dart `
    test/features/preferences/day61_profile_privacy_screen_test.dart `
    test/features/rescue/rescue_home_live_screen_test.dart `
    test/features/rescue/rescue_create_screen_test.dart
}
$gates += Invoke-Gate 'mobile-visual-goldens' $mobile {
  & $flutter test --no-pub test/visual
}
$gates += Invoke-Gate 'mobile-auth-privacy' $mobile {
  & $flutter test --no-pub `
    test/features/auth `
    test/features/preferences `
    test/features/rescue `
    test/features/adoption
}
$gates += Invoke-Gate 'flutter-analyze' $mobile {
  & $flutter analyze --no-pub
}
$gates += Invoke-Gate 'backend-auth-privacy' $backend {
  & npm.cmd test -- `
    --runInBand `
    tests/auth.routes.test.ts `
    tests/auth.service.test.ts `
    tests/oauth-verifier.test.ts `
    tests/supabase-auth-gateway.test.ts `
    tests/rescue.location-privacy.test.ts `
    tests/rescue.routes.test.ts `
    tests/rescue.write.routes.test.ts `
    tests/adoption.routes.test.ts `
    tests/adoption-chat.routes.test.ts `
    tests/preference.routes.test.ts `
    tests/preference.service.test.ts
}
$gates += Invoke-Gate 'backend-lint' $backend {
  & npm.cmd run lint -- --quiet
}
$gates += Invoke-Gate 'backend-build' $backend {
  & npm.cmd run build
}
$gates += Invoke-Gate 'prisma-validate' $backend {
  & npm.cmd run prisma:validate
}
$gates += Invoke-Gate 'production-dependency-audit' $backend {
  & npm.cmd audit --omit=dev --audit-level=high
}

$failed = @($gates | Where-Object status -eq 'FAIL')
$result = [ordered]@{
  schemaVersion = 1
  day = 75
  status = if ($failed.Count -eq 0) { 'PASS' } else { 'FAIL' }
  attempt = 'FIRST'
  retries = 0
  generatedAt = (Get-Date).ToString('o')
  gates = $gates
  failedGateIds = @($failed | ForEach-Object id)
}
[System.IO.File]::WriteAllText(
  (Join-Path $output 'day75-nonfunctional-gates-result.json'),
  "$($result | ConvertTo-Json -Depth 10)`n",
  [System.Text.UTF8Encoding]::new($false)
)
$result | ConvertTo-Json -Depth 10
if ($failed.Count -gt 0) { exit 1 }
