#requires -Version 7.0
[CmdletBinding()]
param(
    [string]$RepoRoot = 'D:\My Playground\PawMate',
    [string]$OutputRoot = 'output-evidence/ui-v033-v034-runtime/day-80/windows/blocker-closure'
)

$ErrorActionPreference = 'Stop'
$outputPath = Join-Path $RepoRoot $OutputRoot
$target = Join-Path $outputPath 'junction-probe-target'
$junction = Join-Path $outputPath 'junction-probe-link'
New-Item -ItemType Directory -Force -Path $target | Out-Null
New-Item -ItemType Junction -Path $junction -Target (Resolve-Path $target).Path | Out-Null
$dart = 'D:\mp\tools\flutter\bin\dart.bat'
$probeScript = Join-Path $RepoRoot 'scripts\qa\day80\probe-junction-as-dart-link.dart'
$output = & $dart $probeScript $junction 2>&1
$exit = $LASTEXITCODE
$result = [ordered]@{
    exitCode = $exit
    junctionLinkType = (Get-Item -LiteralPath $junction).LinkType
    junctionTarget = @((Get-Item -LiteralPath $junction).Target)
    dartOutput = @($output | ForEach-Object { [string]$_ })
}
$result | ConvertTo-Json -Depth 5 | Set-Content -LiteralPath (Join-Path $outputPath 'junction-as-dart-link-probe.json') -Encoding UTF8
Remove-Item -LiteralPath $junction -Force
Remove-Item -LiteralPath $target -Force
$result | ConvertTo-Json -Depth 5
exit $exit
