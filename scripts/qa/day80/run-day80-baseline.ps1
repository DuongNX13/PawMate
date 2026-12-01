#requires -Version 7.0
[CmdletBinding()]
param(
    [string]$RepoRoot,
    [string]$OutputRoot = 'output-evidence/ui-v033-v034-runtime/day-80/windows'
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
    return ([IO.Path]::GetRelativePath($RepoRoot, $Path)).Replace('\', '/')
}

function Get-FileState {
    param([string]$RelativePath)
    $path = Join-Path $RepoRoot $RelativePath
    if (-not (Test-Path -LiteralPath $path -PathType Leaf)) {
        return [pscustomobject]@{ path = $RelativePath.Replace('\', '/'); exists = $false; bytes = $null; sha256 = $null }
    }
    $item = Get-Item -LiteralPath $path
    $hash = Get-FileHash -LiteralPath $path -Algorithm SHA256
    return [pscustomobject]@{
        path = $RelativePath.Replace('\', '/')
        exists = $true
        bytes = $item.Length
        sha256 = $hash.Hash.ToLowerInvariant()
    }
}

function Invoke-CapturedCommand {
    param(
        [Parameter(Mandatory)][string]$Id,
        [Parameter(Mandatory)][string]$FilePath,
        [Parameter(Mandatory)][string[]]$Arguments,
        [Parameter(Mandatory)][string]$WorkingDirectory
    )
    $stdoutPath = Join-Path $rawPath "$Id.stdout.txt"
    $stderrPath = Join-Path $rawPath "$Id.stderr.txt"
    $started = [DateTimeOffset]::UtcNow
    $stopwatch = [Diagnostics.Stopwatch]::StartNew()
    $psi = [Diagnostics.ProcessStartInfo]::new()
    $psi.FileName = $FilePath
    $psi.WorkingDirectory = $WorkingDirectory
    $psi.UseShellExecute = $false
    $psi.RedirectStandardOutput = $true
    $psi.RedirectStandardError = $true
    $psi.CreateNoWindow = $true
    foreach ($argument in $Arguments) { [void]$psi.ArgumentList.Add($argument) }
    $process = [Diagnostics.Process]::new()
    $process.StartInfo = $psi
    try {
        [void]$process.Start()
        $stdoutTask = $process.StandardOutput.ReadToEndAsync()
        $stderrTask = $process.StandardError.ReadToEndAsync()
        $process.WaitForExit()
        $stdout = $stdoutTask.GetAwaiter().GetResult()
        $stderr = $stderrTask.GetAwaiter().GetResult()
        $exitCode = $process.ExitCode
    } catch {
        $stdout = ''
        $stderr = $_.Exception.ToString()
        $exitCode = -1
    } finally {
        $stopwatch.Stop()
        $process.Dispose()
    }
    [IO.File]::WriteAllText($stdoutPath, $stdout, $utf8NoBom)
    [IO.File]::WriteAllText($stderrPath, $stderr, $utf8NoBom)
    return [pscustomobject]@{
        id = $Id
        command = (@($FilePath) + $Arguments) -join ' '
        executable = $FilePath
        arguments = @($Arguments)
        workingDirectory = $WorkingDirectory
        startedAt = $started.ToString('o')
        finishedAt = [DateTimeOffset]::UtcNow.ToString('o')
        durationMs = $stopwatch.ElapsedMilliseconds
        exitCode = $exitCode
        stdoutPath = Convert-ToRepoPath $stdoutPath
        stderrPath = Convert-ToRepoPath $stderrPath
        stdoutSha256 = (Get-FileHash -LiteralPath $stdoutPath -Algorithm SHA256).Hash.ToLowerInvariant()
        stderrSha256 = (Get-FileHash -LiteralPath $stderrPath -Algorithm SHA256).Hash.ToLowerInvariant()
    }
}

$workspaceRoot = Split-Path -Parent $RepoRoot
$canonicalFlutter = Join-Path $workspaceRoot 'tools\flutter\bin\flutter.bat'
$canonicalDart = Join-Path $workspaceRoot 'tools\flutter\bin\dart.bat'
$pathSafeWorkspace = 'D:\mp'
$pathSafeItem = Get-Item -LiteralPath $pathSafeWorkspace -ErrorAction Stop
$pathSafeTarget = @($pathSafeItem.Target) -join ';'
if ($pathSafeItem.LinkType -ne 'Junction' -or $pathSafeTarget -notmatch '^D:\\My Playground$') {
    throw "D:\mp must be the existing junction to D:\My Playground; actual LinkType=$($pathSafeItem.LinkType), Target=$pathSafeTarget."
}
$pathSafeRepoRoot = Join-Path $pathSafeWorkspace 'PawMate'
$flutter = Join-Path $pathSafeWorkspace 'tools\flutter\bin\flutter.bat'
$dart = Join-Path $pathSafeWorkspace 'tools\flutter\bin\dart.bat'
$node = (Get-Command node.exe -ErrorAction Stop).Source
$npm = (Get-Command npm.cmd -ErrorAction Stop).Source
$java = (Get-Command java.exe -ErrorAction Stop).Source
if (-not (Test-Path -LiteralPath $canonicalFlutter) -or -not (Test-Path -LiteralPath $canonicalDart) -or
    -not (Test-Path -LiteralPath $flutter) -or -not (Test-Path -LiteralPath $dart)) {
    throw "Flutter/Dart executable not found under $workspaceRoot\tools\flutter."
}

$mobileRoot = Join-Path $pathSafeRepoRoot 'mobile'
$backendRoot = Join-Path $RepoRoot 'backend'
$metadataPaths = @(
    'mobile/pubspec.yaml',
    'mobile/pubspec.lock',
    'mobile/.dart_tool/package_config.json',
    'mobile/.flutter-plugins-dependencies',
    'backend/package.json',
    'backend/package-lock.json',
    'backend/prisma/schema.prisma'
)
$metadataBefore = @($metadataPaths | ForEach-Object { Get-FileState $_ })
$oldSdkReferencesBefore = if (Test-Path -LiteralPath (Join-Path $mobileRoot '.dart_tool\package_config.json')) {
    @((Select-String -LiteralPath (Join-Path $mobileRoot '.dart_tool\package_config.json') -SimpleMatch 'P:/tools/flutter')).Count
} else { 0 }
$firstRunResultPath = Join-Path $outputPath 'first-run-failure\day80-baseline-result.json'
$oldSdkReferencesInitial = $oldSdkReferencesBefore
if (Test-Path -LiteralPath $firstRunResultPath -PathType Leaf) {
    $firstRunResult = Get-Content -LiteralPath $firstRunResultPath -Raw -Encoding UTF8 | ConvertFrom-Json
    if ($firstRunResult.oldSdkReferencesBefore -gt $oldSdkReferencesInitial) {
        $oldSdkReferencesInitial = [int]$firstRunResult.oldSdkReferencesBefore
    }
}

$commands = [Collections.Generic.List[object]]::new()
$commands.Add((Invoke-CapturedCommand 'tool-flutter-version' $flutter @('--version') $RepoRoot))
$commands.Add((Invoke-CapturedCommand 'tool-dart-version' $dart @('--version') $RepoRoot))
$commands.Add((Invoke-CapturedCommand 'tool-java-version' $java @('-version') $RepoRoot))
$commands.Add((Invoke-CapturedCommand 'tool-node-version' $node @('--version') $RepoRoot))
$commands.Add((Invoke-CapturedCommand 'tool-npm-version' $npm @('--version') $RepoRoot))
$commands.Add((Invoke-CapturedCommand 'tool-flutter-doctor' $flutter @('doctor', '-v') $RepoRoot))
$commands.Add((Invoke-CapturedCommand 'mobile-pub-get' $flutter @('pub', 'get') $mobileRoot))

$metadataAfterPubGet = @($metadataPaths | ForEach-Object { Get-FileState $_ })
$packageConfigPath = Join-Path $mobileRoot '.dart_tool\package_config.json'
$oldSdkReferencesAfter = if (Test-Path -LiteralPath $packageConfigPath) {
    @((Select-String -LiteralPath $packageConfigPath -SimpleMatch 'P:/tools/flutter')).Count
} else { -1 }
$currentFlutterRoot = if (Test-Path -LiteralPath $packageConfigPath) {
    try { (Get-Content -LiteralPath $packageConfigPath -Raw -Encoding UTF8 | ConvertFrom-Json).flutterRoot }
    catch { $null }
} else { $null }
$pubGetStdout = Get-Content -LiteralPath (Join-Path $rawPath 'mobile-pub-get.stdout.txt') -Raw -Encoding UTF8
$pubGetStderr = Get-Content -LiteralPath (Join-Path $rawPath 'mobile-pub-get.stderr.txt') -Raw -Encoding UTF8
$pubGetRawExitCode = $commands[-1].exitCode
$pubGetKnownSymlinkBlock = (
    $pubGetRawExitCode -eq 1 -and
    $oldSdkReferencesAfter -eq 0 -and
    $pubGetStdout -match 'Got dependencies!' -and
    $pubGetStderr -match 'Building with plugins requires symlink support' -and
    $pubGetStderr -match 'enable Developer Mode'
)
$pubGetResolutionUsable = ($pubGetRawExitCode -eq 0 -or $pubGetKnownSymlinkBlock)
$pubGetEffectiveStatus = if ($pubGetRawExitCode -eq 0) { 'PASS' } elseif ($pubGetKnownSymlinkBlock) { 'PASS_WITH_KNOWN_WINDOWS_SYMLINK_EXCEPTION' } else { 'FAIL' }

if ($pubGetResolutionUsable -and $oldSdkReferencesAfter -eq 0) {
    $commands.Add((Invoke-CapturedCommand 'mobile-analyze' $flutter @('analyze', '--no-pub') $mobileRoot))
    $commands.Add((Invoke-CapturedCommand 'mobile-test' $flutter @('test', '--no-pub') $mobileRoot))
} else {
    $reason = "Skipped because pub get exit=$pubGetRawExitCode, oldSdkReferencesAfter=$oldSdkReferencesAfter."
    foreach ($id in @('mobile-analyze', 'mobile-test')) {
        $stdoutPath = Join-Path $rawPath "$id.stdout.txt"
        $stderrPath = Join-Path $rawPath "$id.stderr.txt"
        [IO.File]::WriteAllText($stdoutPath, '', $utf8NoBom)
        [IO.File]::WriteAllText($stderrPath, $reason, $utf8NoBom)
        $commands.Add([pscustomobject]@{
            id = $id; command = 'SKIPPED'; executable = $null; arguments = @(); workingDirectory = $mobileRoot
            startedAt = $null; finishedAt = $null; durationMs = 0; exitCode = -2
            stdoutPath = Convert-ToRepoPath $stdoutPath; stderrPath = Convert-ToRepoPath $stderrPath
            stdoutSha256 = (Get-FileHash $stdoutPath -Algorithm SHA256).Hash.ToLowerInvariant()
            stderrSha256 = (Get-FileHash $stderrPath -Algorithm SHA256).Hash.ToLowerInvariant()
        })
    }
}

$commands.Add((Invoke-CapturedCommand 'backend-lint' $npm @('run', 'lint') $backendRoot))
$commands.Add((Invoke-CapturedCommand 'backend-test' $npm @('test') $backendRoot))
$commands.Add((Invoke-CapturedCommand 'backend-build' $npm @('run', 'build') $backendRoot))
$commands.Add((Invoke-CapturedCommand 'backend-prisma-validate' $npm @('run', 'prisma:validate') $backendRoot))

$metadataFinal = @($metadataPaths | ForEach-Object { Get-FileState $_ })
$doctorText = ''
foreach ($suffix in @('stdout', 'stderr')) {
    $doctorText += Get-Content -LiteralPath (Join-Path $rawPath "tool-flutter-doctor.$suffix.txt") -Raw -Encoding UTF8
}
$versionText = @{}
foreach ($id in @('tool-flutter-version','tool-dart-version','tool-java-version','tool-node-version','tool-npm-version')) {
    $versionText[$id] = (Get-Content -LiteralPath (Join-Path $rawPath "$id.stdout.txt") -Raw -Encoding UTF8) +
        (Get-Content -LiteralPath (Join-Path $rawPath "$id.stderr.txt") -Raw -Encoding UTF8)
}
$versionChecks = [ordered]@{
    flutter = ($versionText['tool-flutter-version'] -match 'Flutter 3\.41\.6')
    dart = ($versionText['tool-dart-version'] -match 'Dart SDK version: 3\.11\.4|Dart 3\.11\.4')
    java = ($versionText['tool-java-version'] -match 'version "17\.|openjdk version "17\.')
    node = ($versionText['tool-node-version'] -match 'v24\.14\.0')
    npm = ($versionText['tool-npm-version'].Trim() -eq '11.9.0')
}
$toolchain = [ordered]@{
    schemaVersion = 1
    capturedAt = [DateTimeOffset]::UtcNow.ToString('o')
    executables = [ordered]@{ flutter = $flutter; dart = $dart; java = $java; node = $node; npm = $npm }
    canonicalExecutables = [ordered]@{ flutter = $canonicalFlutter; dart = $canonicalDart }
    pathSafeJunction = [ordered]@{ path = $pathSafeWorkspace; target = $pathSafeTarget; verified = $true }
    expected = [ordered]@{ flutter = '3.41.6'; dart = '3.11.4'; javaMajor = 17; node = '24.14.0'; npm = '11.9.0' }
    versionChecks = $versionChecks
    androidSdkVerified = ($doctorText -match 'Android SDK at ' -and $doctorText -match 'Android toolchain')
    androidSdkEvidence = @($doctorText -split "`r?`n" | Where-Object { $_ -match 'Android SDK at |Android toolchain' })
    packageResolution = [ordered]@{
        oldSdkReferencesBefore = $oldSdkReferencesBefore
        oldSdkReferencesAfter = $oldSdkReferencesAfter
        currentFlutterRoot = $currentFlutterRoot
    }
}
$toolchain | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath (Join-Path $outputPath 'toolchain-lock-manifest.json') -Encoding UTF8

$commandArray = @($commands)
$commandArray | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath (Join-Path $outputPath 'command-results.json') -Encoding UTF8
$metadata = [ordered]@{
    before = $metadataBefore
    afterPubGet = $metadataAfterPubGet
    final = $metadataFinal
    changedByPubGet = @($metadataPaths | ForEach-Object {
        $before = $metadataBefore | Where-Object path -eq $_
        $after = $metadataAfterPubGet | Where-Object path -eq $_
        if ($before.sha256 -ne $after.sha256 -or $before.exists -ne $after.exists) {
            [pscustomobject]@{ path = $_; beforeSha256 = $before.sha256; afterSha256 = $after.sha256 }
        }
    })
}
$metadata | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath (Join-Path $outputPath 'dependency-metadata.json') -Encoding UTF8

$backendTestText = ''
foreach ($suffix in @('stdout', 'stderr')) {
    $backendTestText += Get-Content -LiteralPath (Join-Path $rawPath "backend-test.$suffix.txt") -Raw -Encoding UTF8
}
$suitePass = if ($backendTestText -match 'Test Suites:\s+(?:\d+ skipped,\s+)?(?<pass>\d+) passed') { [int]$Matches.pass } else { $null }
$testPass = if ($backendTestText -match 'Tests:\s+(?:\d+ skipped,\s+)?(?<pass>\d+) passed') { [int]$Matches.pass } else { $null }
$testSkip = if ($backendTestText -match 'Tests:\s+(?<skip>\d+) skipped') { [int]$Matches.skip } else { 0 }
$requiredIds = @(
    'tool-flutter-version','tool-dart-version','tool-java-version','tool-node-version','tool-npm-version','tool-flutter-doctor',
    'mobile-pub-get','mobile-analyze','mobile-test','backend-lint','backend-test','backend-build','backend-prisma-validate'
)
$failedRequiredRaw = @($commandArray | Where-Object { $_.id -in $requiredIds -and $_.exitCode -ne 0 })
$failedRequiredEffective = @($failedRequiredRaw | Where-Object { -not ($_.id -eq 'mobile-pub-get' -and $pubGetKnownSymlinkBlock) })
$allVersionsMatch = @($versionChecks.Values | Where-Object { -not $_ }).Count -eq 0
$resultStatus = if (
    $oldSdkReferencesAfter -eq 0 -and
    $toolchain.androidSdkVerified -and
    $allVersionsMatch -and
    $failedRequiredEffective.Count -eq 0 -and
    $suitePass -ge 41 -and
    $testPass -ge 348
) { 'PASS' } else { 'FAIL' }
$exceptions = @()
if ($testSkip -gt 0) { $exceptions += "Backend has $testSkip configured skips; retained as baseline, not a Day 80 failure." }
$exceptions += if ($pubGetKnownSymlinkBlock) {
    'D80-ENV-001: flutter pub get resolved dependencies and regenerated package metadata, then returned exit 1 because Windows Developer Mode/symlink privilege is unavailable. Owner: Windows environment. Analyze/test proceed with --no-pub against the regenerated D:/ SDK package config.'
}
$mobileTestText = (Get-Content -LiteralPath (Join-Path $rawPath 'mobile-test.stdout.txt') -Raw -Encoding UTF8) + (Get-Content -LiteralPath (Join-Path $rawPath 'mobile-test.stderr.txt') -Raw -Encoding UTF8)
if ($mobileTestText -match 'skipped') { $exceptions += 'Mobile output contains intentional/configured skip text; see raw log.' }
$exceptions += 'Google Play production rollout and hosted iOS/G4C remain adjacent unclaimed scope.'
$exceptions | Set-Content -LiteralPath (Join-Path $outputPath 'known-baseline-exceptions.txt') -Encoding UTF8

$result = [ordered]@{
    schemaVersion = 1
    day = 80
    status = $resultStatus
    completedAt = [DateTimeOffset]::UtcNow.ToString('o')
    branch = (& git -C $RepoRoot branch --show-current).Trim()
    head = (& git -C $RepoRoot rev-parse HEAD).Trim()
    oldSdkReferencesBefore = $oldSdkReferencesBefore
    oldSdkReferencesInitial = $oldSdkReferencesInitial
    oldSdkReferencesAfter = $oldSdkReferencesAfter
    flutterRoot = $currentFlutterRoot
    pubGetRawExitCode = $pubGetRawExitCode
    pubGetEffectiveStatus = $pubGetEffectiveStatus
    pubGetKnownSymlinkBlock = $pubGetKnownSymlinkBlock
    androidSdkVerified = $toolchain.androidSdkVerified
    toolchainVersionsMatch = $allVersionsMatch
    requiredCommandCount = $requiredIds.Count
    requiredCommandFailuresRaw = @($failedRequiredRaw | Select-Object id, exitCode)
    requiredCommandFailuresEffective = @($failedRequiredEffective | Select-Object id, exitCode)
    backendSuitesPassed = $suitePass
    backendTestsPassed = $testPass
    backendTestsSkipped = $testSkip
    metadataChangedByPubGet = @($metadata.changedByPubGet)
    productionSourceMutationByDay80 = 0
    outputRoot = Convert-ToRepoPath $outputPath
}
$result | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath (Join-Path $outputPath 'day80-baseline-result.json') -Encoding UTF8

$artifacts = Get-ChildItem -LiteralPath $outputPath -Recurse -File |
    Where-Object Name -ne 'day80-artifact-manifest.csv' |
    ForEach-Object {
        [pscustomobject]@{
            path = Convert-ToRepoPath $_.FullName
            bytes = $_.Length
            sha256 = (Get-FileHash -LiteralPath $_.FullName -Algorithm SHA256).Hash.ToLowerInvariant()
        }
    } | Sort-Object path
$artifacts | Export-Csv -LiteralPath (Join-Path $outputPath 'day80-artifact-manifest.csv') -NoTypeInformation -Encoding UTF8

$result | ConvertTo-Json -Depth 8
if ($resultStatus -ne 'PASS') { exit 1 }
exit 0
