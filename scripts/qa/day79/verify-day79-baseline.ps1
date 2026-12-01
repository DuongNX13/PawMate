[CmdletBinding()]
param(
    [string]$RepoRoot,
    [string]$OutputRoot = 'output-evidence/ui-v033-v034-runtime/day-79/windows'
)

$ErrorActionPreference = 'Stop'
$RepoRoot = if ([string]::IsNullOrWhiteSpace($RepoRoot)) {
    (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
} else {
    (Resolve-Path $RepoRoot).Path
}
$outputPath = Join-Path $RepoRoot $OutputRoot
$resultPath = Join-Path $outputPath 'day79-baseline-result.json'
$summaryPath = Join-Path $outputPath 'dirty-worktree-summary.json'
$transitionPath = Join-Path $outputPath 'day78-transition-audit.json'
$manifestPath = Join-Path $outputPath 'day79-artifact-manifest.csv'
$classificationPath = Join-Path $outputPath 'dirty-worktree-classification.csv'
$rollbackPath = Join-Path $outputPath 'rollback-index.csv'

$required = @($resultPath, $summaryPath, $transitionPath, $manifestPath, $classificationPath, $rollbackPath)
$missing = @($required | Where-Object { -not (Test-Path -LiteralPath $_ -PathType Leaf) })
if ($missing.Count -gt 0) { throw "Missing Day 79 artifacts: $($missing -join ', ')" }

$result = Get-Content -LiteralPath $resultPath -Raw -Encoding UTF8 | ConvertFrom-Json
$summary = Get-Content -LiteralPath $summaryPath -Raw -Encoding UTF8 | ConvertFrom-Json
$transition = Get-Content -LiteralPath $transitionPath -Raw -Encoding UTF8 | ConvertFrom-Json
$classification = @(Import-Csv -LiteralPath $classificationPath -Encoding UTF8)
$rollback = @(Import-Csv -LiteralPath $rollbackPath -Encoding UTF8)
$manifest = @(Import-Csv -LiteralPath $manifestPath -Encoding UTF8)

$hashMismatches = [System.Collections.Generic.List[object]]::new()
foreach ($row in $manifest) {
    $fullPath = Join-Path $RepoRoot $row.path
    if (-not (Test-Path -LiteralPath $fullPath -PathType Leaf)) {
        $hashMismatches.Add([pscustomobject]@{ path = $row.path; reason = 'missing' })
        continue
    }
    $item = Get-Item -LiteralPath $fullPath
    $hash = (Get-FileHash -LiteralPath $fullPath -Algorithm SHA256).Hash.ToLowerInvariant()
    if ($item.Length -ne [int64]$row.bytes -or $hash -ne $row.sha256) {
        $hashMismatches.Add([pscustomobject]@{ path = $row.path; reason = 'bytes-or-sha256-mismatch' })
    }
}

$checks = [ordered]@{
    resultStatusPass = ($result.status -eq 'PASS')
    day78TransitionPass = ($transition.status -eq 'PASS' -and -not $transition.blockingDay79)
    scansStable = [bool]$result.scansStable
    classificationCountMatches = ($classification.Count -eq [int]$result.dirtyEntriesClassified)
    rollbackCountMatches = ($rollback.Count -eq $classification.Count)
    allEntriesCategorized = (@($classification | Where-Object { $_.category -notin @('production', 'test', 'generated', 'evidence', 'docs', 'local_only') }).Count -eq 0)
    noMissingProtected = ($summary.manifests.protectedPathMissing -eq 0)
    noMissingDesignSource = ($summary.manifests.designSourceMissing -eq 0)
    noMissingDependency = ($summary.manifests.dependencyMissing -eq 0)
    artifactHashesValid = ($hashMismatches.Count -eq 0)
    noProductionMutationByDay79 = ($result.productionSourceMutationByDay79 -eq 0)
}
$failed = @($checks.GetEnumerator() | Where-Object { -not $_.Value } | ForEach-Object Key)
$validation = [ordered]@{
    schemaVersion = 1
    day = 79
    validatedAt = (Get-Date).ToUniversalTime().ToString('o')
    status = if ($failed.Count -eq 0) { 'PASS' } else { 'FAIL' }
    checks = $checks
    failedChecks = $failed
    filesChecked = $manifest.Count
    hashMismatches = @($hashMismatches)
}
$validationPath = Join-Path $outputPath 'day79-baseline-validation.json'
$validation | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath $validationPath -Encoding UTF8
$validation | ConvertTo-Json -Depth 8
if ($failed.Count -gt 0) { exit 1 }
exit 0
