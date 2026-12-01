param(
  [string]$RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path,
  [string]$LcovPath = 'output-evidence/ui-v033-v034-runtime/day-82/windows/focused-lcov.info',
  [string]$OutputPath = 'output-evidence/ui-v033-v034-runtime/day-82/windows/day82-coverage-summary.json'
)

$ErrorActionPreference = 'Stop'
$targets = @(
  'app_tokens.dart',
  'pawmate_button.dart',
  'pawmate_icon_button.dart',
  'pawmate_card.dart',
  'pawmate_chip.dart',
  'pawmate_badge.dart',
  'pawmate_avatar.dart',
  'pawmate_media.dart',
  'pawmate_state_view.dart',
  'pawmate_status.dart'
)
$absoluteLcov = Join-Path $RepoRoot $LcovPath
$records = ((Get-Content -LiteralPath $absoluteLcov -Encoding utf8) -join "`n") -split 'end_of_record'
$files = @()
foreach ($record in $records) {
  $source = ([regex]::Match($record, '(?m)^SF:(.+)$')).Groups[1].Value.Trim()
  if (-not $source -or $targets -notcontains (Split-Path $source -Leaf)) { continue }
  $found = [int]([regex]::Match($record, '(?m)^LF:(\d+)$')).Groups[1].Value
  $hit = [int]([regex]::Match($record, '(?m)^LH:(\d+)$')).Groups[1].Value
  $files += [pscustomobject][ordered]@{
    file = $source
    lines_found = $found
    lines_hit = $hit
    line_coverage_percent = if ($found -gt 0) { [math]::Round(100 * $hit / $found, 2) } else { 0 }
  }
}
$foundTotal = ($files | Measure-Object -Property lines_found -Sum).Sum
$hitTotal = ($files | Measure-Object -Property lines_hit -Sum).Sum
$result = [ordered]@{
  schema_version = 1
  day = 82
  scope = 'Day 82 changed production token and primitive files represented in focused coverage.'
  metric = 'line coverage'
  files = $files
  totals = [ordered]@{
    lines_found = $foundTotal
    lines_hit = $hitTotal
    line_coverage_percent = [math]::Round(100 * $hitTotal / $foundTotal, 2)
    target_percent = 80
    pass = (100 * $hitTotal / $foundTotal) -ge 80
  }
  lcov_sha256 = (Get-FileHash -LiteralPath $absoluteLcov -Algorithm SHA256).Hash.ToLowerInvariant()
}
$absoluteOutput = Join-Path $RepoRoot $OutputPath
$result | ConvertTo-Json -Depth 7 | Set-Content -LiteralPath $absoluteOutput -Encoding utf8
$result | ConvertTo-Json -Depth 7
if (-not $result.totals.pass) { exit 1 }
