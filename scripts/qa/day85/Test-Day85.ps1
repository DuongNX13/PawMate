[CmdletBinding()]
param([string]$RepoRoot)

$ErrorActionPreference = 'Stop'
if (-not $RepoRoot) { $RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path }
$evidence = Join-Path $RepoRoot 'output-evidence\ui-v033-v034-runtime\day-85\windows'
$baseline = Get-Content (Join-Path $evidence 'day85-production-baseline.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$commandNames = @('d85-focused-foundation','d85-foundation-full','d85-golden','d85-router-smoke','d85-flutter-analyze','d85-full-regression')
$commands = [ordered]@{}
foreach ($name in $commandNames) {
  $commands[$name] = Get-Content (Join-Path $evidence "$name.result.json") -Raw -Encoding UTF8 | ConvertFrom-Json
}
$current = @($baseline.files | ForEach-Object {
  $absolute = Join-Path $RepoRoot $_.path
  if (Test-Path -LiteralPath $absolute) {
    [pscustomobject]@{path=$_.path;bytes=(Get-Item $absolute).Length;sha256=(Get-FileHash $absolute -Algorithm SHA256).Hash.ToLowerInvariant()}
  }
})
$currentByPath = @{}; foreach ($item in $current) { $currentByPath[$item.path] = $item }
$drift = @($baseline.files | Where-Object {
  -not $currentByPath.ContainsKey($_.path) -or $currentByPath[$_.path].sha256 -ne $_.sha256 -or $currentByPath[$_.path].bytes -ne $_.bytes
} | ForEach-Object { $_.path })
$roots = @('mobile/lib','mobile/assets','mobile/pubspec.yaml','mobile/pubspec.lock','mobile/android','mobile/ios','backend/src','backend/prisma')
$allFiles = foreach ($relativeRoot in $roots) {
  $absolute = Join-Path $RepoRoot $relativeRoot
  if (-not (Test-Path $absolute)) { continue }
  $item = Get-Item $absolute
  if ($item.PSIsContainer) {
    Get-ChildItem $absolute -File -Recurse | Where-Object { $_.FullName -notmatch '[\\/](build|\.dart_tool|node_modules|Pods|\.gradle)[\\/]' }
  } else { $item }
}
$allPaths = @($allFiles | Sort-Object FullName -Unique | ForEach-Object { $_.FullName.Substring($RepoRoot.Length+1).Replace('\','/') })
$baselinePaths = @{}; foreach ($item in $baseline.files) { $baselinePaths[$item.path]=$true }
$added = @($allPaths | Where-Object { -not $baselinePaths.ContainsKey($_) })
$removed = @($baseline.files.path | Where-Object { -not (Test-Path (Join-Path $RepoRoot $_)) })
$failedCommands = @($commandNames | Where-Object { [int]$commands[$_].exit_code -ne 0 })
$status = if ($failedCommands.Count -eq 0 -and $drift.Count -eq 0 -and $added.Count -eq 0 -and $removed.Count -eq 0) {'PASS'} else {'FAIL'}
$result = [ordered]@{
  schema_version=1
  day=85
  gate='F0-FOUNDATION'
  generated_at=(Get-Date).ToString('o')
  status=$status
  day84_open_p0_p1=0
  commands=$commands
  failed_commands=$failedCommands
  production=[ordered]@{baseline_files=$baseline.production_file_count;current_files=$allPaths.Count;drift_count=$drift.Count;added_count=$added.Count;removed_count=$removed.Count;drift=$drift;added=$added;removed=$removed}
  hosted_ios_voiceover='G4C_DAY118_TO_DAY124_NOT_F0_BLOCKER'
}
$path = Join-Path $evidence 'day85-validation.json'
[IO.File]::WriteAllText($path,"$($result|ConvertTo-Json -Depth 8)`n",[Text.UTF8Encoding]::new($false))
$result | ConvertTo-Json -Depth 8
if ($status -ne 'PASS') { exit 1 }
