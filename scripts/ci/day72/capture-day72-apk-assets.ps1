[CmdletBinding()]
param(
  [string]$Root = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
)

$ErrorActionPreference = 'Stop'
$apk = Join-Path $Root (
  'output-evidence\day72\pawmate-day72-st20-fixed-android-test-debug.apk'
)
$output = Join-Path $Root 'output-evidence\day72\day72-apk-assets.json'
if (!(Test-Path -LiteralPath $apk -PathType Leaf)) {
  throw 'The exact Day 72 APK does not exist.'
}

$jar = (Get-Command jar -ErrorAction Stop).Source
$entries = @(& $jar tf $apk)
if ($LASTEXITCODE -ne 0) {
  throw "APK archive inspection failed with exit $LASTEXITCODE."
}
$flutterAssets = @(
  $entries |
    Where-Object {
      $_ -like 'assets/flutter_assets/*' -and -not $_.EndsWith('/')
    }
)
$materialIcons = @(
  $flutterAssets |
    Where-Object { $_ -eq 'assets/flutter_assets/fonts/MaterialIcons-Regular.otf' }
)
$beVietnamPro = @(
  $flutterAssets |
    Where-Object { $_ -like '*BeVietnamPro*' }
)
$appAssets = @(
  $flutterAssets |
    Where-Object { $_ -like 'assets/flutter_assets/assets/*' }
)
$status = if (
  $flutterAssets.Count -eq 33 -and
  $materialIcons.Count -eq 1 -and
  $beVietnamPro.Count -eq 4 -and
  $appAssets.Count -eq 21
) { 'PASS' } else { 'FAIL' }
$result = [ordered]@{
  schemaVersion = 1
  day = 72
  status = $status
  exactApk = [ordered]@{
    path = 'output-evidence/day72/pawmate-day72-st20-fixed-android-test-debug.apk'
    bytes = (Get-Item -LiteralPath $apk).Length
    sha256 = (
      Get-FileHash -LiteralPath $apk -Algorithm SHA256
    ).Hash.ToLowerInvariant()
  }
  flutterAssetFiles = $flutterAssets.Count
  materialIconsPresent = $materialIcons.Count -eq 1
  beVietnamProFontFiles = $beVietnamPro.Count
  appAssetFiles = $appAssets.Count
  expected = [ordered]@{
    flutterAssetFiles = 33
    beVietnamProFontFiles = 4
    appAssetFiles = 21
  }
  capturedAt = (Get-Date).ToString('o')
}
[System.IO.File]::WriteAllText(
  $output,
  "$($result | ConvertTo-Json -Depth 6)$([Environment]::NewLine)",
  [System.Text.UTF8Encoding]::new($false)
)
$result | ConvertTo-Json -Depth 6
if ($status -ne 'PASS') { exit 1 }
