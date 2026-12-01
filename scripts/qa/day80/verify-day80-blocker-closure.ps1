#requires -Version 7.0
[CmdletBinding()]
param(
    [string]$RepoRoot,
    [string]$OutputRoot = 'output-evidence/ui-v033-v034-runtime/day-80/windows/blocker-closure'
)

$ErrorActionPreference = 'Stop'
$RepoRoot = if ([string]::IsNullOrWhiteSpace($RepoRoot)) {
    (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
} else { (Resolve-Path $RepoRoot).Path }
$outputPath = Join-Path $RepoRoot $OutputRoot
$checks = [Collections.Generic.List[object]]::new()

function Add-Check([string]$Id, [bool]$Pass, [string]$Detail) {
    $checks.Add([pscustomobject]@{
        id = $Id
        status = if ($Pass) { 'PASS' } else { 'FAIL' }
        detail = $Detail
    })
}

$pubResults = @(Get-Content -LiteralPath (Join-Path $outputPath 'pub-get-consecutive-results.json') -Raw -Encoding UTF8 | ConvertFrom-Json)
$pubPass = $pubResults.Count -eq 2 -and @($pubResults | Where-Object {
    $_.exitCode -ne 0 -or $_.gotDependencies -ne $true
}).Count -eq 0
Add-Check 'D80-C-001' $pubPass "pub-get runs=$($pubResults.Count); exits=$(@($pubResults.exitCode) -join ','); resolved=$(@($pubResults.gotDependencies) -join ',')"

$junctionManifest = Get-Content -LiteralPath (Join-Path $outputPath 'plugin-junction-manifest.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$metadataPath = Join-Path $RepoRoot 'mobile\.flutter-plugins-dependencies'
$metadataHash = (Get-FileHash -LiteralPath $metadataPath -Algorithm SHA256).Hash.ToLowerInvariant()
$junctionErrors = [Collections.Generic.List[string]]::new()
foreach ($row in @($junctionManifest.rows)) {
    if (-not (Test-Path -LiteralPath $row.link)) {
        $junctionErrors.Add("missing:$($row.link)")
        continue
    }
    $item = Get-Item -LiteralPath $row.link -Force
    $actualTarget = @($item.Target)[0].TrimEnd('\')
    if ($item.LinkType -ne 'Junction') { $junctionErrors.Add("type:$($row.link):$($item.LinkType)") }
    if (-not [string]::Equals($actualTarget, ([string]$row.target).TrimEnd('\'), [StringComparison]::OrdinalIgnoreCase)) {
        $junctionErrors.Add("target:$($row.link)")
    }
    $dartOutput = & 'D:\mp\tools\flutter\bin\dart.bat' (Join-Path $RepoRoot 'scripts\qa\day80\probe-junction-as-dart-link.dart') $row.link 2>&1
    if ($LASTEXITCODE -ne 0 -or @($dartOutput) -notcontains 'linkExists=true') {
        $junctionErrors.Add("dart-link:$($row.link)")
    }
}
$junctionPass = (
    $junctionManifest.count -eq 20 -and
    @($junctionManifest.rows).Count -eq 20 -and
    $junctionManifest.metadataSha256 -eq $metadataHash -and
    $junctionErrors.Count -eq 0
)
Add-Check 'D80-C-002' $junctionPass "junctions=$(@($junctionManifest.rows).Count); metadataHashMatch=$($junctionManifest.metadataSha256 -eq $metadataHash); errors=$($junctionErrors.Count)"

$mobileResults = @(Get-Content -LiteralPath (Join-Path $outputPath 'mobile-revalidation-results.json') -Raw -Encoding UTF8 | ConvertFrom-Json)
$analyzeResult = $mobileResults | Where-Object id -eq 'analyze'
$testResult = $mobileResults | Where-Object id -eq 'full-test'
$analyzeLog = Get-Content -LiteralPath (Join-Path $outputPath 'analyze.stdout.txt') -Raw -Encoding UTF8
$testLog = Get-Content -LiteralPath (Join-Path $outputPath 'full-test.stdout.txt') -Raw -Encoding UTF8
$mobilePass = (
    $analyzeResult.exitCode -eq 0 -and
    $testResult.exitCode -eq 0 -and
    $analyzeLog -match 'No issues found!' -and
    $testLog -match '\+747 ~1: All tests passed!'
)
Add-Check 'D80-C-003' $mobilePass "analyze=$($analyzeResult.exitCode); test=$($testResult.exitCode); 747-pass-marker=$($testLog -match '\+747 ~1: All tests passed!')"

$packageConfig = Get-Content -LiteralPath (Join-Path $RepoRoot 'mobile\.dart_tool\package_config.json') -Raw -Encoding UTF8
$oldSdkReferences = ([regex]::Matches($packageConfig, 'P:/tools/flutter', [Text.RegularExpressions.RegexOptions]::IgnoreCase)).Count
Add-Check 'D80-C-004' ($oldSdkReferences -eq 0) "old P:/tools/flutter references=$oldSdkReferences"

$day79Protected = @(Import-Csv -LiteralPath (Join-Path $RepoRoot 'output-evidence/ui-v033-v034-runtime/day-79/windows/protected-path-manifest.csv'))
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
$unapprovedProtected = @($protectedDelta | Where-Object { -not $_.allowedByDay80Deviation })
Add-Check 'D80-C-005' ($unapprovedProtected.Count -eq 0 -and $protectedDelta.Count -le 1) "protected drift=$($protectedDelta.Count); unapproved=$($unapprovedProtected.Count)"

$day79Dependency = @(Import-Csv -LiteralPath (Join-Path $RepoRoot 'output-evidence/ui-v033-v034-runtime/day-79/windows/dependency-lock-manifest.csv'))
$dependencyDelta = [Collections.Generic.List[object]]::new()
foreach ($row in $day79Dependency) {
    $path = Join-Path $RepoRoot ($row.path -replace '/', '\')
    $actualHash = if (Test-Path -LiteralPath $path -PathType Leaf) {
        (Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash.ToLowerInvariant()
    } else { $null }
    if ($actualHash -ne $row.sha256.ToLowerInvariant()) {
        $dependencyDelta.Add([pscustomobject]@{ path = $row.path; beforeSha256 = $row.sha256.ToLowerInvariant(); afterSha256 = $actualHash })
    }
}
Add-Check 'D80-C-006' ($dependencyDelta.Count -eq 0) "dependency files=$($day79Dependency.Count); drift=$($dependencyDelta.Count)"

$registryPath = 'Registry::HKEY_LOCAL_MACHINE\SOFTWARE\Microsoft\Windows\CurrentVersion\AppModelUnlock'
$developerModeValue = $null
try {
    $developerModeValue = (Get-ItemProperty -LiteralPath $registryPath -Name AllowDevelopmentWithoutDevLicense -ErrorAction Stop).AllowDevelopmentWithoutDevLicense
} catch [System.Management.Automation.PSArgumentException], [System.Management.Automation.ItemNotFoundException] {
    $developerModeValue = $null
}
$elevationResultExists = Test-Path -LiteralPath (Join-Path $outputPath 'enable-developer-mode-result.json')
Add-Check 'D80-C-007' ($null -eq $developerModeValue -and -not $elevationResultExists) "DeveloperMode value=$(if ($null -eq $developerModeValue) {'absent'} else {$developerModeValue}); elevated result exists=$elevationResultExists"

$status = if (@($checks | Where-Object status -eq 'FAIL').Count -eq 0) { 'PASS' } else { 'FAIL' }
$result = [ordered]@{
    schemaVersion = 1
    day = 80
    gateId = 'D80-EXIT-20260826-R2'
    status = $status
    validatedAt = [DateTimeOffset]::UtcNow.ToString('o')
    closureScope = 'repository-local Flutter plugin link generation'
    windowsDeveloperMode = 'UNCHANGED_NOT_ENABLED_NOT_CLAIMED'
    originalException = 'D80-ENV-001'
    originalExceptionDisposition = if ($status -eq 'PASS') { 'CLOSED_REPO_LEVEL' } else { 'OPEN' }
    checks = @($checks)
    junctionErrors = @($junctionErrors)
    protectedDelta = @($protectedDelta)
    dependencyDelta = @($dependencyDelta)
}
$resultPath = Join-Path $outputPath 'day80-blocker-closure-result.json'
$result | ConvertTo-Json -Depth 10 | Set-Content -LiteralPath $resultPath -Encoding UTF8
$result | ConvertTo-Json -Depth 10
if ($status -ne 'PASS') { exit 1 }
exit 0
