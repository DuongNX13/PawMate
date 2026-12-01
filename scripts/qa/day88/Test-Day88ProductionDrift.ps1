[CmdletBinding()]
param([string]$RepoRoot)

$ErrorActionPreference = 'Stop'
if (-not $RepoRoot) {
  $RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path
}

$evidenceDirectory = Join-Path $RepoRoot 'output-evidence/ui-v033-v034-runtime/day-88/windows'
$baselinePath = Join-Path $evidenceDirectory 'day88-baseline.json'
if (-not (Test-Path -LiteralPath $baselinePath)) {
  throw "Missing Day 88 baseline: $baselinePath"
}

$baseline = Get-Content -LiteralPath $baselinePath -Raw -Encoding UTF8 | ConvertFrom-Json
$roots = @($baseline.protected)
$currentFiles = foreach ($relativeRoot in $roots) {
  $absolute = Join-Path $RepoRoot $relativeRoot
  if (-not (Test-Path -LiteralPath $absolute)) { continue }
  $item = Get-Item -LiteralPath $absolute
  if ($item.PSIsContainer) {
    Get-ChildItem -LiteralPath $absolute -File -Recurse | Where-Object {
      $_.FullName -notmatch '[\\/](build|\.dart_tool|node_modules|Pods|\.gradle)[\\/]'
    }
  } else {
    $item
  }
}

$current = @($currentFiles | Sort-Object FullName -Unique | ForEach-Object {
  [ordered]@{
    path = $_.FullName.Substring($RepoRoot.Length + 1).Replace('\', '/')
    bytes = $_.Length
    sha256 = (Get-FileHash -LiteralPath $_.FullName -Algorithm SHA256).Hash.ToLowerInvariant()
  }
})

$baselineByPath = @{}
foreach ($file in $baseline.files) { $baselineByPath[$file.path] = $file }
$currentByPath = @{}
foreach ($file in $current) { $currentByPath[$file.path] = $file }

$added = @($current | Where-Object { -not $baselineByPath.ContainsKey($_.path) })
$removed = @($baseline.files | Where-Object { -not $currentByPath.ContainsKey($_.path) })
$modified = @($current | Where-Object {
  $baselineByPath.ContainsKey($_.path) -and
  $baselineByPath[$_.path].sha256 -ne $_.sha256
})

$status = if ($added.Count -eq 0 -and $removed.Count -eq 0 -and $modified.Count -eq 0) {
  'PASS'
} else {
  'FAIL'
}

$result = [ordered]@{
  schema_version = 1
  day = 88
  generated_at = (Get-Date).ToString('o')
  execution_mode = 'TEST_READ_ONLY'
  baseline_file_count = @($baseline.files).Count
  current_file_count = $current.Count
  added_count = $added.Count
  removed_count = $removed.Count
  modified_count = $modified.Count
  added = $added
  removed = $removed
  modified = $modified
  status = $status
}

$outputPath = Join-Path $evidenceDirectory 'day88-production-drift.json'
[IO.File]::WriteAllText(
  $outputPath,
  "$($result | ConvertTo-Json -Depth 7)`n",
  [Text.UTF8Encoding]::new($false)
)
$result | ConvertTo-Json -Depth 7
if ($status -ne 'PASS') { exit 1 }

