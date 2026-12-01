[CmdletBinding()]
param([string]$RepoRoot)

$ErrorActionPreference = 'Stop'
if (-not $RepoRoot) {
  $RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
}

$evidence = Join-Path $RepoRoot 'output-evidence\ui-v033-v034-runtime\day-87\windows'
$rollback = Join-Path $evidence 'rollback'
New-Item -ItemType Directory -Path $rollback -Force | Out-Null

$allowlist = @(
  'mobile/lib/features/health/presentation/health_timeline_screen.dart',
  'mobile/lib/features/rescue/presentation/rescue_home_screen.dart',
  'mobile/lib/features/rescue/presentation/rescue_map_preview.dart',
  'mobile/lib/features/profile/presentation/profile_screen.dart'
)
foreach ($path in $allowlist) {
  $source = Join-Path $RepoRoot $path
  $target = Join-Path $rollback ($path.Replace('/', '__'))
  Copy-Item -LiteralPath $source -Destination $target -Force
}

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
  day = 87
  generated_at = (Get-Date).ToString('o')
  dependency = 'D86-EXIT-20260827'
  production_file_count = $manifest.Count
  allowlist = $allowlist
  protected = @('mobile/lib/core/widgets/pawmate_bottom_nav.dart', 'mobile/assets/icons/navigation')
  files = $manifest
}
[IO.File]::WriteAllText(
  (Join-Path $evidence 'day87-baseline.json'),
  "$($result | ConvertTo-Json -Depth 6)`n",
  [Text.UTF8Encoding]::new($false)
)
[pscustomobject]$result | Select-Object schema_version, day, generated_at, dependency, production_file_count, allowlist, protected | ConvertTo-Json -Depth 5
