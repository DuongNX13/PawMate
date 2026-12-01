param(
  [string]$RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path,
  [string]$OutputPath = 'output-evidence/ui-v033-v034-runtime/day-82/windows/day82-baseline.json'
)

$ErrorActionPreference = 'Stop'
$tracked = @(
  'mobile/lib/app/theme/app_tokens.dart',
  'mobile/lib/app/theme/app_text_styles.dart',
  'mobile/lib/app/theme/app_theme.dart',
  'mobile/lib/core/widgets/pawmate_button.dart',
  'mobile/lib/core/widgets/pawmate_icon_button.dart',
  'mobile/lib/core/widgets/pawmate_text_field.dart',
  'mobile/lib/core/widgets/pawmate_card.dart',
  'mobile/lib/core/widgets/pawmate_chip.dart',
  'mobile/lib/core/widgets/pawmate_badge.dart',
  'mobile/lib/core/widgets/pawmate_avatar.dart',
  'mobile/lib/core/widgets/pawmate_media.dart',
  'mobile/lib/core/widgets/pawmate_skeleton.dart',
  'mobile/lib/core/widgets/pawmate_state_view.dart',
  'mobile/lib/core/widgets/pawmate_status.dart',
  'mobile/lib/core/widgets/pawmate_ui.dart',
  'mobile/test/app/theme/design_token_contract_test.dart',
  'mobile/test/core/widgets/pawmate_primitives_test.dart',
  'mobile/test/core/widgets/day82_shared_primitives_test.dart',
  'mobile/test/test_support/day82_component_catalog.dart',
  'docs/design/day82_component_catalog.md'
)

$protected = @('mobile/lib/core/widgets/pawmate_bottom_nav.dart')
$navRoot = Join-Path $RepoRoot 'mobile/assets/icons/navigation'
if (Test-Path -LiteralPath $navRoot) {
  $protected += Get-ChildItem -LiteralPath $navRoot -File -Recurse |
    ForEach-Object { $_.FullName.Substring($RepoRoot.Length + 1).Replace('\', '/') }
}

function Get-Record([string]$relativePath) {
  $absolutePath = Join-Path $RepoRoot $relativePath
  if (-not (Test-Path -LiteralPath $absolutePath -PathType Leaf)) {
    return [ordered]@{ path = $relativePath; exists = $false; bytes = 0; sha256 = $null }
  }
  $item = Get-Item -LiteralPath $absolutePath
  return [ordered]@{
    path = $relativePath
    exists = $true
    bytes = $item.Length
    sha256 = (Get-FileHash -LiteralPath $absolutePath -Algorithm SHA256).Hash.ToLowerInvariant()
  }
}

Push-Location $RepoRoot
try {
  $result = [ordered]@{
    schema_version = 1
    day = 82
    captured_at = (Get-Date).ToString('o')
    repo_root = $RepoRoot
    commit_sha = (& git rev-parse HEAD).Trim()
    branch = (& git branch --show-current).Trim()
    allowlist_baseline = @($tracked | ForEach-Object { Get-Record $_ })
    protected_navigation_baseline = @($protected | Sort-Object -Unique | ForEach-Object { Get-Record $_ })
    git_status_porcelain = @(& git status --short)
  }
  $absoluteOutput = Join-Path $RepoRoot $OutputPath
  $parent = Split-Path -Parent $absoluteOutput
  New-Item -ItemType Directory -Force -Path $parent | Out-Null
  $result | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath $absoluteOutput -Encoding utf8
  Write-Output $absoluteOutput
} finally {
  Pop-Location
}
