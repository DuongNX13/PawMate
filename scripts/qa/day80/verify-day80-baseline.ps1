#requires -Version 7.0
[CmdletBinding()]
param(
    [string]$RepoRoot,
    [string]$OutputRoot = 'output-evidence/ui-v033-v034-runtime/day-80/windows'
)

$ErrorActionPreference = 'Stop'
$RepoRoot = if ([string]::IsNullOrWhiteSpace($RepoRoot)) {
    (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
} else { (Resolve-Path $RepoRoot).Path }
$outputPath = Join-Path $RepoRoot $OutputRoot
$result = Get-Content -LiteralPath (Join-Path $outputPath 'day80-baseline-result.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$commands = @(Get-Content -LiteralPath (Join-Path $outputPath 'command-results.json') -Raw -Encoding UTF8 | ConvertFrom-Json)
$toolchain = Get-Content -LiteralPath (Join-Path $outputPath 'toolchain-lock-manifest.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$manifest = @(Import-Csv -LiteralPath (Join-Path $outputPath 'day80-artifact-manifest.csv'))
$required = @('mobile-pub-get','mobile-analyze','mobile-test','backend-lint','backend-test','backend-build','backend-prisma-validate')

$checks = [Collections.Generic.List[object]]::new()
function Add-Check([string]$Id, [bool]$Pass, [string]$Detail) {
    $checks.Add([pscustomobject]@{ id = $Id; status = if ($Pass) { 'PASS' } else { 'FAIL' }; detail = $Detail })
}
Add-Check 'D80-V-001' ($result.status -eq 'PASS') "result=$($result.status)"
Add-Check 'D80-V-002' ($result.oldSdkReferencesInitial -gt 0 -and $result.oldSdkReferencesAfter -eq 0) "old refs initial/current/final $($result.oldSdkReferencesInitial)/$($result.oldSdkReferencesBefore)/$($result.oldSdkReferencesAfter)"
Add-Check 'D80-V-003' ($result.flutterRoot -match 'D:/(?:mp|My%20Playground)/tools/flutter') "flutterRoot=$($result.flutterRoot)"
Add-Check 'D80-V-004' ([bool]$toolchain.androidSdkVerified) "androidSdkVerified=$($toolchain.androidSdkVerified)"
Add-Check 'D80-V-004A' ($result.toolchainVersionsMatch -eq $true) "versionChecks=$($toolchain.versionChecks | ConvertTo-Json -Compress)"
Add-Check 'D80-V-005' (@($result.requiredCommandFailuresEffective).Count -eq 0) "effective failures=$(@($result.requiredCommandFailuresEffective).Count); raw pub-get exit=$($result.pubGetRawExitCode); effective=$($result.pubGetEffectiveStatus)"
Add-Check 'D80-V-006' ($result.backendSuitesPassed -ge 41 -and $result.backendTestsPassed -ge 348) "backend suites/tests=$($result.backendSuitesPassed)/$($result.backendTestsPassed)"
Add-Check 'D80-V-007' ($result.productionSourceMutationByDay80 -eq 0) "productionSourceMutationByDay80=$($result.productionSourceMutationByDay80)"

$hashMismatches = [Collections.Generic.List[string]]::new()
foreach ($row in $manifest) {
    $path = Join-Path $RepoRoot ($row.path -replace '/', '\')
    if (-not (Test-Path -LiteralPath $path -PathType Leaf)) { $hashMismatches.Add("missing:$($row.path)"); continue }
    $actual = (Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash.ToLowerInvariant()
    if ($actual -ne $row.sha256.ToLowerInvariant()) { $hashMismatches.Add("hash:$($row.path)") }
}
Add-Check 'D80-V-008' ($hashMismatches.Count -eq 0) "artifact hash mismatches=$($hashMismatches.Count)"

$metadata = Get-Content -LiteralPath (Join-Path $outputPath 'dependency-metadata.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$pubspecYamlBefore = $metadata.before | Where-Object path -eq 'mobile/pubspec.yaml'
$pubspecYamlAfter = $metadata.afterPubGet | Where-Object path -eq 'mobile/pubspec.yaml'
$backendPackageBefore = $metadata.before | Where-Object path -eq 'backend/package.json'
$backendPackageAfter = $metadata.afterPubGet | Where-Object path -eq 'backend/package.json'
$schemaBefore = $metadata.before | Where-Object path -eq 'backend/prisma/schema.prisma'
$schemaAfter = $metadata.afterPubGet | Where-Object path -eq 'backend/prisma/schema.prisma'
$protectedStable = (
    $pubspecYamlBefore.sha256 -eq $pubspecYamlAfter.sha256 -and
    $backendPackageBefore.sha256 -eq $backendPackageAfter.sha256 -and
    $schemaBefore.sha256 -eq $schemaAfter.sha256
)
Add-Check 'D80-V-009' $protectedStable 'pubspec.yaml, backend package.json and Prisma schema unchanged by pub get'

$day79ProtectedPath = Join-Path $RepoRoot 'output-evidence/ui-v033-v034-runtime/day-79/windows/protected-path-manifest.csv'
$day79Protected = @(Import-Csv -LiteralPath $day79ProtectedPath)
$protectedDelta = [Collections.Generic.List[object]]::new()
foreach ($row in $day79Protected) {
    if ($row.exists -ne 'True') { continue }
    $path = Join-Path $RepoRoot ($row.path -replace '/', '\')
    $actualHash = if (Test-Path -LiteralPath $path -PathType Leaf) {
        (Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash.ToLowerInvariant()
    } else { $null }
    if ($actualHash -ne $row.sha256.ToLowerInvariant()) {
        $protectedDelta.Add([pscustomobject]@{
            path = $row.path
            beforeSha256 = $row.sha256.ToLowerInvariant()
            afterSha256 = $actualHash
            allowedByDay80Deviation = ($row.path -eq 'mobile/android/local.properties')
        })
    }
}
$protectedDeltaResult = [ordered]@{
    baselineFiles = $day79Protected.Count
    driftCount = $protectedDelta.Count
    allowedDriftCount = @($protectedDelta | Where-Object allowedByDay80Deviation).Count
    unapprovedDriftCount = @($protectedDelta | Where-Object { -not $_.allowedByDay80Deviation }).Count
    rows = @($protectedDelta)
}
$protectedDeltaResult | ConvertTo-Json -Depth 6 | Set-Content -LiteralPath (Join-Path $outputPath 'day80-protected-delta.json') -Encoding UTF8
Add-Check 'D80-V-010' ($protectedDeltaResult.unapprovedDriftCount -eq 0 -and $protectedDeltaResult.driftCount -le 1) "protected files=$($protectedDeltaResult.baselineFiles), drift=$($protectedDeltaResult.driftCount), unapproved=$($protectedDeltaResult.unapprovedDriftCount)"

$validationStatus = if (@($checks | Where-Object status -eq 'FAIL').Count -eq 0) { 'PASS' } else { 'FAIL' }
$validation = [ordered]@{
    schemaVersion = 1
    day = 80
    status = $validationStatus
    validatedAt = [DateTimeOffset]::UtcNow.ToString('o')
    checks = @($checks)
    artifactFilesChecked = $manifest.Count
    hashMismatches = @($hashMismatches)
}
$validation | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath (Join-Path $outputPath 'day80-baseline-validation.json') -Encoding UTF8
$validation | ConvertTo-Json -Depth 8
if ($validationStatus -ne 'PASS') { exit 1 }
exit 0
