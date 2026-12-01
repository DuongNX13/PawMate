[CmdletBinding()]
param([string]$RepoRoot)

$ErrorActionPreference = 'Stop'
if (-not $RepoRoot) {
  $RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path
}

$evidence = Join-Path $RepoRoot 'output-evidence/ui-v033-v034-runtime/day-88/windows'
New-Item -ItemType Directory -Path $evidence -Force | Out-Null
$roots = @(
  'mobile/lib', 'mobile/assets', 'mobile/pubspec.yaml', 'mobile/pubspec.lock',
  'mobile/android', 'mobile/ios', 'backend/src', 'backend/prisma'
)
$files = foreach ($relativeRoot in $roots) {
  $absolute = Join-Path $RepoRoot $relativeRoot
  if (-not (Test-Path -LiteralPath $absolute)) { continue }
  $item = Get-Item -LiteralPath $absolute
  if ($item.PSIsContainer) {
    Get-ChildItem -LiteralPath $absolute -File -Recurse | Where-Object {
      $_.FullName -notmatch '[\\/](build|\.dart_tool|node_modules|Pods|\.gradle)[\\/]'
    }
  } else { $item }
}
$manifest = @($files | Sort-Object FullName -Unique | ForEach-Object {
  [ordered]@{
    path = $_.FullName.Substring($RepoRoot.Length + 1).Replace('\', '/')
    bytes = $_.Length
    sha256 = (Get-FileHash -LiteralPath $_.FullName -Algorithm SHA256).Hash.ToLowerInvariant()
  }
})
$result = [ordered]@{
  schema_version = 1
  day = 88
  generated_at = (Get-Date).ToString('o')
  dependency = 'D87-EXIT-20260828'
  execution_mode = 'TEST_READ_ONLY'
  production_file_count = $manifest.Count
  production_allowlist = @()
  protected = $roots
  files = $manifest
}
[IO.File]::WriteAllText(
  (Join-Path $evidence 'day88-baseline.json'),
  "$($result | ConvertTo-Json -Depth 6)`n",
  [Text.UTF8Encoding]::new($false)
)
[pscustomobject]$result | Select-Object schema_version, day, generated_at, dependency, execution_mode, production_file_count, production_allowlist, protected | ConvertTo-Json -Depth 5
