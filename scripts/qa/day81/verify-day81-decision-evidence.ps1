#requires -Version 7.0
[CmdletBinding()]
param([string]$RepoRoot = 'D:\My Playground\PawMate')

$ErrorActionPreference = 'Stop'
$repo = (Resolve-Path $RepoRoot).Path
$evidenceRoot = Join-Path $repo 'output-evidence\ui-v033-v034-runtime\day-81\windows\decision-evidence'
$resultPath = Join-Path $evidenceRoot 'day81-decision-evidence.json'
$approvalPath = Join-Path $repo 'docs\management\contracts\day81\day81-approval-evidence.json'
$checks = [Collections.Generic.List[object]]::new()

function Add-Check([string]$id, [bool]$pass, [string]$detail) {
    $checks.Add([pscustomobject][ordered]@{
        id = $id
        status = if ($pass) { 'PASS' } else { 'FAIL' }
        detail = $detail
    })
}

function Read-Json([string]$path) {
    Get-Content -LiteralPath $path -Raw -Encoding UTF8 | ConvertFrom-Json
}

function Read-RepoText([string]$relativePath) {
    Get-Content -LiteralPath (Join-Path $repo $relativePath) -Raw -Encoding UTF8
}

$flutterResultPath = Join-Path $evidenceRoot 'flutter\focused-contract-tests.result.json'
$flutterStdoutPath = Join-Path $evidenceRoot 'flutter\focused-contract-tests.stdout.log'
$backendResultPath = Join-Path $evidenceRoot 'backend\adoption-contract-tests.result.json'
$backendStdoutPath = Join-Path $evidenceRoot 'backend\adoption-contract-tests.stdout.log'
$backendStderrPath = Join-Path $evidenceRoot 'backend\adoption-contract-tests.stderr.log'

$requiredArtifacts = @(
    $flutterResultPath,
    $flutterStdoutPath,
    $backendResultPath,
    $backendStdoutPath,
    $backendStderrPath
)
$missingArtifacts = @($requiredArtifacts | Where-Object { -not (Test-Path -LiteralPath $_ -PathType Leaf) })
Add-Check 'D81-DE-001' ($missingArtifacts.Count -eq 0) "focused evidence artifacts missing=$($missingArtifacts.Count)"

$flutterResult = if (Test-Path -LiteralPath $flutterResultPath) { Read-Json $flutterResultPath } else { $null }
$flutterStdout = if (Test-Path -LiteralPath $flutterStdoutPath) { Get-Content -LiteralPath $flutterStdoutPath -Raw -Encoding UTF8 } else { '' }
$flutterCount = if ($flutterStdout -match '\+(\d+): All tests passed!') { [int]$Matches[1] } else { 0 }
$flutterPass = $null -ne $flutterResult -and [int]$flutterResult.exitCode -eq 0 -and $flutterCount -gt 0
Add-Check 'D81-DE-002' $flutterPass "Flutter focused exit=$($flutterResult.exitCode); tests=$flutterCount"

$backendResult = if (Test-Path -LiteralPath $backendResultPath) { Read-Json $backendResultPath } else { $null }
$backendStdout = if (Test-Path -LiteralPath $backendStdoutPath) { Get-Content -LiteralPath $backendStdoutPath -Raw -Encoding UTF8 } else { '' }
$backendStderr = if (Test-Path -LiteralPath $backendStderrPath) { Get-Content -LiteralPath $backendStderrPath -Raw -Encoding UTF8 } else { '' }
$backendCombined = $backendStdout + "`n" + $backendStderr
$backendPass = $null -ne $backendResult -and [int]$backendResult.exitCode -eq 0 -and
    $backendCombined -match 'Test Suites:\s+3 passed, 3 total' -and
    $backendCombined -match 'Tests:\s+27 passed, 27 total'
Add-Check 'D81-DE-003' $backendPass "Backend Adoption focused exit=$($backendResult.exitCode); suites=3; tests=27"

