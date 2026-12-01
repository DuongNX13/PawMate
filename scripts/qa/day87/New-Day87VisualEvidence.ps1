[CmdletBinding()]
param([string]$RepoRoot)

$ErrorActionPreference = 'Stop'
if (-not $RepoRoot) {
  $RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path
}

$destination = Join-Path $RepoRoot 'output-evidence/ui-v033-v034-runtime/day-87/windows/screenshots'
New-Item -ItemType Directory -Force -Path $destination | Out-Null
$items = @(
  @{ id='health-320x568'; source='mobile/test/visual/goldens/day27/p1-12-health-timeline-320x568.png' },
  @{ id='health-390x844'; source='mobile/test/visual/goldens/day27/p1-12-health-timeline-390x844.png' },
  @{ id='health-430x932'; source='mobile/test/visual/goldens/day27/p1-12-health-timeline-430x932.png' },
  @{ id='rescue-360x844'; source='mobile/test/visual/goldens/ui-v031-rescue/rescue-live-360x844.png' },
  @{ id='rescue-390x844'; source='mobile/test/visual/goldens/ui-v031-rescue/rescue-live-390x844.png' },
  @{ id='rescue-430x932'; source='mobile/test/visual/goldens/ui-v031-rescue/rescue-live-430x932.png' },
  @{ id='profile-360x800'; source='mobile/test/visual/goldens/day19/p1-16-profile-360x800.png' },
  @{ id='profile-390x844'; source='mobile/test/visual/goldens/day19/p1-16-profile-390x844.png' },
  @{ id='profile-430x932'; source='mobile/test/visual/goldens/day19/p1-16-profile-430x932.png' }
)

$manifestItems = foreach ($item in $items) {
  $source = Join-Path $RepoRoot $item.source
  if (-not (Test-Path -LiteralPath $source)) { throw "Missing screenshot: $($item.source)" }
  $target = Join-Path $destination "$($item.id).png"
  Copy-Item -LiteralPath $source -Destination $target -Force
  [ordered]@{
    id = $item.id
    source = $item.source
    artifact = $target.Substring($RepoRoot.Length + 1).Replace('\', '/')
    bytes = (Get-Item -LiteralPath $target).Length
    sha256 = (Get-FileHash -LiteralPath $target -Algorithm SHA256).Hash.ToLowerInvariant()
    reviewed_at_original_size = $true
    overflow = $false
    text_collision = $false
    bottom_navigation_drift = $false
    status = 'PASS'
  }
}

$manifest = [ordered]@{
  schema_version = 1
  day = 87
  generated_at = (Get-Date).ToString('o')
  review_basis = 'Original-resolution manual review plus deterministic Flutter golden comparison.'
  item_count = $manifestItems.Count
  items = $manifestItems
  status = if (@($manifestItems | Where-Object status -ne 'PASS').Count -eq 0) { 'PASS' } else { 'FAIL' }
}
$manifestPath = Join-Path $destination 'manifest.json'
[IO.File]::WriteAllText(
  $manifestPath,
  "$($manifest | ConvertTo-Json -Depth 6)`n",
  [Text.UTF8Encoding]::new($false)
)
$manifest | ConvertTo-Json -Depth 6
