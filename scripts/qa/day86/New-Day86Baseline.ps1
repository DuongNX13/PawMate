[CmdletBinding()]
param([string]$RepoRoot)

$ErrorActionPreference = 'Stop'
if (-not $RepoRoot) { $RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path }
$out = Join-Path $RepoRoot 'output-evidence\ui-v033-v034-runtime\day-86\windows'
$rollback = Join-Path $out 'rollback'
New-Item -ItemType Directory -Force -Path $rollback | Out-Null
$roots = @('mobile/lib','mobile/assets','mobile/pubspec.yaml','mobile/pubspec.lock','mobile/android','mobile/ios','backend/src','backend/prisma')
$files = foreach($relative in $roots){
  $absolute=Join-Path $RepoRoot $relative
  if(-not(Test-Path $absolute)){continue}
  $item=Get-Item $absolute
  if($item.PSIsContainer){Get-ChildItem $absolute -File -Recurse|Where-Object{$_.FullName -notmatch '[\\/](build|\.dart_tool|node_modules|Pods|\.gradle)[\\/]'}}else{$item}
}
$records=@($files|Sort-Object FullName -Unique|ForEach-Object{[pscustomobject][ordered]@{path=$_.FullName.Substring($RepoRoot.Length+1).Replace('\','/');bytes=$_.Length;sha256=(Get-FileHash $_.FullName -Algorithm SHA256).Hash.ToLowerInvariant()}})
$homeSource='mobile/lib/features/pets/presentation/pet_list_screen.dart'
Copy-Item -LiteralPath (Join-Path $RepoRoot $homeSource) -Destination (Join-Path $rollback 'pet_list_screen.dart') -Force
$manifest=[ordered]@{schema_version=1;day=86;generated_at=(Get-Date).ToString('o');dependency='F0-FOUNDATION-20260827';production_file_count=$records.Count;allowlist=@($homeSource);protected=@('mobile/lib/core/widgets/pawmate_bottom_nav.dart','mobile/assets/icons/navigation');files=$records}
$path=Join-Path $out 'day86-baseline.json'
$manifest|ConvertTo-Json -Depth 6|Set-Content $path -Encoding utf8
$path
