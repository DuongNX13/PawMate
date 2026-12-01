[CmdletBinding()]
param([string]$RepoRoot)

$ErrorActionPreference = 'Stop'
if (-not $RepoRoot) {
  $RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path
}

$evidence = Join-Path $RepoRoot 'output-evidence/ui-v033-v034-runtime/day-87/windows'
$baseline = Get-Content (Join-Path $evidence 'day87-baseline.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$commandNames = @(
  'focused-day87-final',
  'green-after-rescue-collapse',
  'day87-goldens-final',
  'flutter-analyze-final',
  'flutter-test-full-final'
)
$commands = [ordered]@{}
foreach ($name in $commandNames) {
  $commands[$name] = Get-Content (Join-Path $evidence "$name.result.json") -Raw -Encoding UTF8 | ConvertFrom-Json
}

$currentByPath = @{}
foreach ($item in $baseline.files) {
  $absolute = Join-Path $RepoRoot $item.path
  if (Test-Path -LiteralPath $absolute) {
    $currentByPath[$item.path] = [pscustomobject]@{
      path = $item.path
      bytes = (Get-Item -LiteralPath $absolute).Length
      sha256 = (Get-FileHash -LiteralPath $absolute -Algorithm SHA256).Hash.ToLowerInvariant()
    }
  }
}
$drift = @($baseline.files | Where-Object {
  -not $currentByPath.ContainsKey($_.path) -or
  $currentByPath[$_.path].sha256 -ne $_.sha256 -or
  $currentByPath[$_.path].bytes -ne $_.bytes
} | ForEach-Object { $_.path })

$roots = @(
  'mobile/lib', 'mobile/assets', 'mobile/pubspec.yaml', 'mobile/pubspec.lock',
  'mobile/android', 'mobile/ios', 'backend/src', 'backend/prisma'
)
$allFiles = foreach ($relativeRoot in $roots) {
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
$allPaths = @($allFiles | Sort-Object FullName -Unique | ForEach-Object {
  $_.FullName.Substring($RepoRoot.Length + 1).Replace('\', '/')
})
$baselinePaths = @{}
foreach ($item in $baseline.files) { $baselinePaths[$item.path] = $true }
$added = @($allPaths | Where-Object { -not $baselinePaths.ContainsKey($_) })
$removed = @($baseline.files.path | Where-Object {
  -not (Test-Path -LiteralPath (Join-Path $RepoRoot $_))
})

$expectedDrift = @(
  'mobile/lib/features/health/presentation/health_timeline_screen.dart',
  'mobile/lib/features/rescue/presentation/rescue_home_screen.dart',
  'mobile/lib/features/rescue/presentation/rescue_map_preview.dart',
  'mobile/lib/features/profile/presentation/profile_screen.dart'
)
$unexpectedDrift = @($drift | Where-Object { $_ -notin $expectedDrift })
$missingExpectedDrift = @($expectedDrift | Where-Object { $_ -notin $drift })
$protectedDrift = @($drift | Where-Object {
  $_ -eq 'mobile/lib/core/widgets/pawmate_bottom_nav.dart' -or
  $_ -like 'mobile/assets/icons/navigation/*'
})
$failedCommands = @($commandNames | Where-Object { [int]$commands[$_].exit_code -ne 0 })
$redAnchor = Get-Content (Join-Path $evidence 'red-before-anchor-parity.result.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$redCollapse = Get-Content (Join-Path $evidence 'red-before-rescue-collapse.result.json') -Raw -Encoding UTF8 | ConvertFrom-Json

$status = if (
  $failedCommands.Count -eq 0 -and
  [int]$redAnchor.exit_code -ne 0 -and
  [int]$redCollapse.exit_code -ne 0 -and
  $redCollapse.production_source_restored -eq $true -and
  $unexpectedDrift.Count -eq 0 -and
  $missingExpectedDrift.Count -eq 0 -and
  $protectedDrift.Count -eq 0 -and
  $added.Count -eq 0 -and
  $removed.Count -eq 0
) { 'PASS' } else { 'FAIL' }

$result = [ordered]@{
  schema_version = 1
  day = 87
  gate = 'HEALTH_RESCUE_PROFILE_ANCHOR_PARITY'
  generated_at = (Get-Date).ToString('o')
  status = $status
  commands = $commands
  failed_commands = $failedCommands
  counterfactual = [ordered]@{
    original_anchor_red_exit = [int]$redAnchor.exit_code
    rescue_collapsed_preview_red_exit = [int]$redCollapse.exit_code
    rescue_source_restored = [bool]$redCollapse.production_source_restored
    focused_green_exit = [int]$commands['focused-day87-final'].exit_code
    rescue_collapse_green_exit = [int]$commands['green-after-rescue-collapse'].exit_code
  }
  production = [ordered]@{
    baseline_files = $baseline.production_file_count
    current_files = $allPaths.Count
    expected_drift = $expectedDrift
    actual_drift = $drift
    unexpected_drift = $unexpectedDrift
    missing_expected_drift = $missingExpectedDrift
    added = $added
    removed = $removed
  }
  protected_navigation_drift = $protectedDrift
  hosted_ios_voiceover = 'G4C_DAY118_TO_DAY124_NOT_DAY87_BLOCKER'
}

$path = Join-Path $evidence 'day87-validation.json'
[IO.File]::WriteAllText(
  $path,
  "$($result | ConvertTo-Json -Depth 9)`n",
  [Text.UTF8Encoding]::new($false)
)
$result | ConvertTo-Json -Depth 9
if ($status -ne 'PASS') { exit 1 }
