#requires -Version 7.0
[CmdletBinding()]
param([string]$RepoRoot = 'D:\My Playground\PawMate')

$ErrorActionPreference = 'Stop'
$repo = (Resolve-Path $RepoRoot).Path
$docRoot = Join-Path $repo 'docs\management\contracts\day81'
$evidenceRoot = Join-Path $repo 'output-evidence\ui-v033-v034-runtime\day-81\windows'
$sourceRoot = Join-Path $evidenceRoot 'source'
New-Item -ItemType Directory -Force -Path $docRoot, $evidenceRoot | Out-Null

$approvalPath = Join-Path $docRoot 'day81-approval-evidence.json'
$approval = if (Test-Path -LiteralPath $approvalPath -PathType Leaf) {
    Get-Content -LiteralPath $approvalPath -Raw -Encoding UTF8 | ConvertFrom-Json
} else {
    $null
}
$expectedDecisionIds = @('D81-DEC-001','D81-DEC-002','D81-DEC-003','D81-DEC-004')
$approvalIds = if ($null -eq $approval) { @() } else { @($approval.approvedDecisionIds | Sort-Object) }
$approvalValid =
    $null -ne $approval -and
    $approval.approvalToken -eq 'D81=APPROVE_RECOMMENDED_001_004' -and
    ($approvalIds -join '|') -eq (($expectedDecisionIds | Sort-Object) -join '|')
$decisionStatus = if ($approvalValid) { 'APPROVED' } else { 'EVIDENCE_PASS_APPROVAL_REQUIRED' }

function New-ScreenRow($family, $screen, $surface, $phase, $kind, $srsRoute, $runtimeRoute, $runtimeSource, $status, $owner, $flag, $figma, $notes = '') {
    [pscustomobject][ordered]@{
        family_id = $family; screen_id = $screen; surface = $surface; phase = $phase; kind = $kind
        srs_route = $srsRoute; runtime_route = $runtimeRoute; runtime_source = $runtimeSource
        runtime_status = $status; owner = $owner; feature_flag = $flag; figma_source = $figma; notes = $notes
    }
}

