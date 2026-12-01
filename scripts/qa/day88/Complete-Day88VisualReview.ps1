[CmdletBinding()]
param([string]$RepoRoot)

$ErrorActionPreference = 'Stop'
if (-not $RepoRoot) {
  $RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path
}

$day88Path = Join-Path $RepoRoot 'output-evidence/ui-v033-v034-runtime/day-88/windows/screenshots/manifest.json'
$day86Path = Join-Path $RepoRoot 'output-evidence/ui-v033-v034-runtime/day-86/windows/screenshots/manifest.json'
$day87Path = Join-Path $RepoRoot 'output-evidence/ui-v033-v034-runtime/day-87/windows/screenshots/manifest.json'
$day88 = Get-Content -LiteralPath $day88Path -Raw -Encoding UTF8 | ConvertFrom-Json
$day86 = Get-Content -LiteralPath $day86Path -Raw -Encoding UTF8 | ConvertFrom-Json
$day87 = Get-Content -LiteralPath $day87Path -Raw -Encoding UTF8 | ConvertFrom-Json

$approvedHashes = @{}
foreach ($item in $day86.items) {
  if ($item.review -eq 'PASS_ORIGINAL_SIZE') {
    $approvedHashes[$item.sha256] = "Day86/$($item.file)"
  }
}
foreach ($item in $day87.items) {
  if ($item.status -eq 'PASS' -and $item.reviewed_at_original_size) {
    $approvedHashes[$item.sha256] = "Day87/$($item.id)"
  }
}

$manual = @{
  'Home|360x844' = [ordered]@{
    status = 'PASS'
    review = 'PASS_MANUAL_SOURCE_ARTIFACT_REVIEW'
    finding = 'No overflow, collision, hidden focal subject, CTA obstruction, or bottom navigation drift.'
  }
  'Vet|360x844' = [ordered]@{
    status = 'PASS'
    review = 'PASS_MANUAL_SOURCE_ARTIFACT_REVIEW'
    finding = 'Map stage, clinic card, CTA pair, and bottom navigation remain readable and unobstructed.'
  }
  'Health|360x844' = [ordered]@{
    status = 'PASS'
    review = 'PASS_MANUAL_SOURCE_ARTIFACT_REVIEW'
    finding = 'No layout overflow; the partially visible final filter chip belongs to the intentional horizontal scroller.'
  }
  'Profile|360x844' = [ordered]@{
    status = 'FAIL'
    review = 'FAIL_UNNATURAL_TEXT_WRAP'
    finding = 'Account email wraps as duong.ngo@example. / com; this violates the Day 88 natural-wrap acceptance rule.'
  }
}

$reviewedItems = foreach ($item in $day88.items) {
  $key = "$($item.anchor)|$($item.viewport)"
  if ($approvedHashes.ContainsKey($item.sha256)) {
    [ordered]@{
      anchor = $item.anchor
      viewport = $item.viewport
      artifact = $item.artifact
      sha256 = $item.sha256
      review = 'PASS_ORIGINAL_SIZE_HASH_LINEAGE'
      lineage = $approvedHashes[$item.sha256]
      finding = 'Byte-identical to a previously approved original-size artifact.'
      status = 'PASS'
    }
  } elseif ($manual.ContainsKey($key)) {
    [ordered]@{
      anchor = $item.anchor
      viewport = $item.viewport
      artifact = $item.artifact
      sha256 = $item.sha256
      review = $manual[$key].review
      lineage = $null
      finding = $manual[$key].finding
      status = $manual[$key].status
    }
  } else {
    [ordered]@{
      anchor = $item.anchor
      viewport = $item.viewport
      artifact = $item.artifact
      sha256 = $item.sha256
      review = 'MISSING_REVIEW'
      lineage = $null
      finding = 'No approved hash lineage or manual review entry.'
      status = 'FAIL'
    }
  }
}

$failed = @($reviewedItems | Where-Object status -ne 'PASS')
$result = [ordered]@{
  schema_version = 2
  day = 88
  generated_at = (Get-Date).ToString('o')
  review_basis = 'Original-size hash lineage for unchanged artifacts plus direct readable review of new 360x844 artifacts.'
  item_count = @($reviewedItems).Count
  pass_count = @($reviewedItems | Where-Object status -eq 'PASS').Count
  fail_count = $failed.Count
  items = @($reviewedItems)
  status = if ($failed.Count -eq 0) { 'PASS' } else { 'FAIL' }
}

[IO.File]::WriteAllText(
  $day88Path,
  "$($result | ConvertTo-Json -Depth 8)`n",
  [Text.UTF8Encoding]::new($false)
)
[pscustomobject]$result | Select-Object schema_version, day, generated_at, review_basis, item_count, pass_count, fail_count, status | ConvertTo-Json
if ($failed.Count -gt 0) { exit 1 }

