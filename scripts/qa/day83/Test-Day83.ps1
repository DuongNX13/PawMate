[CmdletBinding()]
param(
  [string]$RepoRoot
)

$ErrorActionPreference = 'Stop'
if (-not $RepoRoot) {
  $RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
}
$evidence = Join-Path $RepoRoot 'output-evidence\ui-v033-v034-runtime\day-83\windows'
$baseline = Get-Content -LiteralPath (Join-Path $evidence 'day83-baseline.json') -Raw -Encoding utf8 | ConvertFrom-Json
$red = Get-Content -LiteralPath (Join-Path $evidence 'red-before-safe-area.result.json') -Raw -Encoding utf8 | ConvertFrom-Json
$green = Get-Content -LiteralPath (Join-Path $evidence 'green-after-safe-area.result.json') -Raw -Encoding utf8 | ConvertFrom-Json
$focused = Get-Content -LiteralPath (Join-Path $evidence 'focused-foundation-final.result.json') -Raw -Encoding utf8 | ConvertFrom-Json
$analyze = Get-Content -LiteralPath (Join-Path $evidence 'flutter-analyze-final.result.json') -Raw -Encoding utf8 | ConvertFrom-Json
$full = Get-Content -LiteralPath (Join-Path $evidence 'flutter-full-regression.result.json') -Raw -Encoding utf8 | ConvertFrom-Json
$coverage = Get-Content -LiteralPath (Join-Path $evidence 'day83-coverage-summary.json') -Raw -Encoding utf8 | ConvertFrom-Json
$build = Get-Content -LiteralPath (Join-Path $evidence 'android-debug-build-subst.result.json') -Raw -Encoding utf8 | ConvertFrom-Json

$checks = [System.Collections.Generic.List[object]]::new()
function Add-Check([string]$Id, [bool]$Pass, [string]$Detail) {
  $checks.Add([pscustomobject][ordered]@{ id = $Id; pass = $Pass; detail = $Detail })
}

$day82 = Get-Content -LiteralPath (Join-Path $RepoRoot 'output-evidence\ui-v033-v034-runtime\day-82\windows\day82-validation.json') -Raw -Encoding utf8 | ConvertFrom-Json
Add-Check 'D83-DEPENDENCY' ($day82.status -eq 'PASS') 'Day 82 independent validation is PASS.'

$redLog = Get-Content -LiteralPath $red.stdout -Raw -Encoding utf8
Add-Check 'D83-RED-GREEN' ($red.exit_code -eq 1 -and $redLog -match 'Expected: <72\.0>' -and $redLog -match 'Actual: <96\.0>' -and $green.exit_code -eq 0) 'Safe-area defect is proven RED before and GREEN after the scaffold change.'
Add-Check 'D83-FOCUSED' ($focused.exit_code -eq 0) 'Focused shell/layout/adaptive/router/golden suite exits 0.'
Add-Check 'D83-ANALYZE' ($analyze.exit_code -eq 0) 'flutter analyze --no-pub exits 0.'
Add-Check 'D83-REGRESSION' ($full.exit_code -eq 0) 'Full Flutter regression exits 0.'
Add-Check 'D83-COVERAGE' ([bool]$coverage.totals.pass) "Changed production line coverage = $($coverage.totals.line_coverage_percent)%."
Add-Check 'D83-ANDROID-BUILD' ($build.exit_code -eq 0 -and $build.apk.exists -and $build.rollback_pass) "Debug APK exits 0 and subst rollback=$($build.rollback_pass)."