$canonical = @(
    @('FAM-001','P1-01','Onboarding','Phase 1','canonical','/onboarding','/onboarding','mobile/lib/features/onboarding/presentation/onboarding_screen.dart','EXISTS','Mobile/Auth','none'),
    @('FAM-002','P1-02','Login','Phase 1','canonical','/auth/login','/auth/login','mobile/lib/features/auth/presentation/login_screen.dart','EXISTS','Mobile/Auth','none'),
    @('FAM-003','P1-03','Register','Phase 1','canonical','/auth/register','/auth/register','mobile/lib/features/auth/presentation/register_screen.dart','EXISTS','Mobile/Auth','none'),
    @('FAM-004','P1-04','OTP Verification','Phase 1','canonical','/auth/otp','/auth/otp','mobile/lib/features/auth/presentation/otp_screen.dart','EXISTS','Mobile/Auth','none'),
    @('FAM-005','P1-05','Pet List','Phase 1','canonical','/pets/list','/pets/list','mobile/lib/features/pets/presentation/pet_list_screen.dart','EXISTS','Mobile/Pets','none'),
    @('FAM-006','P1-06','Pet Form','Phase 1','canonical','/pets/create','/pets/create','mobile/lib/features/pets/presentation/create_pet_screen.dart','EXISTS','Mobile/Pets','none'),
    @('FAM-007','P1-07','Home Screen','Phase 1','canonical','/pets','/pets','mobile/lib/features/pets/presentation/pet_list_screen.dart','EXISTS','Mobile/Home','none'),
    @('FAM-008','P1-08','Vet Map','Phase 1','canonical','/vets/map','/vets/map','mobile/lib/features/vets/presentation/vet_map_screen.dart','EXISTS','Mobile/Vets','none'),
    @('FAM-009','P1-09','Vet List','Phase 1','canonical','/vets/list','/vets/list','mobile/lib/features/vets/presentation/vet_list_screen.dart','EXISTS','Mobile/Vets','none'),
    @('FAM-010','P1-10','Vet Detail','Phase 1','canonical','/vets/:id','/vets/:id','mobile/lib/features/vets/presentation/vet_detail_screen.dart','EXISTS','Mobile/Vets','none'),
    @('FAM-011','P1-11','Write Review','Phase 1','canonical','sheet:write-review','sheet:write-review','mobile/lib/features/vets/presentation/vet_detail_screen.dart','EXISTS','Mobile/Vets','auth'),
    @('FAM-012','P1-12','Health Timeline','Phase 1','canonical','/health','/health','mobile/lib/features/health/presentation/health_timeline_screen.dart','EXISTS','Mobile/Health','none'),
    @('FAM-013','P1-13','Add Health Event','Phase 1','canonical','/health/events/new','/health/events/new','mobile/lib/features/health/presentation/add_health_event_screen.dart','EXISTS','Mobile/Health','none'),
    @('FAM-014','P1-14','Reminder Calendar','Phase 1','canonical','/health/reminders','/health/reminders','mobile/lib/features/reminders/presentation/reminder_calendar_screen.dart','EXISTS','Mobile/Reminders','none'),
    @('FAM-015','P1-15','Notification Center','Phase 1','canonical','/notifications','/notifications','mobile/lib/features/notifications/presentation/notification_center_screen.dart','EXISTS','Mobile/Notifications','none'),
    @('FAM-016','P1-16','Profile','Phase 1','canonical','/profile','/profile','mobile/lib/features/profile/presentation/profile_screen.dart','EXISTS','Mobile/Profile','none'),
    @('FAM-017','P2-01','Rescue Home','Phase 2','canonical','/rescue','/rescue','mobile/lib/features/rescue/presentation/rescue_home_screen.dart','EXISTS','Mobile/Rescue','rescueBrowse/rescueCreate'),
    @('FAM-018','P2-02','Create Lost Alert','Phase 2','canonical','/rescue/create','/rescue/create','mobile/lib/features/rescue/presentation/rescue_create_screen.dart','EXISTS','Mobile/Rescue','rescueCreate'),
    @('FAM-019','P2-03','Lost Info Form','Phase 2','canonical','/rescue/create/details','/rescue/create/details','mobile/lib/features/rescue/presentation/rescue_info_form_screen.dart','EXISTS','Mobile/Rescue','rescueCreate'),
    @('FAM-020','P2-04','Case Detail','Phase 2','canonical','/rescue/:caseId','/rescue/:caseId','mobile/lib/features/rescue/presentation/rescue_case_detail_screen.dart','EXISTS','Mobile/Rescue','rescueBrowse'),
    @('FAM-021','P2-05','Rescue Map','Phase 2','canonical','/rescue/map','/rescue/map','mobile/lib/features/rescue/presentation/rescue_map_screen.dart','EXISTS','Mobile/Rescue','rescueBrowse'),
    @('FAM-022','P2-06','Case Comment','Phase 2','canonical','/rescue/:caseId/comment','/rescue/:caseId/comment','mobile/lib/features/rescue/presentation/rescue_comment_screen.dart','EXISTS','Mobile/Rescue','rescueCreate'),
    @('FAM-023','P2-07','Case Status Update','Phase 2','canonical','/rescue/:caseId/status','/rescue/:caseId/status','mobile/lib/features/rescue/presentation/rescue_status_screen.dart','EXISTS','Mobile/Rescue','rescueCreate'),
    @('FAM-024','P2-08','Case Discussion','Phase 2','canonical','/rescue/:caseId/discussion','/rescue/:caseId/discussion','mobile/lib/features/rescue/presentation/rescue_comment_screen.dart','EXISTS','Mobile/Rescue','rescueCreate'),
    @('FAM-025','P2-09','Adoption Swipe Deck','Phase 2','canonical','/adoption','/adoption','mobile/lib/features/adoption/presentation/adoption_swipe_deck_screen.dart','EXISTS','Mobile/Adoption','none'),
    @('FAM-026','P2-10','Adoption Profile','Phase 2','canonical','/adoption/:listingId','/adoption/:listingId','mobile/lib/features/adoption/presentation/adoption_profile_screen.dart','EXISTS','Mobile/Adoption','none'),
    @('FAM-027','P2-11','Adoption Request Form','Phase 2','canonical','/adoption/:listingId/request','/adoption/:listingId/request','mobile/lib/features/adoption/presentation/adoption_request_form_screen.dart','EXISTS','Mobile/Adoption','none'),
    @('FAM-028','P2-12','Shelter Chat','Phase 2','canonical','/adoption/chat/:threadId','/adoption/chat/:threadId','mobile/lib/features/adoption/presentation/shelter_chat_screen.dart','EXISTS','Mobile/Adoption','none'),
    @('FAM-029','P2-13','Health Hub','Phase 2','canonical','/health/knowledge','/health/knowledge','mobile/lib/features/health_hub/presentation/health_hub_screen.dart','EXISTS','Mobile/Health Hub','none'),
    @('FAM-030','P2-14','Notification Preferences','Phase 2','canonical','/profile/notifications','/profile/notifications','mobile/lib/features/profile/presentation/notification_preferences_screen.dart','EXISTS','Mobile/Profile','none'),
    @('FAM-031','P2-15','Privacy Defaults','Phase 2','canonical','/profile/privacy','/profile/privacy','mobile/lib/features/profile/presentation/privacy_defaults_screen.dart','EXISTS','Mobile/Profile','none'),
    @('FAM-032','P2-16','Profile Controls','Phase 2','canonical','/profile/controls','/profile/controls','mobile/lib/features/profile/presentation/profile_controls_screen.dart','EXISTS','Mobile/Profile','none')
)
$screenRows = [Collections.Generic.List[object]]::new()
foreach ($r in $canonical) {
    $screenRows.Add((New-ScreenRow @r 'v0.33-R4 section 580:6688'))
}
$details = @(
    @('FAM-033','DT-01','Pet Detail','Phase 1','detail','/pets/:petId','/pets/:id','mobile/lib/features/pets/presentation/pet_detail_screen.dart','EXISTS','Mobile/Pets','none','SRS v1.2 Detail_Interactions DT-01','Parameter name differs only'),
    @('FAM-034','DT-02','Pet Edit','Phase 1','detail','/pets/:petId/edit','/pets/:id/edit','mobile/lib/features/pets/presentation/create_pet_screen.dart','EXISTS','Mobile/Pets','none','SRS v1.2 Detail_Interactions DT-02','CreatePetScreen reused in edit mode'),
    @('FAM-035','DT-03','My Adoption Requests','Phase 2','detail','/adoption/requests','/adoption/requests','mobile/lib/features/adoption/presentation/my_adoption_requests_screen.dart','EXISTS','Mobile/Adoption','none','SRS v1.2 Detail_Interactions DT-03','SRS design-only label conflicts with live route/API'),
    @('FAM-036','DT-04','Rescue Home — expanded 5 cases','Phase 2','interaction','inline expanded state','none','mobile/lib/features/rescue/presentation/rescue_home_screen.dart','MISSING','Mobile/Rescue','rescueBrowse','SRS v1.2 Detail_Interactions DT-04','Runtime always renders list; no collapse/expand state or handler'),
    @('FAM-037','DT-05','Rescue Home — selected map case','Phase 2','interaction','inline selected-marker state','none','mobile/lib/features/rescue/presentation/rescue_map_preview.dart','MISSING','Mobile/Rescue','rescueBrowse','SRS v1.2 Detail_Interactions DT-05','Preview markers are painter-only; no selection/card handler'),
    @('FAM-038','DT-06','Reminder Create/Edit Sheet','Phase 1','interaction','sheet:reminder-editor','sheet:reminder-editor','mobile/lib/features/reminders/presentation/reminder_calendar_screen.dart','EXISTS','Mobile/Reminders','none','SRS v1.2 Detail_Interactions DT-06','Modal bottom sheet live'),
    @('FAM-039','DT-07','Vet Review List Sheet','Phase 1','interaction','sheet:vet-reviews','sheet:vet-reviews','mobile/lib/features/vets/presentation/vet_detail_screen.dart','EXISTS','Mobile/Vets','auth','SRS v1.2 Detail_Interactions DT-07','List and load-more guards live'),
    @('FAM-040','DT-08','Report Review Sheet','Phase 2','interaction','sheet:report-review','dialog:report-help','mobile/lib/features/rescue/presentation/rescue_case_detail_screen.dart','MISSING','Mobile/Rescue','auth','SRS v1.2 Detail_Interactions DT-08','Runtime explicitly says submission opens in a later moderation step'),
    @('FAM-041','DT-09','Rescue Location Picker','Phase 2','interaction','sheet:rescue-location-picker','sheet:rescue-location-picker','mobile/lib/features/rescue/presentation/rescue_create_screen.dart','EXISTS','Mobile/Rescue','location','SRS v1.2 Detail_Interactions DT-09','Modal returns RescueDraftLocation'),
    @('FAM-042','DT-10','Adoption Filter Sheet','Phase 2','interaction','sheet:adoption-filter','sheet:adoption-filter','mobile/lib/features/adoption/presentation/adoption_swipe_deck_screen.dart','EXISTS','Mobile/Adoption','none','SRS v1.2 Detail_Interactions DT-10','Modal filter live')
)
foreach ($r in $details) { $screenRows.Add((New-ScreenRow @r)) }
$screenRows | Export-Csv -LiteralPath (Join-Path $docRoot 'SCREEN_RUNTIME_PARITY_MATRIX.csv') -NoTypeInformation -Encoding UTF8

