[CmdletBinding()]
param([string]$RepoRoot)

$ErrorActionPreference = 'Stop'
if (-not $RepoRoot) {
  $RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
}
$outDir = Join-Path $RepoRoot 'output-evidence\ui-v033-v034-runtime\day-84\windows'
New-Item -ItemType Directory -Force -Path $outDir | Out-Null
$roots = @(
  'mobile/lib',
  'mobile/assets',
  'mobile/pubspec.yaml',
  'mobile/pubspec.lock',
  'mobile/android',
  'mobile/ios',
  'backend/src',
  'backend/prisma'
)
$files = foreach ($relativeRoot in $roots) {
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
$records = @($files | Sort-Object FullName -Unique | ForEach-Object {
  [pscustomobject][ordered]@{
    path = $_.FullName.Substring($RepoRoot.Length + 1).Replace('\', '/')
    bytes = $_.Length
    sha256 = (Get-FileHash -LiteralPath $_.FullName -Algorithm SHA256).Hash.ToLowerInvariant()
  }
})
$manifest = [ordered]@{
  schema_version = 1
  day = 84
  generated_at = (Get-Date).ToString('o')
  dependency = 'D83-EXIT-20260827'
  production_file_count = $records.Count
  files = $records
}
$path = Join-Path $outDir 'day84-production-baseline.json'
$manifest | ConvertTo-Json -Depth 6 | Set-Content -LiteralPath $path -Encoding utf8
Write-Output $path
