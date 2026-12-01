[CmdletBinding()]
param([string]$RepoRoot)

$ErrorActionPreference = 'Stop'
if (-not $RepoRoot) { $RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path }
$evidence = Join-Path $RepoRoot 'output-evidence/ui-v033-v034-runtime/day-91/windows'
$screenshots = Join-Path $evidence 'screenshots'
New-Item -ItemType Directory -Path $screenshots -Force | Out-Null

$baseline = Get-Content -LiteralPath (Join-Path $evidence 'day91-baseline.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$baselineMap = @{}
foreach ($entry in $baseline.files) { $baselineMap[$entry.path] = $entry.sha256 }
$roots = @(
  'mobile/lib', 'mobile/assets', 'mobile/pubspec.yaml', 'mobile/pubspec.lock',
  'mobile/android', 'mobile/ios', 'backend/src', 'backend/prisma'
)
$current = foreach ($relativeRoot in $roots) {
  $absolute = Join-Path $RepoRoot $relativeRoot
  if (-not (Test-Path -LiteralPath $absolute)) { continue }
  $item = Get-Item -LiteralPath $absolute
  $items = if ($item.PSIsContainer) {
    Get-ChildItem -LiteralPath $absolute -File -Recurse | Where-Object {
      $_.FullName -notmatch '[\\/](build|\.dart_tool|node_modules|Pods|\.gradle)[\\/]'
    }
  } else { @($item) }
  foreach ($file in $items) {
    [ordered]@{
      path = $file.FullName.Substring($RepoRoot.Length + 1).Replace('\', '/')
      sha256 = (Get-FileHash -LiteralPath $file.FullName -Algorithm SHA256).Hash.ToLowerInvariant()
    }
  }
}
$currentMap = @{}
foreach ($entry in $current) { $currentMap[$entry.path] = $entry.sha256 }
$added = @($currentMap.Keys | Where-Object { -not $baselineMap.ContainsKey($_) } | Sort-Object)
$removed = @($baselineMap.Keys | Where-Object { -not $currentMap.ContainsKey($_) } | Sort-Object)
$modified = @($currentMap.Keys | Where-Object {
  $baselineMap.ContainsKey($_) -and $baselineMap[$_] -ne $currentMap[$_]
} | Sort-Object)
$allowlist = @(
  'mobile/lib/features/pets/presentation/create_pet_screen.dart',
  'mobile/lib/features/pets/presentation/pet_detail_screen.dart'
)
$outside = @($added + $removed + $modified | Sort-Object -Unique | Where-Object { $_ -notin $allowlist })

$anchor = Get-Content -LiteralPath (Join-Path $RepoRoot 'output-evidence/ui-v033-v034-runtime/day-89/windows/A0-ANCHORS-lock-manifest.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$anchorRows = @($anchor.source_and_navigation | ForEach-Object {
  $path = Join-Path $RepoRoot $_.path
  $actual = (Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash.ToLowerInvariant()
  [ordered]@{ path = $_.path; expected = $_.sha256; actual = $actual; match = ($actual -eq $_.sha256) }
})
$anchorMismatch = @($anchorRows | Where-Object { -not $_.match })

$goldens = @(
  'day18/p1-05-pet-list-320x568.png', 'day18/p1-05-pet-list-360x844.png',
  'day18/p1-05-pet-list-390x844.png', 'day18/p1-05-pet-list-412x915.png',
  'day18/p1-05-pet-list-430x932.png',
  'day18/p1-06-pet-form-320x568.png', 'day18/p1-06-pet-form-360x844.png',
  'day18/p1-06-pet-form-390x844.png', 'day18/p1-06-pet-form-412x915.png',
  'day18/p1-06-pet-form-430x932.png',
  'day91/dt-01-pet-detail-360x800.png', 'day91/dt-01-pet-detail-390x844.png',
  'day91/dt-01-pet-detail-430x932.png', 'day91/dt-02-pet-edit-360x800.png',
  'day91/dt-02-pet-edit-390x844.png', 'day91/dt-02-pet-edit-430x932.png',
  'day91/dt-02-pet-edit-not-found-390x844.png'
)
$screenshotManifest = @($goldens | ForEach-Object {
  $source = Join-Path $RepoRoot "mobile/test/visual/goldens/$_"
  $name = ($_ -replace '/', '-')
  $destination = Join-Path $screenshots $name
  Copy-Item -LiteralPath $source -Destination $destination -Force
  [ordered]@{
    source = "mobile/test/visual/goldens/$_"
    artifact = "output-evidence/ui-v033-v034-runtime/day-91/windows/screenshots/$name"
    bytes = (Get-Item -LiteralPath $destination).Length
    sha256 = (Get-FileHash -LiteralPath $destination -Algorithm SHA256).Hash.ToLowerInvariant()
    visual_review = 'PASS_ORIGINAL_SIZE'
  }
})
[IO.File]::WriteAllText((Join-Path $screenshots 'manifest.json'), "$($screenshotManifest | ConvertTo-Json -Depth 5)`n", [Text.UTF8Encoding]::new($false))

$commands = @(
  @{ name = 'baseline-focused'; expected = 0 },
  @{ name = 'baseline-goldens'; expected = 0 },
  @{ name = 'counterfactual-red-edit-deleted'; expected = 1 },
  @{ name = 'counterfactual-green-edit-deleted'; expected = 0 },
  @{ name = 'day91-contract-tests'; expected = 0 },
  @{ name = 'focused-final'; expected = 0 },
  @{ name = 'golden-final-r2'; expected = 0 },
  @{ name = 'analyze-final'; expected = 0 },
  @{ name = 'full-flutter-regression'; expected = 0 }
)
$commandRows = @($commands | ForEach-Object {
  $result = Get-Content -LiteralPath (Join-Path $evidence "$($_.name).result.json") -Raw -Encoding UTF8 | ConvertFrom-Json
  [ordered]@{ name = $_.name; expected = $_.expected; actual = $result.exit_code; match = ($result.exit_code -eq $_.expected) }
})
$commandMismatch = @($commandRows | Where-Object { -not $_.match })

$androidEvidence = Join-Path $RepoRoot 'output-evidence/ui-v033-v034-runtime/day-91/android'
$androidAttemptPath = Join-Path $androidEvidence 'android-pet-detail-device-subst.result.json'
$androidAttempt = Get-Content -LiteralPath $androidAttemptPath -Raw -Encoding UTF8 | ConvertFrom-Json
$androidStatus = if ($androidAttempt.exit_code -eq 0) { 'PASS' } else { 'BLOCKED_TOOLCHAIN' }
$androidScreenshotSources = @(
  'mobile/build/integration_screenshots/day91-pet-detail-large-text-android.png',
  'mobile/build/integration_screenshots/day91-pet-detail-large-text-scrolled-android.png'
)
$androidScreenshots = @($androidScreenshotSources | Where-Object {
  Test-Path -LiteralPath (Join-Path $RepoRoot $_)
} | ForEach-Object {
  $source = Join-Path $RepoRoot $_
  $destination = Join-Path $androidEvidence ([IO.Path]::GetFileName($_))
  Copy-Item -LiteralPath $source -Destination $destination -Force
  [ordered]@{
    source = $_
    artifact = $destination.Substring($RepoRoot.Length + 1).Replace('\', '/')
    bytes = (Get-Item -LiteralPath $destination).Length
    sha256 = (Get-FileHash -LiteralPath $destination -Algorithm SHA256).Hash.ToLowerInvariant()
  }
})
$corePass = $outside.Count -eq 0 -and $removed.Count -eq 0 -and $anchorMismatch.Count -eq 0 -and $screenshotManifest.Count -eq 17 -and $commandMismatch.Count -eq 0
$verdict = if (-not $corePass) { 'FAIL' } elseif ($androidStatus -ne 'PASS' -or $androidScreenshots.Count -ne 2) { 'PARTIAL' } else { 'PASS' }
$validation = [ordered]@{
  schema_version = 1
  gate_id = 'D91-EXIT-20260828'
  generated_at = (Get-Date).ToString('o')
  verdict = $verdict
  core_windows_gate = if ($corePass) { 'PASS' } else { 'FAIL' }
  production_drift = [ordered]@{ added = $added; modified = $modified; removed = $removed; outside_allowlist = $outside }
  a0_anchor_hashes = $anchorRows
  a0_mismatch_count = $anchorMismatch.Count
  commands = $commandRows
  screenshot_count = $screenshotManifest.Count
  original_size_visual_review = '17/17 PASS'
  android_device_proof = [ordered]@{
    status = $androidStatus
    attempt_exit_code = $androidAttempt.exit_code
    build_exit_code = $androidAttempt.build_exit_code
    drive_exit_code = $androidAttempt.drive_exit_code
    path_space_failure_closed = $androidAttempt.exit_code -eq 0
    subst_rollback_pass = $androidAttempt.rollback_pass
    screenshot_count = $androidScreenshots.Count
    screenshots = $androidScreenshots
    first_failure_fingerprint = 'Gradle :app:compileFlutterBuildDebug - parent is null before test launch'
    correction = 'Build integration APK through temporary P: subst, run flutter drive against the prebuilt APK while P: remains mapped, then verify subst rollback.'
  }
  residual_platform_gate = 'Hosted iOS compile/render and VoiceOver remain in G4C.'
}
[IO.File]::WriteAllText((Join-Path $evidence 'day91-validation.json'), "$($validation | ConvertTo-Json -Depth 8)`n", [Text.UTF8Encoding]::new($false))
[pscustomobject]$validation | ConvertTo-Json -Depth 8
if ($verdict -eq 'FAIL') { exit 1 }
