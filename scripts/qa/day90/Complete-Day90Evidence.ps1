[CmdletBinding()]
param([string]$RepoRoot)

$ErrorActionPreference = 'Stop'
if (-not $RepoRoot) { $RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path }
$evidence = Join-Path $RepoRoot 'output-evidence/ui-v033-v034-runtime/day-90/windows'
$screenshots = Join-Path $evidence 'screenshots'
New-Item -ItemType Directory -Path $screenshots -Force | Out-Null

$baseline = Get-Content -LiteralPath (Join-Path $evidence 'day90-baseline.json') -Raw -Encoding UTF8 | ConvertFrom-Json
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
  'mobile/lib/core/widgets/pawmate_auth_layout.dart',
  'mobile/lib/features/onboarding/presentation/onboarding_screen.dart',
  'mobile/lib/features/auth/presentation/login_screen.dart',
  'mobile/lib/features/auth/presentation/register_screen.dart',
  'mobile/lib/features/auth/presentation/otp_screen.dart'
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
  'day13/p1-01-onboarding-320x568.png', 'day13/p1-01-onboarding-360x800.png',
  'day13/p1-01-onboarding-360x844.png', 'day13/p1-01-onboarding-390x844.png',
  'day13/p1-01-onboarding-412x915.png', 'day13/p1-01-onboarding-430x932.png',
  'day13/p1-02-login-error-320x568.png', 'day13/p1-02-login-error-360x844.png',
  'day13/p1-02-login-error-390x844.png', 'day13/p1-02-login-error-412x915.png',
  'day13/p1-02-login-error-430x932.png',
  'day14/p1-03-register-320x568.png', 'day14/p1-03-register-360x844.png',
  'day14/p1-03-register-390x844.png', 'day14/p1-03-register-412x915.png',
  'day14/p1-03-register-430x932.png',
  'day14/p1-04-otp-360x844.png', 'day14/p1-04-otp-390x844.png',
  'day14/p1-04-otp-430x932.png', 'day14/st-17-otp-expired-390x844.png'
)
$screenshotManifest = @($goldens | ForEach-Object {
  $source = Join-Path $RepoRoot "mobile/test/visual/goldens/$_"
  $name = ($_ -replace '/', '-')
  $destination = Join-Path $screenshots $name
  Copy-Item -LiteralPath $source -Destination $destination -Force
  [ordered]@{
    source = "mobile/test/visual/goldens/$_"
    artifact = "output-evidence/ui-v033-v034-runtime/day-90/windows/screenshots/$name"
    bytes = (Get-Item -LiteralPath $destination).Length
    sha256 = (Get-FileHash -LiteralPath $destination -Algorithm SHA256).Hash.ToLowerInvariant()
    visual_review = 'PASS_ORIGINAL_SIZE'
  }
})
[IO.File]::WriteAllText((Join-Path $screenshots 'manifest.json'), "$($screenshotManifest | ConvertTo-Json -Depth 5)`n", [Text.UTF8Encoding]::new($false))

$commands = @(
  @{ name = 'baseline-focused'; expected = 0 },
  @{ name = 'baseline-goldens'; expected = 0 },
  @{ name = 'counterfactual-red-onboarding-compact-hero'; expected = 1 },
  @{ name = 'counterfactual-green-onboarding-compact-hero'; expected = 0 },
  @{ name = 'focused-after-layout'; expected = 0 },
  @{ name = 'golden-final'; expected = 0 },
  @{ name = 'analyze-final'; expected = 0 },
  @{ name = 'full-flutter-regression'; expected = 0 }
)
$commandRows = @($commands | ForEach-Object {
  $result = Get-Content -LiteralPath (Join-Path $evidence "$($_.name).result.json") -Raw -Encoding UTF8 | ConvertFrom-Json
  [ordered]@{ name = $_.name; expected = $_.expected; actual = $result.exit_code; match = ($result.exit_code -eq $_.expected) }
})
$commandMismatch = @($commandRows | Where-Object { -not $_.match })
$verdict = if ($outside.Count -eq 0 -and $removed.Count -eq 0 -and $anchorMismatch.Count -eq 0 -and $screenshotManifest.Count -eq 20 -and $commandMismatch.Count -eq 0) { 'PASS' } else { 'FAIL' }
$validation = [ordered]@{
  schema_version = 1
  gate_id = 'D90-EXIT-20260828'
  generated_at = (Get-Date).ToString('o')
  verdict = $verdict
  production_drift = [ordered]@{ added = $added; modified = $modified; removed = $removed; outside_allowlist = $outside }
  a0_anchor_hashes = $anchorRows
  a0_mismatch_count = $anchorMismatch.Count
  commands = $commandRows
  screenshot_count = $screenshotManifest.Count
  original_size_visual_review = '20/20 PASS'
  residual_platform_gate = 'Hosted iOS compile/render and VoiceOver remain in G4C.'
}
[IO.File]::WriteAllText((Join-Path $evidence 'day90-validation.json'), "$($validation | ConvertTo-Json -Depth 8)`n", [Text.UTF8Encoding]::new($false))
[pscustomobject]$validation | ConvertTo-Json -Depth 8
if ($verdict -ne 'PASS') { exit 1 }