$protectedDrift = @()
foreach ($record in $baseline.protected_navigation) {
  $path = Join-Path $RepoRoot $record.path
  $current = (Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash.ToLowerInvariant()
  if ($current -ne $record.sha256) {
    $protectedDrift += [pscustomobject]@{ path = $record.path; baseline = $record.sha256; current = $current }
  }
}
Add-Check 'D83-PROTECTED-NAV' ($protectedDrift.Count -eq 0) "Protected navigation drift count = $($protectedDrift.Count)."

$foundationDrift = @()
foreach ($record in $baseline.foundation) {
  $path = Join-Path $RepoRoot $record.path
  $current = (Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash.ToLowerInvariant()
  if ($current -ne $record.sha256) {
    $foundationDrift += $record.path
  }
}
$expectedFoundationDrift = @('mobile/lib/core/widgets/pawmate_page_scaffold.dart')
$foundationScopePass = @($foundationDrift).Count -eq 1 -and $foundationDrift[0] -eq $expectedFoundationDrift[0]
Add-Check 'D83-FOUNDATION-SCOPE' $foundationScopePass "Foundation production drift: $($foundationDrift -join ', ')."

$goldenDir = Join-Path $RepoRoot 'mobile\test\visual\goldens\day83'
$goldens = @(Get-ChildItem -LiteralPath $goldenDir -File -Filter '*.png' | Sort-Object Name | ForEach-Object {
  [pscustomobject][ordered]@{
    path = $_.FullName.Substring($RepoRoot.Length + 1).Replace('\', '/')
    bytes = $_.Length
    sha256 = (Get-FileHash -LiteralPath $_.FullName -Algorithm SHA256).Hash.ToLowerInvariant()
  }
})
$goldenManifest = [ordered]@{
  schema_version = 1
  day = 83
  generated_at = (Get-Date).ToString('o')
  count = $goldens.Count
  files = $goldens
}
$goldenManifest | ConvertTo-Json -Depth 6 | Set-Content -LiteralPath (Join-Path $evidence 'day83-golden-manifest.json') -Encoding utf8
Add-Check 'D83-GOLDEN-COUNT' ($goldens.Count -eq 5) "Day 83 deterministic golden count = $($goldens.Count)."
Add-Check 'D83-GOLDEN-REFERENCE' ($focused.exit_code -eq 0) 'Day 83, Day 10 and Android/iOS platform references compare without diff.'

$substP = @(& cmd.exe /c subst | Where-Object { $_ -match '^P:\\:' })
Add-Check 'D83-RUNTIME-ROLLBACK' ($substP.Count -eq 0) "Current P: mapping count = $($substP.Count)."

$required = @(
  'mobile/test/test_support/day83_deterministic_harness.dart',
  'mobile/test/core/widgets/day83_app_shell_test.dart',
  'mobile/test/core/widgets/day83_layout_test.dart',
  'mobile/test/visual/day83_foundation_golden_test.dart',
  'docs/design/day83_foundation_contract.md'
)
$missing = @($required | Where-Object { -not (Test-Path -LiteralPath (Join-Path $RepoRoot $_) -PathType Leaf) })
Add-Check 'D83-ARTIFACTS' ($missing.Count -eq 0) "Missing implementation artifacts = $($missing.Count)."

$failed = @($checks | Where-Object { -not $_.pass } | ForEach-Object id)
$result = [ordered]@{
  schema_version = 1
  day = 83
  generated_at = (Get-Date).ToString('o')
  status = if ($failed.Count -eq 0) { 'PASS' } else { 'FAIL' }
  checks_passed = @($checks | Where-Object pass).Count
  checks_total = $checks.Count
  checks = $checks
  failed_check_ids = $failed
  red_before = $red
  green_after = $green
  focused = $focused
  analyze = $analyze
  full_regression = $full
  coverage = $coverage
  android_build = $build
  protected_navigation = [ordered]@{
    files = $baseline.protected_navigation.Count
    drift_count = $protectedDrift.Count
    drift = $protectedDrift
  }
  foundation_scope = [ordered]@{
    changed = $foundationDrift
    expected = $expectedFoundationDrift
  }
  goldens = $goldenManifest
}
$resultPath = Join-Path $evidence 'day83-validation.json'
$result | ConvertTo-Json -Depth 10 | Set-Content -LiteralPath $resultPath -Encoding utf8
$result | ConvertTo-Json -Depth 6
if ($failed.Count -gt 0) { exit 1 }