# Rebuild the current CTA denominator from the 42-family contract, then verify
# every row against live source/route evidence. The historical 82/84 matrices
# are never read here.
$ctaSeedPath = Join-Path $repo 'output-evidence\imagegen-vnext\20260813-pawmate-figma-v033-v034-execution\contracts\cta-contract.csv'
$ctaSeed = @(Import-Csv -LiteralPath $ctaSeedPath)
$allRuntimeFiles = @(Get-ChildItem -LiteralPath (Join-Path $repo 'mobile\lib') -Recurse -File -Filter '*.dart')
$knownRoutes = @($screenRows.runtime_route | Where-Object { $_ -and $_ -ne 'none' -and $_ -notmatch '^(sheet|dialog):' } | Sort-Object -Unique)
$ctaRows = foreach ($row in $ctaSeed) {
    $runtimeSource = ''
    $sourceText = [string]$row.source
    $sourcePathWithoutLine = $sourceText -replace ':\d+$', ''
    $repoRelativeCandidate = Join-Path $repo ($sourcePathWithoutLine -replace '/', '\')
    $sourceBase = [IO.Path]::GetFileName($sourcePathWithoutLine)
    if (Test-Path -LiteralPath $repoRelativeCandidate -PathType Leaf) {
        $runtimeSource = $sourcePathWithoutLine.Replace('\','/')
    }
    if ($sourceBase -match '\.dart$') {
        $matches = @($allRuntimeFiles | Where-Object Name -eq $sourceBase)
        if (-not $runtimeSource -and $matches.Count -eq 1) { $runtimeSource = $matches[0].FullName.Substring($repo.Length + 1).Replace('\','/') }
    }
    $status = if ($row.cta_id -in @('CTA-CAN-RESCUE-EXPAND','CTA-CAN-RESCUE-COLLAPSE','CTA-CAN-RESCUE-MARKER','CTA-CAN-RESCUE-CLOSE-CASE','CTA-DT-08-CONFIRM')) {
        'MISSING'
    } elseif ($row.cta_id -eq 'CTA-CAN-RESCUE-DETAIL') {
        'PARTIAL'
    } elseif ($runtimeSource) { 'EXISTS' } else { 'PARTIAL' }
    $verification = if ($status -eq 'MISSING') {
        'Live source inspected: required handler/surface absent or explicitly unavailable.'
    } elseif ($status -eq 'PARTIAL') {
        'Target or design contract exists, but entry surface/source parity is incomplete.'
    } else {
        'Source file resolves in mobile/lib; route/handler contract retained for implementation tests.'
    }
    [pscustomobject][ordered]@{
        cta_id = $row.cta_id; owner_family = $row.owner_family; label = $row.label; kind = $row.kind
        target_enabled = $row.target_enabled; target_handler_or_route = $row.target_handler_or_route; flag = $row.flag
        disabled_reason = $row.disabled_reason; fallback = $row.fallback; design_source = $row.source
        runtime_source = $runtimeSource; runtime_status = $status; verification = $verification
    }
}
$ctaRows | Export-Csv -LiteralPath (Join-Path $docRoot 'CTA_ROUTE_HANDLER_MATRIX.csv') -NoTypeInformation -Encoding UTF8

$srs = Get-Content -LiteralPath (Join-Path $sourceRoot 'srs-readonly-extract.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$stateFigma = Get-Content -LiteralPath (Join-Path $repo 'output-evidence\imagegen-vnext\20260825-pawmate-v033-r4-contextual-states-28\final\R4-states28-manifest.json') -Raw -Encoding UTF8 | ConvertFrom-Json
function Get-StateRows($phase) {
    @($srs.workbooks.$phase.sheets.State_Coverage.extractedRows | Where-Object { $_.values[0] -match '^(ST|UX)-\d+$' })
}
$p1States = Get-StateRows 'phase1'; $p2States = Get-StateRows 'phase2'
$stateRows = foreach ($p1 in $p1States) {
    $id = $p1.values[0]; $p2 = $p2States | Where-Object { $_.values[0] -eq $id }
    $figma = $stateFigma.artifacts | Where-Object state_id -eq $id
    $ownerScreens = @(([string]$p1.values[4] -split ',') + ([string]$p2.values[4] -split ',')) | ForEach-Object Trim | Where-Object { $_ }
    [pscustomobject][ordered]@{
        state_id = $id; name = $p1.values[1]; trigger = $p1.values[2]; expected_behavior = $p1.values[3]
        owning_screens_phase1 = $p1.values[4]; owning_screens_phase2 = $p2.values[4]
        recovery_cta = $p1.values[3]; figma_node_id = $figma.node_id; runtime_status = 'PARTIAL'
        owner = 'Mobile state owner: ' + (($ownerScreens | Select-Object -First 3) -join '; ')
        notes = 'Figma contextual proof PASS; runtime coverage must be proven per owning screen in later TEST days.'
    }
}
$stateRows | Export-Csv -LiteralPath (Join-Path $docRoot 'STATE_APPLICATION_MATRIX.csv') -NoTypeInformation -Encoding UTF8

$responsiveManifest = Get-Content -LiteralPath (Join-Path $repo 'output-evidence\figma\20260825-v034-responsive-cross-platform\responsive-manifest.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$responsiveRows = [Collections.Generic.List[object]]::new()
foreach ($section in @('full_responsive','proportional_scaling')) {
    $frames = @($responsiveManifest.frames | Where-Object section -eq $section)
    $groups = $frames | Group-Object { if ($_.name -match '^v0\.34/(?:FR|PS)/(.+?) ·') { $Matches[1] } else { 'UNPARSED' } }
    foreach ($g in $groups) {
        $class = if ($section -eq 'full_responsive') { 'FULL_RESPONSIVE' } else { 'PROPORTIONAL_SCALING' }
        $responsiveRows.Add([pscustomobject][ordered]@{
            row_id = "RSP-$('{0:D3}' -f ($responsiveRows.Count + 1))"; family = $g.Name; responsive_class = $class
            viewports = (@($g.Group.viewport | Sort-Object -Unique) -join ';'); platforms = (@($g.Group.platform | Sort-Object -Unique) -join ';')
            frame_count = $g.Count; figma_status = if (@($g.Group | Where-Object status -ne 'QA_PASS').Count -eq 0) { 'QA_PASS' } else { 'FAIL' }
            runtime_strategy = "${class}_REQUIRED"; owner = 'Mobile UI/' + $g.Name
            notes = 'Figma proof only; runtime implementation/revalidation follows Day 82+.'
        })
    }
}
foreach ($frame in @($responsiveManifest.frames | Where-Object section -eq 'stress_proof')) {
    $responsiveRows.Add([pscustomobject][ordered]@{
        row_id = "RSP-$('{0:D3}' -f ($responsiveRows.Count + 1))"; family = $frame.name; responsive_class = 'STRESS_PROOF'
        viewports = $frame.viewport; platforms = $frame.platform; frame_count = 1; figma_status = $frame.status
        runtime_strategy = 'STRESS_REVALIDATION_REQUIRED'; owner = 'Mobile UI/Accessibility'
        notes = 'Text scale/IME/safe-area proof required in runtime lane.'
    })
}
$responsiveRows | Export-Csv -LiteralPath (Join-Path $docRoot 'RESPONSIVE_PLATFORM_MATRIX.csv') -NoTypeInformation -Encoding UTF8

$decisions = @(
    [pscustomobject][ordered]@{decision_id='D81-DEC-001';topic='Rescue feature flag modes';current_srs='false/false, browse-only, browse+create';current_runtime='Compile-time defaults false/false; create is coerced to browse && create';recommended_contract='Keep three valid modes; false/true is invalid and coerces false/false; all disabled deep links use FeatureUnavailable fallback';behavior_change='No';approver='Product Owner + BA + Tech Lead';status=$decisionStatus;blocking_gate='DAY81_PASS'},
    [pscustomobject][ordered]@{decision_id='D81-DEC-002';topic='Adoption lifecycle label';current_srs='DESIGN_ONLY_PHASE2';current_runtime='Routes, client services and backend API are live behind authentication';recommended_contract='Revise SRS label to IMPLEMENTED_LIVE_AUTH_REQUIRED; retain rollout verification separately';behavior_change='Documentation/rollout contract';approver='Product Owner + BA';status=$decisionStatus;blocking_gate='DAY81_PASS'},
    [pscustomobject][ordered]@{decision_id='D81-DEC-003';topic='Rescue expanded and selected-marker interactions';current_srs='DT-04/DT-05 target interactions';current_runtime='No collapse/expand state; map preview markers are not selectable';recommended_contract='Keep as required implementation scope; mark runtime MISSING until code/tests exist';behavior_change='Yes';approver='Product Owner + BA + Tech Lead';status=$decisionStatus;blocking_gate='DAY81_PASS'},
    [pscustomobject][ordered]@{decision_id='D81-DEC-004';topic='Rescue Report Review Sheet';current_srs='DT-08 submit-capable review sheet';current_runtime='Báo cáo tin opens informational unavailable dialog';recommended_contract='Keep DT-08 as target behavior and implement later; current runtime remains MISSING, never claim submit works';behavior_change='Yes';approver='Product Owner + BA + Tech Lead';status=$decisionStatus;blocking_gate='DAY81_PASS'}
)
$decisions | Export-Csv -LiteralPath (Join-Path $docRoot 'DECISION_APPROVER_TABLE.csv') -NoTypeInformation -Encoding UTF8

$summary = [ordered]@{
    generatedAt = [DateTimeOffset]::UtcNow.ToString('o')
    screenRows = $screenRows.Count
    canonicalRows = @($screenRows | Where-Object kind -eq 'canonical').Count
    detailRows = @($screenRows | Where-Object kind -ne 'canonical').Count
    ctaRows = @($ctaRows).Count
    ctaMissing = @($ctaRows | Where-Object runtime_status -eq 'MISSING').Count
    ctaPartial = @($ctaRows | Where-Object runtime_status -eq 'PARTIAL').Count
    stateRows = @($stateRows).Count
    responsiveRows = $responsiveRows.Count
    fullResponsiveFamilies = @($responsiveRows | Where-Object responsive_class -eq 'FULL_RESPONSIVE').Count
    proportionalFamilies = @($responsiveRows | Where-Object responsive_class -eq 'PROPORTIONAL_SCALING').Count
    stressProofs = @($responsiveRows | Where-Object responsive_class -eq 'STRESS_PROOF').Count
    decisionsPending = @($decisions | Where-Object status -ne 'APPROVED').Count
}
$summary | ConvertTo-Json -Depth 5 | Set-Content -LiteralPath (Join-Path $evidenceRoot 'day81-build-summary.json') -Encoding UTF8
$summary | ConvertTo-Json -Depth 5
