[CmdletBinding()]
param([string]$RepoRoot)

$ErrorActionPreference = 'Stop'
if (-not $RepoRoot) {
  $RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path
}

$evidenceDirectory = Join-Path $RepoRoot 'output-evidence/ui-v033-v034-runtime/day-89/windows'
$baseline = Get-Content -LiteralPath (Join-Path $evidenceDirectory 'day89-baseline.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$currentFiles = foreach ($relativeRoot in @($baseline.protected)) {
  $absolute = Join-Path $RepoRoot $relativeRoot
  if (-not (Test-Path -LiteralPath $absolute)) { continue }
  $item = Get-Item -LiteralPath $absolute
  if ($item.PSIsContainer) {
    Get-ChildItem -LiteralPath $absolute -File -Recurse | Where-Object {
      $_.FullName -notmatch '[\\/](build|\.dart_tool|node_modules|Pods|\.gradle)[\\/]'
    }
  } else { $item }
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
  $baselineByPath.ContainsKey($_.path) -and $baselineByPath[$_.path].sha256 -ne $_.sha256
})
$allowlist = @($baseline.production_allowlist)
$outsideAllowlist = @($modified | Where-Object { $_.path -notin $allowlist })
$missingExpected = @($allowlist | Where-Object { $_ -notin @($modified.path) })
$status = if (
  $added.Count -eq 0 -and $removed.Count -eq 0 -and
  $outsideAllowlist.Count -eq 0 -and $missingExpected.Count -eq 0
) { 'PASS' } else { 'FAIL' }

$result = [ordered]@{
  schema_version = 1
  day = 89
  generated_at = (Get-Date).ToString('o')
  baseline_file_count = @($baseline.files).Count
  current_file_count = $current.Count
  allowlist = $allowlist
  added_count = $added.Count
  removed_count = $removed.Count
  modified_count = $modified.Count
  modified = $modified
  outside_allowlist_count = $outsideAllowlist.Count
  outside_allowlist = $outsideAllowlist
  missing_expected_count = $missingExpected.Count
  missing_expected = $missingExpected
  status = $status
}
$output = Join-Path $evidenceDirectory 'day89-production-drift.json'
[IO.File]::WriteAllText($output, "$($result | ConvertTo-Json -Depth 8)`n", [Text.UTF8Encoding]::new($false))
$result | ConvertTo-Json -Depth 8
if ($status -ne 'PASS') { exit 1 }