$featureSource = Read-RepoText 'mobile\lib\app\router\app_feature_availability.dart'
$routerSource = Read-RepoText 'mobile\lib\app\router\app_router.dart'
$flagContractPass =
    ([regex]::Matches($featureSource, 'defaultValue:\s*false').Count -ge 3) -and
    $featureSource.Contains('rescueCreate = rescueBrowse && rescueCreate') -and
    $routerSource.Contains("fallbackLocation: '/rescue'") -and
    $routerSource.Contains('PawMate không gọi API và không hiển thị dữ liệu giả.')
Add-Check 'D81-DE-004' $flagContractPass 'Rescue flags fail closed; false/true coerces false/false; disabled deep links use /rescue fallback without API or fake data.'

$adoptionRouteSource = Read-RepoText 'mobile\lib\app\router\app_router.dart'
$adoptionBackendSource = Read-RepoText 'backend\src\routes\adoption.ts'
$adoptionChatBackendSource = Read-RepoText 'backend\src\routes\adoption-chat.ts'
$adoptionContractPass =
    $adoptionRouteSource.Contains("path: '/adoption'") -and
    $adoptionRouteSource.Contains("path: '/adoption/requests'") -and
    $adoptionRouteSource.Contains("path: '/adoption/:listingId'") -and
    $adoptionBackendSource.Contains("'/adoption/listings'") -and
    $adoptionBackendSource.Contains("'/adoption/requests'") -and
    $adoptionBackendSource.Contains("'/adoption/listings/:listingId/requests'") -and
    $adoptionChatBackendSource.Contains("'/adoption/chat/:threadId'") -and
    $adoptionChatBackendSource.Contains("'/adoption/chat/:threadId/messages'") -and
    $adoptionBackendSource.Contains('requireUserId(') -and
    $adoptionChatBackendSource.Contains('requireUserId(') -and
    $backendPass
Add-Check 'D81-DE-005' $adoptionContractPass 'Adoption mobile routes and authenticated backend list/detail/request/chat contracts are live and focused tests pass.'

$rescueHomeSource = Read-RepoText 'mobile\lib\features\rescue\presentation\rescue_home_screen.dart'
$rescuePreviewSource = Read-RepoText 'mobile\lib\features\rescue\presentation\rescue_map_preview.dart'
$expandedMissingConfirmed =
    $rescueHomeSource.Contains("key: const Key('rescue-nearby-list')") -and
    -not $rescueHomeSource.Contains("Key('rescue-nearby-expand')") -and
    -not $rescueHomeSource.Contains("Key('rescue-nearby-collapse')")
$selectedMarkerMissingConfirmed =
    $rescuePreviewSource.Contains('CustomPaint(') -and
    $rescuePreviewSource.Contains('onTap: onOpenMap') -and
    -not $rescuePreviewSource.Contains('onSelectCase') -and
    -not $rescuePreviewSource.Contains('selectedCase')
Add-Check 'D81-DE-006' ($expandedMissingConfirmed -and $selectedMarkerMissingConfirmed) 'DT-04/DT-05 gap confirmed: Rescue Home has no expand/collapse controls; preview markers are painter-only and only open the full map.'

$rescueDetailSource = Read-RepoText 'mobile\lib\features\rescue\presentation\rescue_case_detail_screen.dart'
$reportMissingConfirmed =
    $rescueDetailSource.Contains('Tính năng gửi báo cáo sẽ mở ở bước kiểm duyệt tiếp theo.') -and
    $rescueDetailSource.Contains('showPawMateAdaptiveDialog<void>') -and
    -not $rescueDetailSource.Contains("Key('rescue-report-submit')")
Add-Check 'D81-DE-007' $reportMissingConfirmed 'DT-08 gap confirmed: current action is an informational dialog and has no submit handler.'

