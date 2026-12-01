[CmdletBinding()]
param([string]$RepoRoot)

$ErrorActionPreference = 'Stop'
if (-not $RepoRoot) {
  $RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
}
$evidence = Join-Path $RepoRoot 'output-evidence\ui-v033-v034-runtime\day-84\windows'
$baseline = Get-Content -LiteralPath (Join-Path $evidence 'day84-production-baseline.json') -Raw -Encoding utf8 | ConvertFrom-Json
$core = Get-Content -LiteralPath (Join-Path $evidence 'd84-foundation-core.result.json') -Raw -Encoding utf8 | ConvertFrom-Json
$navigation = Get-Content -LiteralPath (Join-Path $evidence 'd84-navigation-platform.result.json') -Raw -Encoding utf8 | ConvertFrom-Json
$goldens = Get-Content -LiteralPath (Join-Path $evidence 'd84-foundation-goldens.result.json') -Raw -Encoding utf8 | ConvertFrom-Json
$analyze = Get-Content -LiteralPath (Join-Path $evidence 'd84-flutter-analyze.result.json') -Raw -Encoding utf8 | ConvertFrom-Json
$full = Get-Content -LiteralPath (Join-Path $evidence 'd84-full-regression.result.json') -Raw -Encoding utf8 | ConvertFrom-Json

$currentRecords = @{}
foreach ($record in $baseline.files) {
  $path = Join-Path $RepoRoot $record.path
  if (-not (Test-Path -LiteralPath $path -PathType Leaf)) {
    $currentRecords[$record.path] = $null
    continue
  }
  $item = Get-Item -LiteralPath $path
  $currentRecords[$record.path] = [pscustomobject]@{
    bytes = $item.Length
    sha256 = (Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash.ToLowerInvariant()
  }
}
$drift = @()
foreach ($record in $baseline.files) {
  $current = $currentRecords[$record.path]
  if ($null -eq $current -or $current.sha256 -ne $record.sha256 -or $current.bytes -ne $record.bytes) {
    $drift += [pscustomobject][ordered]@{
      path = $record.path
      baseline_bytes = $record.bytes
      current_bytes = if ($null -eq $current) { $null } else { $current.bytes }
      baseline_sha256 = $record.sha256
      current_sha256 = if ($null -eq $current) { $null } else { $current.sha256 }
    }
  }
}

$roots = @('mobile/lib','mobile/assets','mobile/pubspec.yaml','mobile/pubspec.lock','mobile/android','mobile/ios','backend/src','backend/prisma')
$currentItems = @(foreach ($relativeRoot in $roots) {
  $absolute = Join-Path $RepoRoot $relativeRoot
  if (-not (Test-Path -LiteralPath $absolute)) { continue }
  $item = Get-Item -LiteralPath $absolute
  if ($item.PSIsContainer) {
    Get-ChildItem -LiteralPath $absolute -File -Recurse | Where-Object {
      $_.FullName -notmatch '[\\/](build|\.dart_tool|node_modules|Pods|\.gradle)[\\/]'
    }
  } else { $item }
})
$currentPaths = @($currentItems | ForEach-Object {
  $_.FullName.Substring($RepoRoot.Length + 1).Replace('\','/')
} | Sort-Object -Unique)
$baselinePaths = @($baseline.files.path | Sort-Object -Unique)
$added = @($currentPaths | Where-Object { $_ -notin $baselinePaths })
$removed = @($baselinePaths | Where-Object { $_ -notin $currentPaths })
$productionPass = $drift.Count -eq 0 -and $added.Count -eq 0 -and $removed.Count -eq 0

$matrix = @(
  @{ id='D84-TOKEN-01'; priority='P0'; pass=$core.exit_code -eq 0; evidence='d84-foundation-core.result.json' },
  @{ id='D84-COMP-01'; priority='P0'; pass=$core.exit_code -eq 0; evidence='d84-foundation-core.result.json' },
  @{ id='D84-A11Y-01'; priority='P0'; pass=$core.exit_code -eq 0; evidence='d84-foundation-core.result.json' },
  @{ id='D84-TARGET-01'; priority='P0'; pass=($core.exit_code -eq 0 -and $navigation.exit_code -eq 0); evidence='core + navigation' },
  @{ id='D84-TEXT-10'; priority='P1'; pass=($core.exit_code -eq 0 -and $goldens.exit_code -eq 0); evidence='core + goldens' },
  @{ id='D84-TEXT-13'; priority='P0'; pass=$navigation.exit_code -eq 0; evidence='d84-navigation-platform.result.json' },
  @{ id='D84-TEXT-20'; priority='P0'; pass=$core.exit_code -eq 0; evidence='d84-foundation-core.result.json' },
  @{ id='D84-SAFE-01'; priority='P0'; pass=$core.exit_code -eq 0; evidence='d84-foundation-core.result.json' },
  @{ id='D84-IME-01'; priority='P0'; pass=$core.exit_code -eq 0; evidence='d84-foundation-core.result.json' },
  @{ id='D84-ROUTE-01'; priority='P0'; pass=$navigation.exit_code -eq 0; evidence='d84-navigation-platform.result.json' },
  @{ id='D84-ROUTE-02'; priority='P0'; pass=$navigation.exit_code -eq 0; evidence='d84-navigation-platform.result.json' },
  @{ id='D84-PLAT-01'; priority='P1'; pass=($navigation.exit_code -eq 0 -and $goldens.exit_code -eq 0); evidence='navigation + goldens' },
  @{ id='D84-PLAT-02'; priority='P1'; pass=($navigation.exit_code -eq 0 -and $goldens.exit_code -eq 0); evidence='navigation + goldens' },
  @{ id='D84-GOLD-01'; priority='P0'; pass=$goldens.exit_code -eq 0; evidence='d84-foundation-goldens.result.json' },
  @{ id='D84-DRIFT-01'; priority='P0'; pass=$productionPass; evidence='production hash verifier' }
) | ForEach-Object { [pscustomobject]$_ }

$failed = @($matrix | Where-Object { -not $_.pass })
$defects = @($failed | ForEach-Object {
  [pscustomobject][ordered]@{
    defect_id = "D84-DEFECT-$($_.id)"
    severity = $_.priority
    source_case = $_.id
    status = 'OPEN_FOR_DAY85'
  }
})
$result = [ordered]@{
  schema_version = 1
  day = 84
  generated_at = (Get-Date).ToString('o')
  status = if ($failed.Count -eq 0 -and $analyze.exit_code -eq 0 -and $full.exit_code -eq 0) { 'PASS' } else { 'FAIL' }
  matrix_total = $matrix.Count
  matrix_executed = $matrix.Count
  matrix_passed = @($matrix | Where-Object pass).Count
  matrix_failed = $failed.Count
  matrix = $matrix
  defects = $defects
  production = [ordered]@{
    baseline_files = $baseline.production_file_count
    current_files = $currentPaths.Count
    drift_count = $drift.Count
    added_count = $added.Count
    removed_count = $removed.Count
    drift = $drift
    added = $added
    removed = $removed
  }
  commands = [ordered]@{
    foundation_core = $core
    navigation_platform = $navigation
    foundation_goldens = $goldens
    analyze = $analyze
    full_regression = $full
  }
}
$resultPath = Join-Path $evidence 'day84-validation.json'
$result | ConvertTo-Json -Depth 10 | Set-Content -LiteralPath $resultPath -Encoding utf8
$result | ConvertTo-Json -Depth 5
if ($result.status -ne 'PASS') { exit 1 }
