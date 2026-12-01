[CmdletBinding()]
param([string]$RepoRoot)

$ErrorActionPreference = 'Stop'
if (-not $RepoRoot) {
  $RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
}

$evidence = Join-Path $RepoRoot 'output-evidence\ui-v033-v034-runtime\day-86\windows'
$baseline = Get-Content (Join-Path $evidence 'day86-baseline.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$commandNames = @(
  'focused-day86',
  'large-text-green',
  'home-profile-goldens',
  'vet-goldens',
  'flutter-analyze',
  'flutter-test-full'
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

$expectedDrift = @('mobile/lib/features/pets/presentation/pet_list_screen.dart')
$unexpectedDrift = @($drift | Where-Object { $_ -notin $expectedDrift })
$missingExpectedDrift = @($expectedDrift | Where-Object { $_ -notin $drift })
$protectedDrift = @($drift | Where-Object {
  $_ -eq 'mobile/lib/core/widgets/pawmate_bottom_nav.dart' -or
  $_ -like 'mobile/assets/icons/navigation/*'
})
$failedCommands = @($commandNames | Where-Object { [int]$commands[$_].exit_code -ne 0 })
$redBefore = Get-Content (Join-Path $evidence 'red-before-home-anchor.result.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$redOverflow = Get-Content (Join-Path $evidence 'flutter-test-full-red-overflow.result.json') -Raw -Encoding UTF8 | ConvertFrom-Json

$status = if (
  $failedCommands.Count -eq 0 -and
  [int]$redBefore.exit_code -ne 0 -and
  [int]$redOverflow.exit_code -ne 0 -and
  $unexpectedDrift.Count -eq 0 -and
  $missingExpectedDrift.Count -eq 0 -and
  $protectedDrift.Count -eq 0 -and
  $added.Count -eq 0 -and
  $removed.Count -eq 0
) { 'PASS' } else { 'FAIL' }

$result = [ordered]@{
  schema_version = 1
  day = 86
  gate = 'HOME_VET_ANCHOR_PARITY'
  generated_at = (Get-Date).ToString('o')
  status = $status
  commands = $commands
  failed_commands = $failedCommands
  counterfactual = [ordered]@{
    missing_clinic_image_red_exit = [int]$redBefore.exit_code
    large_text_overflow_red_exit = [int]$redOverflow.exit_code
    green_exit = [int]$commands['large-text-green'].exit_code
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
  hosted_ios_voiceover = 'G4C_DAY118_TO_DAY124_NOT_DAY86_BLOCKER'
}

$path = Join-Path $evidence 'day86-validation.json'
[IO.File]::WriteAllText(
  $path,
  "$($result | ConvertTo-Json -Depth 9)`n",
  [Text.UTF8Encoding]::new($false)
)
$result | ConvertTo-Json -Depth 9
if ($status -ne 'PASS') { exit 1 }
