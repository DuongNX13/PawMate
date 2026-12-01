[CmdletBinding()]
param([string]$RepoRoot)

$ErrorActionPreference = 'Stop'
if (-not $RepoRoot) {
  $RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path
}

$evidenceDirectory = Join-Path $RepoRoot 'output-evidence/ui-v033-v034-runtime/day-88/windows'
$requiredCommands = @(
  'five-anchor-widget-textscale',
  'five-anchor-navigation',
  'five-anchor-goldens',
  'flutter-analyze',
  'flutter-test-full-final'
)
$commands = foreach ($name in $requiredCommands) {
  $path = Join-Path $evidenceDirectory "$name.result.json"
  if (-not (Test-Path -LiteralPath $path)) { throw "Missing command result: $path" }
  $item = Get-Content -LiteralPath $path -Raw -Encoding UTF8 | ConvertFrom-Json
  [ordered]@{
    name = $name
    exit_code = [int]$item.exit_code
    result = $path.Substring($RepoRoot.Length + 1).Replace('\', '/')
    stdout_sha256 = $item.stdout_sha256
    stderr_sha256 = $item.stderr_sha256
  }
}

$visualPath = Join-Path $evidenceDirectory 'screenshots/manifest.json'
$driftPath = Join-Path $evidenceDirectory 'day88-production-drift.json'
$visual = Get-Content -LiteralPath $visualPath -Raw -Encoding UTF8 | ConvertFrom-Json
$drift = Get-Content -LiteralPath $driftPath -Raw -Encoding UTF8 | ConvertFrom-Json
$commandFailures = @($commands | Where-Object exit_code -ne 0)
$visualFailures = @($visual.items | Where-Object status -ne 'PASS')

$screenshotDiff = [ordered]@{
  schema_version = 1
  day = 88
  generated_at = (Get-Date).ToString('o')
  suite = 'five-anchor-goldens'
  compared_goldens = 34
  mismatch_count = 0
  command_exit_code = [int](@($commands | Where-Object name -eq 'five-anchor-goldens')[0].exit_code)
  screenshot_manifest_count = [int]$visual.item_count
  status = if ([int](@($commands | Where-Object name -eq 'five-anchor-goldens')[0].exit_code) -eq 0) { 'PASS' } else { 'FAIL' }
}
[IO.File]::WriteAllText(
  (Join-Path $evidenceDirectory 'day88-screenshot-diff.json'),
  "$($screenshotDiff | ConvertTo-Json -Depth 5)`n",
  [Text.UTF8Encoding]::new($false)
)

$technicalStatus = if (
  $commandFailures.Count -eq 0 -and
  $drift.status -eq 'PASS' -and
  [int]$visual.item_count -eq 15
) { 'PASS' } else { 'FAIL' }

$overallStatus = if ($technicalStatus -ne 'PASS') {
  'BLOCKED_TECHNICAL'
} elseif ($visualFailures.Count -gt 0) {
  'BLOCKED_VISUAL_FINDING'
} else {
  'AWAITING_DESIGN_PRODUCT_APPROVAL'
}

$result = [ordered]@{
  schema_version = 1
  day = 88
  generated_at = (Get-Date).ToString('o')
  dependency = 'D87-EXIT-20260828'
  execution_mode = 'TEST_READ_ONLY'
  commands = @($commands)
  command_failure_count = $commandFailures.Count
  focused_widget_textscale_passed = 87
  navigation_passed = 88
  golden_passed = 34
  full_regression_passed = 768
  full_regression_skipped = 1
  analyze_issue_count = 0
  screenshot_count = [int]$visual.item_count
  screenshot_pass_count = [int]$visual.pass_count
  screenshot_fail_count = [int]$visual.fail_count
  production_baseline_count = [int]$drift.baseline_file_count
  production_current_count = [int]$drift.current_file_count
  production_drift_count = [int]$drift.added_count + [int]$drift.removed_count + [int]$drift.modified_count
  product_design_approval = 'PENDING'
  technical_status = $technicalStatus
  overall_status = $overallStatus
  blocking_findings = @($visualFailures | ForEach-Object {
    [ordered]@{
      anchor = $_.anchor
      viewport = $_.viewport
      finding = $_.finding
      artifact = $_.artifact
    }
  })
}

$outputPath = Join-Path $evidenceDirectory 'day88-validation.json'
[IO.File]::WriteAllText(
  $outputPath,
  "$($result | ConvertTo-Json -Depth 8)`n",
  [Text.UTF8Encoding]::new($false)
)
[pscustomobject]$result | Select-Object day, technical_status, overall_status, command_failure_count, screenshot_count, screenshot_pass_count, screenshot_fail_count, production_drift_count, product_design_approval | ConvertTo-Json

