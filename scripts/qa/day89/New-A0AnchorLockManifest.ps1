[CmdletBinding()]
param([string]$RepoRoot)

$ErrorActionPreference = 'Stop'
if (-not $RepoRoot) {
  $RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path
}

$relativeFiles = @(
  'mobile/lib/features/pets/presentation/pet_list_screen.dart',
  'mobile/lib/features/vets/presentation/vet_map_screen.dart',
  'mobile/lib/features/health/presentation/health_timeline_screen.dart',
  'mobile/lib/features/rescue/presentation/rescue_home_screen.dart',
  'mobile/lib/features/profile/presentation/profile_screen.dart',
  'mobile/lib/core/widgets/pawmate_bottom_nav.dart',
  'mobile/lib/app/router/app_navigation.dart',
  'mobile/lib/app/router/app_router.dart'
)
$sourceItems = foreach ($relative in $relativeFiles) {
  $path = Join-Path $RepoRoot $relative
  if (-not (Test-Path -LiteralPath $path)) { throw "Missing lock source: $relative" }
  [ordered]@{
    path = $relative
    bytes = (Get-Item -LiteralPath $path).Length
    sha256 = (Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash.ToLowerInvariant()
  }
}
$visualManifestPath = Join-Path $RepoRoot 'output-evidence/ui-v033-v034-runtime/day-89/windows/screenshots/manifest.json'
$visualManifest = Get-Content -LiteralPath $visualManifestPath -Raw -Encoding UTF8 | ConvertFrom-Json
$result = [ordered]@{
  schema_version = 1
  gate = 'A0-ANCHORS'
  generated_at = (Get-Date).ToString('o')
  decision = 'AWAITING_DESIGN_PRODUCT_SIGNOFF'
  anchors = @('P1-07 Home','P1-08 Vet','P1-12 Health','P2-01 Rescue','P1-16 Profile')
  source_and_navigation = @($sourceItems)
  visual_artifacts = @($visualManifest.items | Select-Object anchor, viewport, artifact, sha256, status)
  visual_status = $visualManifest.status
  lock_enforcement = 'HASHES_CAPTURED_NOT_ACTIVE_UNTIL_SIGNOFF'
}
$output = Join-Path $RepoRoot 'output-evidence/ui-v033-v034-runtime/day-89/windows/A0-ANCHORS-lock-manifest.json'
[IO.File]::WriteAllText($output, "$($result | ConvertTo-Json -Depth 8)`n", [Text.UTF8Encoding]::new($false))
[pscustomobject]$result | Select-Object gate, decision, visual_status, lock_enforcement | ConvertTo-Json

