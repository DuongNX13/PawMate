param(
  [Parameter(Mandatory)][string]$RunPath
)

$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path
$dayRoot = (Resolve-Path (Join-Path $root 'output-evidence/ui-v033-v034-runtime/day-105/android')).Path
$resolvedRun = (Resolve-Path -LiteralPath $RunPath).Path
if (-not $resolvedRun.StartsWith($dayRoot + [IO.Path]::DirectorySeparatorChar, [StringComparison]::OrdinalIgnoreCase)) {
  throw 'RunPath must be inside the Day105 Android evidence directory.'
}

$patterns = [ordered]@{
  bearer = '(?i)\bBearer\s+[A-Za-z0-9._~+/-]+=*'
  jwt = '\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b'
  api_key = '(?i)\b(?:sk|ghp|glpat|sbp)_[A-Za-z0-9_-]{16,}\b'
  email = '(?i)(?<![A-Z0-9._%+-])[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}(?![A-Z0-9.-])'
  vietnam_phone = '(?<![A-Fa-f0-9.-])(?:\+84|0(?:3|5|7|8|9))(?:[ .-]?\d){8}(?![A-Fa-f0-9.-])'
  coordinate = '(?<!\d)-?\d{1,2}\.\d{4,}\s*[,;]\s*-?\d{2,3}\.\d{4,}(?!\d)'
}

$files = @(Get-ChildItem -LiteralPath $resolvedRun -Recurse -File | Where-Object {
  $_.Extension -in @('.log', '.txt', '.xml', '.json') -and
  $_.Name -notin @('data-scan.json', 'acceptance-manifest.json', 'acceptance-validation.json')
})
$findings = @()
$allowed = @()
foreach ($file in $files) {
  $text = Get-Content -LiteralPath $file.FullName -Raw -ErrorAction SilentlyContinue
  if ($null -eq $text) { continue }
  foreach ($kind in $patterns.Keys) {
    foreach ($match in [regex]::Matches($text, $patterns[$kind])) {
      $value = $match.Value
      $isFixture = $kind -eq 'email' -and $value -match '(?i)@(example\.com|example\.test)$'
      $isAndroidIdentity = $kind -eq 'email' -and (
        $value -match '(?i)^\d+@(com\.(pawmate|google)\.|android\.)' -or
        $value -match '(?i)^android\.hardware\..+@'
      )
      $isPublicCoordinateFixture = $kind -eq 'coordinate' -and
        ($value -replace '\s', '') -eq '10.7769,106.7009'
      $entry = [ordered]@{
        file = $file.FullName.Substring($resolvedRun.Length + 1).Replace('\', '/')
        kind = $kind
        value = $value
        reason = if ($isFixture) {
          'allowlisted synthetic example domain'
        } elseif ($isAndroidIdentity) {
          'Android UID or HAL identity, not an email address'
        } elseif ($isPublicCoordinateFixture) {
          'declared public test coordinate fixture'
        } else {
          'not allowlisted'
        }
      }
      if ($isFixture -or $isAndroidIdentity -or $isPublicCoordinateFixture) {
        $allowed += $entry
      } else {
        $findings += $entry
      }
    }
  }
}

$result = [ordered]@{
  schema = 'pawmate.day105.data-scan.v1'
  scanned_at = (Get-Date).ToUniversalTime().ToString('o')
  files_scanned = $files.Count
  patterns = @($patterns.Keys)
  allowed_fixtures_or_platform_identities = $allowed
  findings = $findings
  status = if ($findings.Count -eq 0) { 'PASS' } else { 'FAIL' }
}
$result | ConvertTo-Json -Depth 6 | Set-Content -LiteralPath (Join-Path $resolvedRun 'data-scan.json') -Encoding utf8
if ($result.status -ne 'PASS') { throw 'Day105 evidence data scan found non-allowlisted values.' }
Write-Output "DAY105_DATA_SCAN_PASS files=$($files.Count)"
