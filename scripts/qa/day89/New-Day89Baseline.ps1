[CmdletBinding()]
param([string]$RepoRoot)

$ErrorActionPreference = 'Stop'
if (-not $RepoRoot) {
  $RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path
}

$evidence = Join-Path $RepoRoot 'output-evidence/ui-v033-v034-runtime/day-89/windows'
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
  day = 89
  generated_at = (Get-Date).ToString('o')
  dependency = 'D88-VIS-001'
  execution_mode = 'FIX_RETEST_GATE'
  production_file_count = $manifest.Count
  production_allowlist = @('mobile/lib/features/profile/presentation/profile_screen.dart')
  protected_navigation = @(
    'mobile/lib/core/widgets/pawmate_bottom_nav.dart',
    'mobile/lib/app/router/app_navigation.dart',
    'mobile/lib/app/router/app_router.dart'
  )
  protected = $roots
  files = $manifest
}
[IO.File]::WriteAllText(
  (Join-Path $evidence 'day89-baseline.json'),
  "$($result | ConvertTo-Json -Depth 7)`n",
  [Text.UTF8Encoding]::new($false)
)
[pscustomobject]$result | Select-Object day, generated_at, dependency, execution_mode, production_file_count, production_allowlist, protected_navigation | ConvertTo-Json -Depth 5

