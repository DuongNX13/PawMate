[CmdletBinding()]
param(
    [string]$ResultPath = 'D:\My Playground\PawMate\output-evidence\ui-v033-v034-runtime\day-80\windows\blocker-closure\developer-mode-elevated-result.json'
)

$ErrorActionPreference = 'Stop'
$registryKey = 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\AppModelUnlock'
$result = [ordered]@{
    startedAt = [DateTimeOffset]::UtcNow.ToString('o')
    target = 'HKLM\SOFTWARE\Microsoft\Windows\CurrentVersion\AppModelUnlock\AllowDevelopmentWithoutDevLicense'
    requestedValue = 1
    success = $false
    actualValue = $null
    error = $null
}
try {
    if (-not (Test-Path -LiteralPath $registryKey)) {
        New-Item -Path $registryKey -Force | Out-Null
    }
    New-ItemProperty -LiteralPath $registryKey -Name 'AllowDevelopmentWithoutDevLicense' -PropertyType DWord -Value 1 -Force | Out-Null
    $result.actualValue = (Get-ItemProperty -LiteralPath $registryKey -Name 'AllowDevelopmentWithoutDevLicense').AllowDevelopmentWithoutDevLicense
    $result.success = ($result.actualValue -eq 1)
} catch {
    $result.error = $_.Exception.ToString()
}
$result.finishedAt = [DateTimeOffset]::UtcNow.ToString('o')
$parent = Split-Path -Parent $ResultPath
New-Item -ItemType Directory -Force -Path $parent | Out-Null
$result | ConvertTo-Json -Depth 5 | Set-Content -LiteralPath $ResultPath -Encoding UTF8
if (-not $result.success) { exit 1 }
exit 0
