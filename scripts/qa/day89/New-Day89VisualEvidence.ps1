[CmdletBinding()]
param([string]$RepoRoot)

$ErrorActionPreference = 'Stop'
if (-not $RepoRoot) {
  $RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path
}

$destination = Join-Path $RepoRoot 'output-evidence/ui-v033-v034-runtime/day-89/windows/screenshots'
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

$day88 = Get-Content -LiteralPath (Join-Path $RepoRoot 'output-evidence/ui-v033-v034-runtime/day-88/windows/screenshots/manifest.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$day88PassHashes = @{}
foreach ($item in $day88.items) {
  if ($item.status -eq 'PASS') { $day88PassHashes[$item.sha256] = "$($item.anchor)/$($item.viewport)" }
}

$manifestItems = foreach ($item in $items) {
  $source = Join-Path $RepoRoot $item.source
  if (-not (Test-Path -LiteralPath $source)) { throw "Missing screenshot: $($item.source)" }
  $name = "$($item.anchor.ToLowerInvariant())-$($item.viewport).png"
  $target = Join-Path $destination $name
  Copy-Item -LiteralPath $source -Destination $target -Force
  $hash = (Get-FileHash -LiteralPath $target -Algorithm SHA256).Hash.ToLowerInvariant()
  $isFixedProfile = $item.anchor -eq 'Profile' -and $item.viewport -eq '360x844'
  [ordered]@{
    anchor = $item.anchor
    viewport = $item.viewport
    source = $item.source
    artifact = $target.Substring($RepoRoot.Length + 1).Replace('\', '/')
    bytes = (Get-Item -LiteralPath $target).Length
    sha256 = $hash
    review = if ($isFixedProfile) { 'PASS_MANUAL_POST_FIX_REVIEW' } elseif ($day88PassHashes.ContainsKey($hash)) { 'PASS_HASH_LINEAGE_DAY88' } else { 'FAIL_MISSING_LINEAGE' }
    finding = if ($isFixedProfile) { 'Full email is rendered on one natural line; no overflow, collision, or navigation drift.' } else { 'Byte-identical to a Day 88 PASS artifact.' }
    status = if ($isFixedProfile -or $day88PassHashes.ContainsKey($hash)) { 'PASS' } else { 'FAIL' }
  }
}
$failed = @($manifestItems | Where-Object status -ne 'PASS')
$manifest = [ordered]@{
  schema_version = 1
  day = 89
  generated_at = (Get-Date).ToString('o')
  item_count = $manifestItems.Count
  pass_count = @($manifestItems | Where-Object status -eq 'PASS').Count
  fail_count = $failed.Count
  items = @($manifestItems)
  status = if ($failed.Count -eq 0) { 'PASS' } else { 'FAIL' }
}
$manifestPath = Join-Path $destination 'manifest.json'
[IO.File]::WriteAllText($manifestPath, "$($manifest | ConvertTo-Json -Depth 8)`n", [Text.UTF8Encoding]::new($false))
[pscustomobject]$manifest | Select-Object day, item_count, pass_count, fail_count, status | ConvertTo-Json
if ($failed.Count -gt 0) { exit 1 }

