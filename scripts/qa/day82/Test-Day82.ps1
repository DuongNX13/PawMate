param(
  [string]$RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path,
  [string]$OutputPath = 'output-evidence/ui-v033-v034-runtime/day-82/windows/day82-validation.json'
)

$ErrorActionPreference = 'Stop'
$evidenceRoot = Join-Path $RepoRoot 'output-evidence/ui-v033-v034-runtime/day-82/windows'
$contractPath = Join-Path $RepoRoot 'docs/management/contracts/day82/day82-contract.json'
$baselinePath = Join-Path $evidenceRoot 'day82-baseline.json'
$contract = Get-Content -LiteralPath $contractPath -Raw -Encoding utf8 | ConvertFrom-Json
$baseline = Get-Content -LiteralPath $baselinePath -Raw -Encoding utf8 | ConvertFrom-Json

function Read-Result([string]$name) {
  $path = Join-Path $evidenceRoot "$name.result.json"
  if (-not (Test-Path -LiteralPath $path -PathType Leaf)) { return $null }
  return Get-Content -LiteralPath $path -Raw -Encoding utf8 | ConvertFrom-Json
}

function Get-FileRecord([string]$relativePath) {
  $path = Join-Path $RepoRoot $relativePath
  if (-not (Test-Path -LiteralPath $path -PathType Leaf)) {
    return [ordered]@{ path = $relativePath; exists = $false; bytes = 0; sha256 = $null }
  }
  $item = Get-Item -LiteralPath $path
  return [ordered]@{
    path = $relativePath
    exists = $true
    bytes = $item.Length
    sha256 = (Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash.ToLowerInvariant()
  }
}

function Test-AllowedStatusPath([string]$path) {
  $normalized = $path.Replace('\', '/')
  foreach ($allowed in $contract.allowlist) {
    $rule = [string]$allowed
    if ($rule.EndsWith('/**')) {
      if ($normalized.StartsWith($rule.Substring(0, $rule.Length - 3))) { return $true }
    } elseif ($normalized -eq $rule) {
      return $true
    }
  }
  return $false
}

$red = Read-Result 'red-before-shared-primitives-r2'
$focused = Read-Result 'focused-foundation-final'
$analyze = Read-Result 'flutter-analyze-final'
$regression = Read-Result 'flutter-full-regression-r2'
$correction = Read-Result 'regression-failure-correction'
$coverage = Read-Result 'focused-coverage'
$coverageSummaryPath = Join-Path $evidenceRoot 'day82-coverage-summary.json'
$coverageSummary = if (Test-Path -LiteralPath $coverageSummaryPath) {
  Get-Content -LiteralPath $coverageSummaryPath -Raw -Encoding utf8 | ConvertFrom-Json
} else { $null }
$androidBuildPath = Join-Path $evidenceRoot 'android-debug-build-subst.result.json'
$androidBuild = if (Test-Path -LiteralPath $androidBuildPath) {
  Get-Content -LiteralPath $androidBuildPath -Raw -Encoding utf8 | ConvertFrom-Json
} else { $null }

$protectedDrift = @()
foreach ($record in $baseline.protected_navigation_baseline) {
  $current = Get-FileRecord $record.path
  if ($current.exists -ne $record.exists -or $current.sha256 -ne $record.sha256) {
    $protectedDrift += [ordered]@{
      path = $record.path
      before = $record.sha256
      after = $current.sha256
    }
  }
}

Push-Location $RepoRoot
try {
  $currentStatus = @(& git status --short)
} finally {
  Pop-Location
}
$baselineStatus = @($baseline.git_status_porcelain)
$newStatus = @(Compare-Object $baselineStatus $currentStatus |
  Where-Object SideIndicator -eq '=>' |
  ForEach-Object { [string]$_.InputObject })
$outOfAllowlist = @()
foreach ($line in $newStatus) {
  if ($line.Length -lt 4) { continue }
  $path = $line.Substring(3).Trim().Trim('"')
  if (-not (Test-AllowedStatusPath $path)) { $outOfAllowlist += $path }
}

$implementationPaths = @(
  'mobile/lib/app/theme/app_tokens.dart',
  'mobile/lib/core/widgets/pawmate_button.dart',
  'mobile/lib/core/widgets/pawmate_icon_button.dart',
  'mobile/lib/core/widgets/pawmate_card.dart',
  'mobile/lib/core/widgets/pawmate_chip.dart',
  'mobile/lib/core/widgets/pawmate_badge.dart',
  'mobile/lib/core/widgets/pawmate_avatar.dart',
  'mobile/lib/core/widgets/pawmate_media.dart',
  'mobile/lib/core/widgets/pawmate_skeleton.dart',
  'mobile/lib/core/widgets/pawmate_state_view.dart',
  'mobile/lib/core/widgets/pawmate_status.dart',
  'mobile/lib/core/widgets/pawmate_ui.dart',
  'mobile/test/app/theme/design_token_contract_test.dart',
  'mobile/test/core/widgets/pawmate_primitives_test.dart',
  'mobile/test/core/widgets/day82_shared_primitives_test.dart',
  'mobile/test/test_support/day82_component_catalog.dart',
  'docs/design/day82_component_catalog.md'
)
$implementationRecords = @($implementationPaths | ForEach-Object { Get-FileRecord $_ })

$literalTargets = @(
  'mobile/lib/core/widgets/pawmate_button.dart',
  'mobile/lib/core/widgets/pawmate_icon_button.dart',
  'mobile/lib/core/widgets/pawmate_text_field.dart',
  'mobile/lib/core/widgets/pawmate_card.dart',
  'mobile/lib/core/widgets/pawmate_chip.dart',
  'mobile/lib/core/widgets/pawmate_badge.dart',
  'mobile/lib/core/widgets/pawmate_avatar.dart',
  'mobile/lib/core/widgets/pawmate_media.dart',
  'mobile/lib/core/widgets/pawmate_skeleton.dart',
  'mobile/lib/core/widgets/pawmate_state_view.dart',
  'mobile/lib/core/widgets/pawmate_status.dart'
)
$literalPattern = 'Color\(0x|BorderRadius\.circular\([0-9]|Duration\(milliseconds'
$literalMatches = @()
foreach ($relativePath in $literalTargets) {
  $matches = Select-String -LiteralPath (Join-Path $RepoRoot $relativePath) -Pattern $literalPattern
  foreach ($match in $matches) {
    $literalMatches += [ordered]@{ path = $relativePath; line = $match.LineNumber; text = $match.Line.Trim() }
  }
}

$checks = @(
  [ordered]@{ id = 'D82-DEPENDENCY'; pass = $contract.dependency.gate -eq 'D81-EXIT-20260827' -and $contract.dependency.required_status -eq 'PASS'; detail = 'Day 81 PASS dependency is locked.' },
  [ordered]@{ id = 'D82-RED-GREEN'; pass = $null -ne $red -and $red.exit_code -ne 0 -and $null -ne $focused -and $focused.exit_code -eq 0; detail = 'New primitive contract fails before implementation and passes after implementation.' },
  [ordered]@{ id = 'D82-FOCUSED'; pass = $null -ne $focused -and $focused.exit_code -eq 0; detail = 'Focused foundation suite exit 0.' },
  [ordered]@{ id = 'D82-ANALYZE'; pass = $null -ne $analyze -and $analyze.exit_code -eq 0; detail = 'flutter analyze --no-pub exit 0.' },
  [ordered]@{ id = 'D82-REGRESSION'; pass = $null -ne $regression -and $regression.exit_code -eq 0; detail = 'Full Flutter regression exit 0 after one bounded correction.' },
  [ordered]@{ id = 'D82-CORRECTION'; pass = $null -ne $correction -and $correction.exit_code -eq 0; detail = 'Vet passive-tag compatibility plus interactive large-text chip tests exit 0.' },
  [ordered]@{ id = 'D82-COVERAGE'; pass = $null -ne $coverage -and $coverage.exit_code -eq 0 -and $null -ne $coverageSummary -and $coverageSummary.totals.pass; detail = if ($null -ne $coverageSummary) { "Changed production line coverage = $($coverageSummary.totals.line_coverage_percent)%." } else { 'Coverage summary missing.' } },
  [ordered]@{ id = 'D82-ANDROID-BUILD'; pass = $null -ne $androidBuild -and $androidBuild.exit_code -eq 0 -and $androidBuild.rollback_pass -and $androidBuild.apk.exists; detail = if ($null -ne $androidBuild) { "Debug APK build exit $($androidBuild.exit_code); subst rollback=$($androidBuild.rollback_pass)." } else { 'Android build evidence missing.' } },
  [ordered]@{ id = 'D82-PROTECTED-NAV'; pass = $protectedDrift.Count -eq 0; detail = "Protected navigation drift count = $($protectedDrift.Count)." },
  [ordered]@{ id = 'D82-ALLOWLIST'; pass = $outOfAllowlist.Count -eq 0; detail = "New out-of-allowlist status count = $($outOfAllowlist.Count)." },
  [ordered]@{ id = 'D82-LITERALS'; pass = $literalMatches.Count -eq 0; detail = "Prominent raw literal match count = $($literalMatches.Count)." },
  [ordered]@{ id = 'D82-ARTIFACTS'; pass = @($implementationRecords | Where-Object { -not $_.exists }).Count -eq 0; detail = 'All implementation/catalog/test artifacts exist.' },
  [ordered]@{ id = 'D82-NO-GENERATED-SEMANTIC-NAV'; pass = $protectedDrift.Count -eq 0; detail = 'No navigation asset or bottom-nav source changed.' }
)
$failed = @($checks | Where-Object { -not $_.pass })
$result = [ordered]@{
  schema_version = 1
  day = 82
  generated_at = (Get-Date).ToString('o')
  status = if ($failed.Count -eq 0) { 'PASS' } else { 'FAIL' }
  checks_passed = @($checks | Where-Object pass).Count
  checks_total = $checks.Count
  checks = $checks
  failed_check_ids = @($failed | ForEach-Object { $_.id })
  red_before = $red
  focused = $focused
  analyze = $analyze
  correction = $correction
  coverage = $coverageSummary
  android_build = $androidBuild
  full_regression = $regression
  protected_navigation = [ordered]@{
    files = $baseline.protected_navigation_baseline.Count
    drift_count = $protectedDrift.Count
    drift = $protectedDrift
  }
  scope = [ordered]@{
    new_status_entries = $newStatus
    out_of_allowlist = $outOfAllowlist
  }
  literal_audit = $literalMatches
  implementation_artifacts = $implementationRecords
}
$absoluteOutput = Join-Path $RepoRoot $OutputPath
New-Item -ItemType Directory -Force -Path (Split-Path -Parent $absoluteOutput) | Out-Null
$result | ConvertTo-Json -Depth 10 | Set-Content -LiteralPath $absoluteOutput -Encoding utf8
$result | ConvertTo-Json -Depth 6
if ($failed.Count -gt 0) { exit 1 }
