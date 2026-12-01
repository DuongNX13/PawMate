#requires -Version 7.0
[CmdletBinding()]
param(
    [string]$RepoRoot = 'D:\My Playground\PawMate',
    [string]$OutputRoot = 'output-evidence/ui-v033-v034-runtime/day-80/windows/blocker-closure'
)

$ErrorActionPreference = 'Stop'
$outputPath = Join-Path $RepoRoot $OutputRoot
New-Item -ItemType Directory -Force -Path $outputPath | Out-Null
$registryKey = 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\AppModelUnlock'
$registryState = [ordered]@{
    keyExists = Test-Path -LiteralPath $registryKey
    allowDevelopmentWithoutDevLicense = $null
    allowAllTrustedApps = $null
}
if ($registryState.keyExists) {
    $properties = Get-ItemProperty -LiteralPath $registryKey
    $registryState.allowDevelopmentWithoutDevLicense = $properties.AllowDevelopmentWithoutDevLicense
    $registryState.allowAllTrustedApps = $properties.AllowAllTrustedApps
}
$identity = [Security.Principal.WindowsIdentity]::GetCurrent()
$principal = [Security.Principal.WindowsPrincipal]::new($identity)
$target = Join-Path $outputPath 'symlink-probe-target'
$link = Join-Path $outputPath 'symlink-probe-link'
New-Item -ItemType Directory -Force -Path $target | Out-Null
$success = $false
$errorText = $null
try {
    New-Item -ItemType SymbolicLink -Path $link -Target $target -ErrorAction Stop | Out-Null
    $success = $true
} catch {
    $errorText = $_.Exception.Message
}
$probe = [ordered]@{
    capturedAt = [DateTimeOffset]::UtcNow.ToString('o')
    user = $identity.Name
    elevated = $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
    registry = $registryState
    probe = [ordered]@{
        success = $success
        target = $target
        link = $link
        error = $errorText
        linkType = if (Test-Path -LiteralPath $link) { (Get-Item -LiteralPath $link).LinkType } else { $null }
    }
}
$probe | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath (Join-Path $outputPath 'symlink-probe.json') -Encoding UTF8
if (Test-Path -LiteralPath $link) { Remove-Item -LiteralPath $link -Force }
if (Test-Path -LiteralPath $target) { Remove-Item -LiteralPath $target -Force }
$probe | ConvertTo-Json -Depth 8
if (-not $success) { exit 1 }
exit 0
