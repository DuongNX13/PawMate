[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'
$repo = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
$outDir = Join-Path $repo 'output-evidence\ui-v033-v034-runtime\day-83\windows'
New-Item -ItemType Directory -Force -Path $outDir | Out-Null

$protected = @(
  'mobile/lib/core/widgets/pawmate_bottom_nav.dart',
  'mobile/assets/icons/navigation/home.png',
  'mobile/assets/icons/navigation/vet.png',
  'mobile/assets/icons/navigation/health.png',
  'mobile/assets/icons/navigation/rescue.png',
  'mobile/assets/icons/navigation/profile.png',
  'mobile/assets/icons/navigation/navigation-icons-preview.png',
  'mobile/assets/icons/navigation/source-manifest.json'
)
$foundation = @(
  'mobile/lib/core/widgets/pawmate_page_scaffold.dart',
  'mobile/lib/core/widgets/pawmate_layout.dart',
  'mobile/lib/core/widgets/pawmate_adaptive.dart',
  'mobile/lib/core/widgets/pawmate_fixed_cta_bar.dart'
)

function Get-FileRecord([string]$relativePath) {
  $path = Join-Path $repo $relativePath
  $item = Get-Item -LiteralPath $path -ErrorAction Stop
  [ordered]@{
    path = $relativePath.Replace('\', '/')
    bytes = $item.Length
    sha256 = (Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash.ToLowerInvariant()
  }
}

$manifest = [ordered]@{
  schema_version = 1
  day = 83
  generated_at = (Get-Date).ToString('o')
  dependency = [ordered]@{
    id = 'D82-EXIT-20260827'
    validation = 'output-evidence/ui-v033-v034-runtime/day-82/windows/day82-validation.json'
    status = 'PASS'
  }
  protected_navigation = @($protected | ForEach-Object { Get-FileRecord $_ })
  foundation = @($foundation | ForEach-Object { Get-FileRecord $_ })
  git_status = @(git -C $repo status --short -- $foundation $protected)
  subst_p = @(subst | Select-String '^P:\\')
}

$path = Join-Path $outDir 'day83-baseline.json'
$manifest | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath $path -Encoding utf8
Write-Output $path
