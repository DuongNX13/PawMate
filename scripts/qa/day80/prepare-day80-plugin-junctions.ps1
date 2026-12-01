#requires -Version 7.0
[CmdletBinding()]
param(
    [string]$RepoRoot = 'D:\My Playground\PawMate',
    [string]$OutputRoot = 'output-evidence/ui-v033-v034-runtime/day-80/windows/blocker-closure'
)

$ErrorActionPreference = 'Stop'
$repo = (Resolve-Path $RepoRoot).Path
$metadataPath = Join-Path $repo 'mobile\.flutter-plugins-dependencies'
$metadata = Get-Content -LiteralPath $metadataPath -Raw -Encoding UTF8 | ConvertFrom-Json
$platformRoots = [ordered]@{
    windows = Join-Path $repo 'mobile\windows\flutter\ephemeral\.plugin_symlinks'
    linux = Join-Path $repo 'mobile\linux\flutter\ephemeral\.plugin_symlinks'
}
$rows = [Collections.Generic.List[object]]::new()
foreach ($platform in $platformRoots.Keys) {
    $root = $platformRoots[$platform]
    New-Item -ItemType Directory -Force -Path $root | Out-Null
    foreach ($plugin in @($metadata.plugins.$platform)) {
        $name = [string]$plugin.name
        if ($name -notmatch '^[A-Za-z0-9_.+-]+$') { throw "Unsafe plugin name: $name" }
        $target = (Resolve-Path ([string]$plugin.path)).Path.TrimEnd('\')
        $link = Join-Path $root $name
        $created = $false
        if (Test-Path -LiteralPath $link) {
            $item = Get-Item -LiteralPath $link -Force
            if ($item.LinkType -ne 'Junction') { throw "Existing plugin path is not a junction: $link" }
            $actualTarget = @($item.Target)[0].TrimEnd('\')
            if (-not [string]::Equals($actualTarget, $target, [StringComparison]::OrdinalIgnoreCase)) {
                throw "Junction target mismatch for $link. Expected $target, actual $actualTarget"
            }
        } else {
            New-Item -ItemType Junction -Path $link -Target $target | Out-Null
            $created = $true
        }
        $dartProbe = & 'D:\mp\tools\flutter\bin\dart.bat' (Join-Path $repo 'scripts\qa\day80\probe-junction-as-dart-link.dart') $link 2>&1
        if ($LASTEXITCODE -ne 0 -or @($dartProbe) -notcontains 'linkExists=true') {
            throw "Dart Link.existsSync verification failed for $link"
        }
        $rows.Add([pscustomobject]@{
            platform = $platform
            name = $name
            link = $link
            target = $target
            createdByRun = $created
            dartLinkExists = $true
        })
    }
}
$outputPath = Join-Path $repo $OutputRoot
New-Item -ItemType Directory -Force -Path $outputPath | Out-Null
$manifestPath = Join-Path $outputPath 'plugin-junction-manifest.json'
$result = [ordered]@{
    generatedAt = [DateTimeOffset]::UtcNow.ToString('o')
    metadataSha256 = (Get-FileHash -LiteralPath $metadataPath -Algorithm SHA256).Hash.ToLowerInvariant()
    count = $rows.Count
    created = @($rows | Where-Object createdByRun).Count
    reused = @($rows | Where-Object { -not $_.createdByRun }).Count
    rows = @($rows)
}
$result | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath $manifestPath -Encoding UTF8
$result | ConvertTo-Json -Depth 8
