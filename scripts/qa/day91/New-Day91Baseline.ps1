[CmdletBinding()]
param([string]$RepoRoot)

$ErrorActionPreference = 'Stop'
if (-not $RepoRoot) { $RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path }
$evidence = Join-Path $RepoRoot 'output-evidence/ui-v033-v034-runtime/day-91/windows'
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
$anchorPath = Join-Path $RepoRoot 'output-evidence/ui-v033-v034-runtime/day-89/windows/A0-ANCHORS-lock-manifest.json'
$result = [ordered]@{
  schema_version = 1
  day = 91
  generated_at = (Get-Date).ToString('o')
  dependency = 'D90-EXIT-20260828'
  anchor_gate = 'A0-ANCHORS-20260828'
  anchor_manifest_sha256 = (Get-FileHash -LiteralPath $anchorPath -Algorithm SHA256).Hash.ToLowerInvariant()
  production_file_count = $manifest.Count
  production_allowlist = @(
    'mobile/lib/features/pets/presentation/create_pet_screen.dart',
    'mobile/lib/features/pets/presentation/pet_detail_screen.dart'
  )
  files = $manifest
}
[IO.File]::WriteAllText((Join-Path $evidence 'day91-baseline.json'), "$($result | ConvertTo-Json -Depth 7)`n", [Text.UTF8Encoding]::new($false))
[pscustomobject]$result | Select-Object day, generated_at, dependency, anchor_gate, anchor_manifest_sha256, production_file_count, production_allowlist | ConvertTo-Json -Depth 5