$approval = if (Test-Path -LiteralPath $approvalPath -PathType Leaf) { Read-Json $approvalPath } else { $null }
$expectedDecisionIds = @('D81-DEC-001','D81-DEC-002','D81-DEC-003','D81-DEC-004')
$approvalIds = if ($null -eq $approval) { @() } else { @($approval.approvedDecisionIds | Sort-Object) }
$approvalValid =
    $null -ne $approval -and
    $approval.approvalToken -eq 'D81=APPROVE_RECOMMENDED_001_004' -and
    ($approvalIds -join '|') -eq (($expectedDecisionIds | Sort-Object) -join '|') -and
    -not [string]::IsNullOrWhiteSpace([string]$approval.approvalSource)
Add-Check 'D81-DE-008' $approvalValid 'Exact approval token and all four decision IDs are present in the scoped approval artifact.'
$governanceStatus = if ($approvalValid) { 'APPROVED' } else { 'APPROVAL_REQUIRED' }

$sourcePaths = @(
    'mobile/lib/app/router/app_feature_availability.dart',
    'mobile/lib/app/router/app_router.dart',
    'mobile/lib/features/rescue/presentation/rescue_home_screen.dart',
    'mobile/lib/features/rescue/presentation/rescue_map_preview.dart',
    'mobile/lib/features/rescue/presentation/rescue_case_detail_screen.dart',
    'backend/src/routes/adoption.ts',
    'backend/src/routes/adoption-chat.ts'
)
$sourceHashes = foreach ($relativePath in $sourcePaths) {
    $absolutePath = Join-Path $repo ($relativePath -replace '/', '\')
    [pscustomobject][ordered]@{
        path = $relativePath
        bytes = (Get-Item -LiteralPath $absolutePath).Length
        sha256 = (Get-FileHash -LiteralPath $absolutePath -Algorithm SHA256).Hash.ToLowerInvariant()
    }
}

$status = if (@($checks | Where-Object status -eq 'FAIL').Count -eq 0) { 'PASS' } else { 'FAIL' }
$result = [ordered]@{
    schemaVersion = 1
    day = 81
    status = $status
    generatedAt = [DateTimeOffset]::UtcNow.ToString('o')
    testEvidence = [ordered]@{
        flutter = [ordered]@{ exitCode = $flutterResult.exitCode; testsPassed = $flutterCount; result = $flutterResultPath.Substring($repo.Length + 1).Replace('\','/') }
        backendAdoption = [ordered]@{ exitCode = $backendResult.exitCode; suitesPassed = 3; testsPassed = 27; result = $backendResultPath.Substring($repo.Length + 1).Replace('\','/') }
    }
    decisions = @(
        [ordered]@{ decisionId = 'D81-DEC-001'; technicalStatus = if ($flagContractPass -and $flutterPass) { 'PASS' } else { 'FAIL' }; governanceStatus = $governanceStatus },
        [ordered]@{ decisionId = 'D81-DEC-002'; technicalStatus = if ($adoptionContractPass -and $flutterPass) { 'PASS' } else { 'FAIL' }; governanceStatus = $governanceStatus },
        [ordered]@{ decisionId = 'D81-DEC-003'; technicalStatus = if ($expandedMissingConfirmed -and $selectedMarkerMissingConfirmed) { 'PASS' } else { 'FAIL' }; governanceStatus = $governanceStatus; runtimeStatus = 'MISSING_CONFIRMED' },
        [ordered]@{ decisionId = 'D81-DEC-004'; technicalStatus = if ($reportMissingConfirmed) { 'PASS' } else { 'FAIL' }; governanceStatus = $governanceStatus; runtimeStatus = 'MISSING_CONFIRMED' }
    )
    checks = @($checks)
    sourceHashes = @($sourceHashes)
}

New-Item -ItemType Directory -Force -Path $evidenceRoot | Out-Null
$result | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath $resultPath -Encoding UTF8
$result | ConvertTo-Json -Depth 8
if ($status -ne 'PASS') { exit 1 }
exit 0
