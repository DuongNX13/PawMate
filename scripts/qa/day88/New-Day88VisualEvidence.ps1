[CmdletBinding()]
param([string]$RepoRoot)

$ErrorActionPreference = 'Stop'
if (-not $RepoRoot) {
  $RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path
}

$destination = Join-Path $RepoRoot 'output-evidence/ui-v033-v034-runtime/day-88/windows/screenshots'
New-Item -ItemType Directory -Force -Path $destination | Out-Null
$items = @(
  @{ anchor='Home'; viewport='360x844'; source='mobile/test/visual/goldens/day19/p1-07-home-360x844.png' },
  @{ anchor='Home'; viewport='390x844'; source='mobile/test/visual/goldens/day19/p1-07-home-390x844.png' },
  @{ anchor='Home'; viewport='430x932'; source='mobile/test/visual/goldens/day19/p1-07-home-430x932.png' },
  @{ anchor='Vet'; viewport='360x844'; source='mobile/test/visual/goldens/day23/p1-08-vet-map-bottom-sheet-360x844.png' },
  @{ anchor='Vet'; viewport='390x844'; source='mobile/test/visual/goldens/day23/p1-08-vet-map-390x844.png' },
  @{ anchor='Vet'; viewport='430x932'; source='mobile/test/visual/goldens/day23/p1-08-vet-map-bottom-sheet-430x932.png' },
  @{ anchor='Health'; viewport='360x844'; source='mobile/test/visual/goldens/day27/p1-12-health-timeline-360x844.png' },
  @{ anchor='Health'; viewport='390x844'; source='mobile/test/visual/goldens/day27/p1-12-health-timeline-390x844.png' },
  @{ anchor='Health'; viewport='430x932'; source='mobile/test/visual/goldens/day27/p1-12-health-timeline-430x932.png' },
  @{ anchor='Rescue'; viewport='360x844'; source='mobile/test/visual/goldens/ui-v031-rescue/rescue-live-360x844.png' },
  @{ anchor='Rescue'; viewport='390x844'; source='mobile/test/visual/goldens/ui-v031-rescue/rescue-live-390x844.png' },
  @{ anchor='Rescue'; viewport='430x932'; source='mobile/test/visual/goldens/ui-v031-rescue/rescue-live-430x932.png' },
  @{ anchor='Profile'; viewport='360x844'; source='mobile/test/visual/goldens/day19/p1-16-profile-360x844.png' },
  @{ anchor='Profile'; viewport='390x844'; source='mobile/test/visual/goldens/day19/p1-16-profile-390x844.png' },
  @{ anchor='Profile'; viewport='430x932'; source='mobile/test/visual/goldens/day19/p1-16-profile-430x932.png' }
)

$manifestItems = foreach ($item in $items) {
  $source = Join-Path $RepoRoot $item.source
  if (-not (Test-Path -LiteralPath $source)) { throw "Missing screenshot: $($item.source)" }
  $name = "$($item.anchor.ToLowerInvariant())-$($item.viewport).png"
  $target = Join-Path $destination $name
  Copy-Item -LiteralPath $source -Destination $target -Force
  [ordered]@{
    anchor = $item.anchor
    viewport = $item.viewport
    source = $item.source
    artifact = $target.Substring($RepoRoot.Length + 1).Replace('\', '/')
    bytes = (Get-Item -LiteralPath $target).Length
    sha256 = (Get-FileHash -LiteralPath $target -Algorithm SHA256).Hash.ToLowerInvariant()
    original_size_review = 'PENDING'
  }
}

$manifest = [ordered]@{
  schema_version = 1
  day = 88
  generated_at = (Get-Date).ToString('o')
  required_count = 15
  item_count = $manifestItems.Count
  items = $manifestItems
  status = 'AWAITING_ORIGINAL_SIZE_REVIEW'
}
$manifestPath = Join-Path $destination 'manifest.json'
[IO.File]::WriteAllText(
  $manifestPath,
  "$($manifest | ConvertTo-Json -Depth 6)`n",
  [Text.UTF8Encoding]::new($false)
)
$manifest | ConvertTo-Json -Depth 6
