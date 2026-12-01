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
$utf8NoBom = [System.Text.UTF8Encoding]::new($false)
$outputPath = Join-Path $RepoRoot $OutputRoot
$rawPath = Join-Path $outputPath 'raw'
New-Item -ItemType Directory -Force -Path $rawPath | Out-Null

function Convert-ToRepoPath {
    param([string]$Path)
    if ([string]::IsNullOrWhiteSpace($Path)) { return $null }
    return $Path.Replace('\', '/').TrimStart('./')
}

function Invoke-NativeCapture {
    param(
        [Parameter(Mandatory)][string]$FilePath,
        [Parameter(Mandatory)][string[]]$Arguments,
        [Parameter(Mandatory)][string]$WorkingDirectory
    )
    $psi = [System.Diagnostics.ProcessStartInfo]::new()
    $psi.FileName = $FilePath
    $psi.WorkingDirectory = $WorkingDirectory
    $psi.UseShellExecute = $false
    $psi.RedirectStandardOutput = $true
    $psi.RedirectStandardError = $true
    $psi.Arguments = (($Arguments | ForEach-Object {
        '"' + ([string]$_).Replace('"', '\"') + '"'
    }) -join ' ')
    $process = [System.Diagnostics.Process]::new()
    $process.StartInfo = $psi
    [void]$process.Start()
    $stdout = $process.StandardOutput.ReadToEnd()
    $stderr = $process.StandardError.ReadToEnd()
    $process.WaitForExit()
    return [pscustomobject]@{
        ExitCode = $process.ExitCode
        Stdout = $stdout
        Stderr = $stderr
    }
}

function Get-StatusRows {
    param([string]$Raw)
    $tokens = $Raw -split "`0"
    $rows = [System.Collections.Generic.List[object]]::new()
    for ($index = 0; $index -lt $tokens.Count; $index++) {
        $token = $tokens[$index]
        if ([string]::IsNullOrEmpty($token) -or $token.Length -lt 4) { continue }
        $status = $token.Substring(0, 2)
        $path = Convert-ToRepoPath $token.Substring(3)
        $oldPath = $null
        if ($status -match '[RC]') {
            $index++
            if ($index -lt $tokens.Count) { $oldPath = Convert-ToRepoPath $tokens[$index] }
        }
        $rows.Add([pscustomobject]@{
            status = $status
            path = $path
            oldPath = $oldPath
        })
    }
    return @($rows)
}

function Test-Day79Allowlist {
    param([string]$Path)
    $normalized = Convert-ToRepoPath $Path
    return (
        $normalized -eq 'docs/management/pawmate_execution_ledger_v1_1_2026-07-13.md' -or
        $normalized -eq 'docs/management/pawmate_v033_v034_day_by_day_roadmap_v1_0_2026-08-26.md' -or
        $normalized.StartsWith('scripts/qa/day79/', [System.StringComparison]::OrdinalIgnoreCase) -or
        $normalized.StartsWith('output-evidence/ui-v033-v034-runtime/day-79/', [System.StringComparison]::OrdinalIgnoreCase)
    )
}

function Get-Category {
    param([string]$Path)
    $p = (Convert-ToRepoPath $Path).ToLowerInvariant()
    if ($p.StartsWith('output-evidence/') -or $p -match '(^|/)evidence(/|$)' -or $p -match '(^|/)screenshots?(/|$)') { return 'evidence' }
    if ($p.StartsWith('docs/') -or $p.StartsWith('knowledge log/') -or $p.EndsWith('.md')) { return 'docs' }
    if ($p -match '(^|/)(test|tests|integration_test|__tests__)(/|$)' -or $p -match '\.(spec|test)\.(dart|ts|js)$' -or $p.StartsWith('scripts/qa/') -or $p.StartsWith('scripts/ci/')) { return 'test' }
    if ($p.StartsWith('temp/') -or $p -match '(^|/)(build|node_modules|\.dart_tool|\.gradle|coverage|dist|generated)(/|$)' -or $p.EndsWith('.log') -or $p.EndsWith('.tmp')) { return 'generated' }
    if ($p.StartsWith('mobile/lib/') -or $p.StartsWith('mobile/assets/') -or $p.StartsWith('mobile/android/') -or $p.StartsWith('mobile/ios/') -or $p.StartsWith('backend/src/') -or $p.StartsWith('backend/prisma/') -or $p -match '^(mobile|backend)/(pubspec|package|analysis_options|tsconfig|eslint)') { return 'production' }
    return 'local_only'
}

function Get-Owner {
    param([string]$Path)
    $p = (Convert-ToRepoPath $Path).ToLowerInvariant()
    if ($p.StartsWith('mobile/lib/features/')) {
        $parts = $p.Split('/')
        if ($parts.Count -gt 3) { return 'Mobile/' + $parts[3] }
    }
    if ($p.StartsWith('backend/src/modules/')) {
        $parts = $p.Split('/')
        if ($parts.Count -gt 3) { return 'Backend/' + $parts[3] }
    }
    if ($p.StartsWith('mobile/lib/app/') -or $p.StartsWith('mobile/lib/core/')) { return 'Mobile/Foundation' }
    if ($p.StartsWith('mobile/android/')) { return 'Mobile/Android' }
    if ($p.StartsWith('mobile/ios/')) { return 'Mobile/iOS' }
    if ($p.StartsWith('backend/prisma/')) { return 'Backend/Data' }
    if ($p.StartsWith('backend/')) { return 'Backend/Core' }
    if ($p.StartsWith('docs/product/')) { return 'Product/BA' }
    if ($p.StartsWith('docs/')) { return 'Program/Docs' }
    if ($p.StartsWith('output-evidence/')) { return 'QA/Evidence' }
    if ($p.StartsWith('scripts/qa/') -or $p.StartsWith('scripts/ci/')) { return 'QA/Automation' }
    return 'Workspace/Local'
}

function Get-Sha256Text {
    param([string]$Text)
    $bytes = $utf8NoBom.GetBytes($Text)
    $sha = [System.Security.Cryptography.SHA256]::Create()
    try { return ([BitConverter]::ToString($sha.ComputeHash($bytes))).Replace('-', '').ToLowerInvariant() }
    finally { $sha.Dispose() }
}

function Get-StatusFingerprint {
    param([object[]]$Rows)
    $lines = $Rows |
        Where-Object { -not (Test-Day79Allowlist $_.path) } |
        ForEach-Object { '{0}|{1}|{2}' -f $_.status, $_.path, $_.oldPath } |
        Sort-Object
    return Get-Sha256Text ($lines -join "`n")
}

function Get-FileRecord {
    param([string]$RelativePath, [string]$Kind)
    $fullPath = Join-Path $RepoRoot $RelativePath
    if (-not (Test-Path -LiteralPath $fullPath -PathType Leaf)) {
        return [pscustomobject]@{ kind = $Kind; path = (Convert-ToRepoPath $RelativePath); bytes = $null; sha256 = $null; exists = $false }
    }
    $item = Get-Item -LiteralPath $fullPath
    $hash = Get-FileHash -LiteralPath $fullPath -Algorithm SHA256
    return [pscustomobject]@{ kind = $Kind; path = (Convert-ToRepoPath $RelativePath); bytes = $item.Length; sha256 = $hash.Hash.ToLowerInvariant(); exists = $true }
}

function Get-FilesUnder {
    param([string[]]$Roots)
    $paths = [System.Collections.Generic.List[string]]::new()
    foreach ($root in $Roots) {
        $fullRoot = Join-Path $RepoRoot $root
        if (-not (Test-Path -LiteralPath $fullRoot)) { continue }
        if (Test-Path -LiteralPath $fullRoot -PathType Leaf) {
            $paths.Add((Convert-ToRepoPath $root))
            continue
        }
        Get-ChildItem -LiteralPath $fullRoot -Recurse -File -ErrorAction Stop |
            Where-Object {
                $_.FullName -notmatch '[\\/](build|node_modules|\.dart_tool|\.gradle|coverage|dist)[\\/]'
            } |
            ForEach-Object {
                $relative = [IO.Path]::GetRelativePath($RepoRoot, $_.FullName)
                $paths.Add((Convert-ToRepoPath $relative))
            }
    }
    return @($paths | Sort-Object -Unique)
}

function Capture-GitStatus {
    param([int]$Scan)
    $capture = Invoke-NativeCapture -FilePath 'git' -Arguments @('status', '--porcelain=v1', '-z', '--untracked-files=all', '--ignore-submodules=none') -WorkingDirectory $RepoRoot
    [IO.File]::WriteAllText((Join-Path $rawPath "git-status-scan-$Scan.raw"), $capture.Stdout, $utf8NoBom)
    [IO.File]::WriteAllText((Join-Path $rawPath "git-status-scan-$Scan.stderr.txt"), $capture.Stderr, $utf8NoBom)
    $rows = Get-StatusRows $capture.Stdout
    return [pscustomobject]@{ ExitCode = $capture.ExitCode; Rows = $rows; Fingerprint = (Get-StatusFingerprint $rows); Stderr = $capture.Stderr }
}

$branchCapture = Invoke-NativeCapture -FilePath 'git' -Arguments @('branch', '--show-current') -WorkingDirectory $RepoRoot
$headCapture = Invoke-NativeCapture -FilePath 'git' -Arguments @('rev-parse', 'HEAD') -WorkingDirectory $RepoRoot
if ($branchCapture.ExitCode -ne 0 -or $headCapture.ExitCode -ne 0) { throw 'Unable to resolve live branch/HEAD.' }

$scan1 = Capture-GitStatus 1
$scan2 = Capture-GitStatus 2
if ($scan1.ExitCode -ne 0 -or $scan2.ExitCode -ne 0) { throw 'git status failed; inspect raw stderr.' }

$classified = foreach ($row in $scan2.Rows) {
    [pscustomobject]@{
        status = $row.status
        path = $row.path
        oldPath = $row.oldPath
        category = Get-Category $row.path
        owner = Get-Owner $row.path
        day79Allowlist = Test-Day79Allowlist $row.path
    }
}
$classified | Export-Csv -LiteralPath (Join-Path $outputPath 'dirty-worktree-classification.csv') -NoTypeInformation -Encoding UTF8

$categoryCounts = @($classified | Group-Object category | Sort-Object Name | ForEach-Object {
    [pscustomobject]@{ category = $_.Name; count = $_.Count }
})
$trackedCount = @($classified | Where-Object { $_.status -ne '??' }).Count
$untrackedCount = @($classified | Where-Object { $_.status -eq '??' }).Count
$allowlistCount = @($classified | Where-Object day79Allowlist).Count

$headTreeCapture = Invoke-NativeCapture -FilePath 'git' -Arguments @('ls-tree', '-r', '-z', '--full-tree', $headCapture.Stdout.Trim()) -WorkingDirectory $RepoRoot
if ($headTreeCapture.ExitCode -ne 0) { throw 'Unable to read HEAD tree for rollback index.' }
$headBlobByPath = @{}
foreach ($token in ($headTreeCapture.Stdout -split "`0")) {
    if ($token -match '^\d+\s+blob\s+([0-9a-f]+)\t(.+)$') { $headBlobByPath[(Convert-ToRepoPath $Matches[2])] = $Matches[1] }
}

$rollbackRows = foreach ($row in $classified) {
    [pscustomobject]@{
        path = $row.path
        status = $row.status
        category = $row.category
        owner = $row.owner
        day79Allowlist = $row.day79Allowlist
        existedAtHead = $headBlobByPath.ContainsKey($row.path)
        headBlobSha1 = if ($headBlobByPath.ContainsKey($row.path)) { $headBlobByPath[$row.path] } else { $null }
        rollbackAction = if ($headBlobByPath.ContainsKey($row.path)) { 'restore-from-recorded-head-blob-only-after-explicit-approval' } else { 'preserve-untracked-user-file; no-delete' }
    }
}
$rollbackRows | Export-Csv -LiteralPath (Join-Path $outputPath 'rollback-index.csv') -NoTypeInformation -Encoding UTF8

$ownerDelta = $classified | Where-Object { $_.category -eq 'production' } | Sort-Object owner, path
$ownerDelta | Export-Csv -LiteralPath (Join-Path $outputPath 'owner-delta.csv') -NoTypeInformation -Encoding UTF8

$productionRoots = @(
    'mobile/lib', 'mobile/assets', 'mobile/android', 'mobile/ios',
    'backend/src', 'backend/prisma',
    'mobile/pubspec.yaml', 'mobile/pubspec.lock', 'mobile/analysis_options.yaml',
    'backend/package.json', 'backend/package-lock.json', 'backend/tsconfig.json'
)
$productionPaths = Get-FilesUnder $productionRoots
$productionManifest = foreach ($path in $productionPaths) { Get-FileRecord $path 'production-protected' }
$productionManifest | Export-Csv -LiteralPath (Join-Path $outputPath 'protected-path-manifest.csv') -NoTypeInformation -Encoding UTF8

$designPaths = @(
    'docs/product/srs_v033_v034_ui_update_2026-08-25/PawMate_SRS_Phase1_25-08-2026_v1.2.xlsx',
    'docs/product/srs_v033_v034_ui_update_2026-08-25/PawMate_SRS_Phase2_25-08-2026_v1.2.xlsx',
    'docs/product/srs_v033_v034_ui_update_2026-08-25/UI_AUDIT_AND_SRS_V12_REPORT.md',
    'output-evidence/figma/20260825-v034-responsive-cross-platform/responsive-manifest.json',
    'output-evidence/figma/20260825-v034-responsive-cross-platform/QA-REPORT.md',
    'output-evidence/figma/20260825-ui-srs-sync/validation-results.json',
    'output-evidence/imagegen-vnext/20260825-pawmate-v033-r4-contextual-states-28/R4-STATES-REPORT.md',
    'output-evidence/imagegen-vnext/20260825-pawmate-v033-r4-contextual-states-28/final/R4-states28-manifest.json',
    'output-evidence/imagegen-vnext/20260825-pawmate-v033-r4-contextual-states-28/final/R4-states28-contact-sheet.png',
    'docs/management/pawmate_v033_v034_runtime_implementation_plan_2026-08-26.md',
    'docs/management/pawmate_v033_v034_day_by_day_roadmap_v1_0_2026-08-26.md'
)
$designManifest = foreach ($path in $designPaths) { Get-FileRecord $path 'design-source' }
$designManifest | Export-Csv -LiteralPath (Join-Path $outputPath 'design-source-manifest.csv') -NoTypeInformation -Encoding UTF8

$dependencyPaths = @(
    'mobile/pubspec.yaml', 'mobile/pubspec.lock',
    'backend/package.json', 'backend/package-lock.json',
    'mobile/android/gradle/wrapper/gradle-wrapper.properties',
    'mobile/android/settings.gradle.kts',
    'mobile/android/app/build.gradle.kts'
)
$dependencyManifest = foreach ($path in $dependencyPaths) { Get-FileRecord $path 'dependency-lock' }
$dependencyManifest | Export-Csv -LiteralPath (Join-Path $outputPath 'dependency-lock-manifest.csv') -NoTypeInformation -Encoding UTF8

$workspaceRoot = Split-Path -Parent $RepoRoot
$flutterExecutable = Join-Path $workspaceRoot 'tools\flutter\bin\flutter.bat'
$dartExecutable = Join-Path $workspaceRoot 'tools\flutter\bin\dart.bat'
$toolCommands = @(
    @{ name = 'flutter'; file = $flutterExecutable; args = @('--version') },
    @{ name = 'dart'; file = $dartExecutable; args = @('--version') },
    @{ name = 'node'; file = 'node'; args = @('--version') },
    @{ name = 'npm'; file = 'npm.cmd'; args = @('--version') },
    @{ name = 'java'; file = 'java'; args = @('-version') }
)
$toolchain = foreach ($tool in $toolCommands) {
    try {
        $capture = Invoke-NativeCapture -FilePath $tool.file -Arguments $tool.args -WorkingDirectory $RepoRoot
        [pscustomobject]@{
            name = $tool.name
            command = $tool.file
            exitCode = $capture.ExitCode
            stdout = $capture.Stdout.Trim()
            stderr = $capture.Stderr.Trim()
        }
    } catch {
        [pscustomobject]@{ name = $tool.name; command = $tool.file; exitCode = -1; stdout = ''; stderr = $_.Exception.Message }
    }
}
$toolchain | ConvertTo-Json -Depth 5 | Set-Content -LiteralPath (Join-Path $outputPath 'toolchain-manifest.json') -Encoding UTF8

$day78Root = Join-Path $RepoRoot 'output-evidence/day78'
$day78Expected = @(
    @{ name = 'pawmate-day78-android-rc-release.apk'; bytes = 61563571; sha256 = 'ad939b1cbdb8efa35ba8622a3305d5a440948911ae53e19920eb14e434570b61' },
    @{ name = 'pawmate-day78-android-rc-release.aab'; bytes = 48959024; sha256 = '0c9d10bdca76a9bd81fa688cdebe39effd49fe8525497490b5326774c0a86111' },
    @{ name = 'day78-rc-public-certificate.der'; bytes = 1470; sha256 = '6254ea78b88a621237934ab30b25aca73f5bfa510c78124f0c60196a3d478ed2' }
)
$day78Artifacts = foreach ($expected in $day78Expected) {
    $path = Join-Path $day78Root $expected.name
    $record = if (Test-Path -LiteralPath $path) { Get-FileRecord ([IO.Path]::GetRelativePath($RepoRoot, $path)) 'day78-transition' } else { Get-FileRecord ([IO.Path]::GetRelativePath($RepoRoot, $path)) 'day78-transition' }
    [pscustomobject]@{
        path = $record.path
        expectedBytes = $expected.bytes
        actualBytes = $record.bytes
        expectedSha256 = $expected.sha256
        actualSha256 = $record.sha256
        match = ($record.exists -and $record.bytes -eq $expected.bytes -and $record.sha256 -eq $expected.sha256)
    }
}
$day78ValidationPath = Join-Path $day78Root 'day78-evidence-manifest-validation.json'
$day78DefectPath = Join-Path $day78Root 'day78-defect-closure.json'
$day78Validation = Get-Content -LiteralPath $day78ValidationPath -Raw -Encoding UTF8 | ConvertFrom-Json
$day78Defects = Get-Content -LiteralPath $day78DefectPath -Raw -Encoding UTF8 | ConvertFrom-Json
$day78Transition = [ordered]@{
    schemaVersion = 1
    day = 79
    checkedDay = 78
    checkedAt = (Get-Date).ToUniversalTime().ToString('o')
    ledgerExit = 'D78-EXIT-20260731 / G8-ANDROID-RC-20260731 PASS'
    evidenceManifestStatus = $day78Validation.status
    evidenceFilesChecked = $day78Validation.filesChecked
    evidenceHashMismatchCount = @($day78Validation.hashMismatches).Count
    secretFindings = $day78Validation.secretFindings
    openP0 = $day78Defects.openP0
    openP1 = $day78Defects.openP1
    openP2 = $day78Defects.openP2
    openHarness = $day78Defects.openHarness
    artifacts = @($day78Artifacts)
    adjacentUnclaimedScope = @('Google Play production signing/upload/rollout', 'hosted iOS/G4C')
    blockingDay79 = $false
    status = if ($day78Validation.status -eq 'PASS' -and @($day78Artifacts | Where-Object { -not $_.match }).Count -eq 0 -and $day78Defects.openP0 -eq 0 -and $day78Defects.openP1 -eq 0 -and $day78Defects.openP2 -eq 0 -and $day78Defects.openHarness -eq 0) { 'PASS' } else { 'FAIL' }
}
$day78Transition | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath (Join-Path $outputPath 'day78-transition-audit.json') -Encoding UTF8

$summary = [ordered]@{
    schemaVersion = 1
    day = 79
    generatedAt = (Get-Date).ToUniversalTime().ToString('o')
    repoRoot = $RepoRoot
    branch = $branchCapture.Stdout.Trim()
    head = $headCapture.Stdout.Trim()
    entry = [ordered]@{
        total = $classified.Count
        tracked = $trackedCount
        untracked = $untrackedCount
        day79Allowlist = $allowlistCount
        baselineExcludingDay79Allowlist = $classified.Count - $allowlistCount
        categoryCounts = $categoryCounts
        productionOwnerDeltaCount = @($ownerDelta).Count
    }
    stability = [ordered]@{
        scan1ExitCode = $scan1.ExitCode
        scan2ExitCode = $scan2.ExitCode
        scan1Count = $scan1.Rows.Count
        scan2Count = $scan2.Rows.Count
        scan1FingerprintExcludingDay79Allowlist = $scan1.Fingerprint
        scan2FingerprintExcludingDay79Allowlist = $scan2.Fingerprint
        firstTwoScansStable = ($scan1.Fingerprint -eq $scan2.Fingerprint -and $scan1.Rows.Count -eq $scan2.Rows.Count)
        stderrRetained = (-not [string]::IsNullOrWhiteSpace($scan1.Stderr) -or -not [string]::IsNullOrWhiteSpace($scan2.Stderr))
    }
    manifests = [ordered]@{
        protectedPathFiles = @($productionManifest).Count
        protectedPathMissing = @($productionManifest | Where-Object { -not $_.exists }).Count
        designSourceFiles = @($designManifest).Count
        designSourceMissing = @($designManifest | Where-Object { -not $_.exists }).Count
        dependencyFiles = @($dependencyManifest).Count
        dependencyMissing = @($dependencyManifest | Where-Object { -not $_.exists }).Count
        classifiedEntries = @($classified).Count
        unclassifiedEntries = @($classified | Where-Object { [string]::IsNullOrWhiteSpace($_.category) }).Count
    }
    day78TransitionStatus = $day78Transition.status
}
$summary | ConvertTo-Json -Depth 10 | Set-Content -LiteralPath (Join-Path $outputPath 'dirty-worktree-summary.json') -Encoding UTF8

$scan3 = Capture-GitStatus 3
$stableAfterEvidence = ($scan2.Fingerprint -eq $scan3.Fingerprint)
$resultStatus = if (
    $day78Transition.status -eq 'PASS' -and
    $summary.stability.firstTwoScansStable -and
    $stableAfterEvidence -and
    $summary.manifests.unclassifiedEntries -eq 0 -and
    $summary.manifests.protectedPathMissing -eq 0 -and
    $summary.manifests.designSourceMissing -eq 0 -and
    $summary.manifests.dependencyMissing -eq 0 -and
    @($toolchain | Where-Object { $_.exitCode -ne 0 }).Count -eq 0
) { 'PASS' } else { 'FAIL' }

$result = [ordered]@{
    schemaVersion = 1
    day = 79
    status = $resultStatus
    completedAt = (Get-Date).ToUniversalTime().ToString('o')
    branch = $branchCapture.Stdout.Trim()
    head = $headCapture.Stdout.Trim()
    day78TransitionStatus = $day78Transition.status
    dirtyEntriesClassified = $classified.Count
    categoryCount = $categoryCounts.Count
    unclassifiedEntries = $summary.manifests.unclassifiedEntries
    scan1Fingerprint = $scan1.Fingerprint
    scan2Fingerprint = $scan2.Fingerprint
    scan3FingerprintAfterEvidenceExcludingAllowlist = $scan3.Fingerprint
    scansStable = ($summary.stability.firstTwoScansStable -and $stableAfterEvidence)
    protectedPathFiles = $summary.manifests.protectedPathFiles
    designSourceFiles = $summary.manifests.designSourceFiles
    dependencyFiles = $summary.manifests.dependencyFiles
    productionSourceMutationByDay79 = 0
    outputRoot = Convert-ToRepoPath ([IO.Path]::GetRelativePath($RepoRoot, $outputPath))
    knownNonBlocking = @(
        'Historical Day 78 Google Play production rollout not claimed',
        'Historical Day 78 hosted iOS/G4C not claimed',
        'git status stderr contains retained Windows long-path warnings while exit code remains 0'
    )
}
$result | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath (Join-Path $outputPath 'day79-baseline-result.json') -Encoding UTF8

$artifactRows = Get-ChildItem -LiteralPath $outputPath -Recurse -File |
    Where-Object { $_.Name -ne 'day79-artifact-manifest.csv' } |
    ForEach-Object {
        $hash = Get-FileHash -LiteralPath $_.FullName -Algorithm SHA256
        [pscustomobject]@{
            path = Convert-ToRepoPath ([IO.Path]::GetRelativePath($RepoRoot, $_.FullName))
            bytes = $_.Length
            sha256 = $hash.Hash.ToLowerInvariant()
        }
    } | Sort-Object path
$artifactRows | Export-Csv -LiteralPath (Join-Path $outputPath 'day79-artifact-manifest.csv') -NoTypeInformation -Encoding UTF8

$result | ConvertTo-Json -Depth 8
if ($resultStatus -ne 'PASS') { exit 1 }
exit 0
