[CmdletBinding()]
param(
  [string]$RepoRoot,
  [string]$LcovPath = 'output-evidence/ui-v033-v034-runtime/day-83/windows/focused-lcov.info',
  [string]$OutputPath = 'output-evidence/ui-v033-v034-runtime/day-83/windows/day83-coverage-summary.json'
)

$ErrorActionPreference = 'Stop'
if (-not $RepoRoot) {
  $RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
}
$absoluteLcov = Join-Path $RepoRoot $LcovPath
$records = ((Get-Content -LiteralPath $absoluteLcov -Encoding utf8) -join "`n") -split 'end_of_record'
$files = @()
foreach ($record in $records) {
  $source = ([regex]::Match($record, '(?m)^SF:(.+)$')).Groups[1].Value.Trim()
  if (-not $source -or (Split-Path $source -Leaf) -ne 'pawmate_page_scaffold.dart') {
    continue
  }
  $found = [int]([regex]::Match($record, '(?m)^LF:(\d+)$')).Groups[1].Value
  $hit = [int]([regex]::Match($record, '(?m)^LH:(\d+)$')).Groups[1].Value
  $files += [pscustomobject][ordered]@{
    file = $source
    lines_found = $found
    lines_hit = $hit
    line_coverage_percent = if ($found -gt 0) {
      [math]::Round(100 * $hit / $found, 2)
    } else {
      0
    }
  }
}
if ($files.Count -ne 1) {
  throw "Expected exactly one pawmate_page_scaffold.dart record; found $($files.Count)."
}
$foundTotal = ($files | Measure-Object -Property lines_found -Sum).Sum
$hitTotal = ($files | Measure-Object -Property lines_hit -Sum).Sum
$percent = [math]::Round(100 * $hitTotal / $foundTotal, 2)
$result = [ordered]@{
  schema_version = 1
  day = 83
  scope = 'Day 83 changed production app-shell file represented in focused coverage.'
  metric = 'line coverage'
  files = $files
  totals = [ordered]@{
    lines_found = $foundTotal
    lines_hit = $hitTotal
    line_coverage_percent = $percent
    target_percent = 80
    pass = $percent -ge 80
  }
  lcov_sha256 = (Get-FileHash -LiteralPath $absoluteLcov -Algorithm SHA256).Hash.ToLowerInvariant()
}
$absoluteOutput = Join-Path $RepoRoot $OutputPath
$result | ConvertTo-Json -Depth 7 | Set-Content -LiteralPath $absoluteOutput -Encoding utf8
$result | ConvertTo-Json -Depth 7
if (-not $result.totals.pass) { exit 1 }
