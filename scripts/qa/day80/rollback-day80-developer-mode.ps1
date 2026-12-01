# Run elevated only if rollback is explicitly requested.
[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'
$registryKey = 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\AppModelUnlock'
if (Test-Path -LiteralPath $registryKey) {
    Remove-ItemProperty -LiteralPath $registryKey -Name 'AllowDevelopmentWithoutDevLicense' -ErrorAction SilentlyContinue
}
$remaining = (Get-ItemProperty -LiteralPath $registryKey -Name 'AllowDevelopmentWithoutDevLicense' -ErrorAction SilentlyContinue).AllowDevelopmentWithoutDevLicense
if ($null -ne $remaining) { throw 'Rollback failed: AllowDevelopmentWithoutDevLicense still exists.' }
