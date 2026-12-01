#requires -Version 7.0
[CmdletBinding()]
param([string]$RepoRoot = 'D:\My Playground\PawMate')

$ErrorActionPreference = 'Stop'
$repo = (Resolve-Path $RepoRoot).Path
$docRoot = Join-Path $repo 'docs\management\contracts\day81'
$evidenceRoot = Join-Path $repo 'output-evidence\ui-v033-v034-runtime\day-81\windows'
$checks = [Collections.Generic.List[object]]::new()
function Add-Check($id, [bool]$pass, $detail) {
    $checks.Add([pscustomobject]@{id=$id;status=if($pass){'PASS'}else{'FAIL'};detail=[string]$detail})
}
function Read-Csv($name) { @(Import-Csv -LiteralPath (Join-Path $docRoot $name)) }
function Header($rows) { @($rows[0].PSObject.Properties.Name) }

$contractPath = Join-Path $docRoot 'day81-contract.json'
$contract = Get-Content -LiteralPath $contractPath -Raw -Encoding UTF8 | ConvertFrom-Json
$contractHash = (Get-FileHash -LiteralPath $contractPath -Algorithm SHA256).Hash.ToLowerInvariant()
$screens = Read-Csv 'SCREEN_RUNTIME_PARITY_MATRIX.csv'
$ctas = Read-Csv 'CTA_ROUTE_HANDLER_MATRIX.csv'
$states = Read-Csv 'STATE_APPLICATION_MATRIX.csv'
$responsive = Read-Csv 'RESPONSIVE_PLATFORM_MATRIX.csv'
$decisions = Read-Csv 'DECISION_APPROVER_TABLE.csv'
$decisionEvidencePath = Join-Path $evidenceRoot 'decision-evidence\day81-decision-evidence.json'
$decisionEvidence = if (Test-Path -LiteralPath $decisionEvidencePath -PathType Leaf) {
    Get-Content -LiteralPath $decisionEvidencePath -Raw -Encoding UTF8 | ConvertFrom-Json
} else {
    $null
}

$expectedScreenHeader = @('family_id','screen_id','surface','phase','kind','srs_route','runtime_route','runtime_source','runtime_status','owner','feature_flag','figma_source','notes')
$expectedCtaHeader = @('cta_id','owner_family','label','kind','target_enabled','target_handler_or_route','flag','disabled_reason','fallback','design_source','runtime_source','runtime_status','verification')
$expectedStateHeader = @('state_id','name','trigger','expected_behavior','owning_screens_phase1','owning_screens_phase2','recovery_cta','figma_node_id','runtime_status','owner','notes')
$expectedResponsiveHeader = @('row_id','family','responsive_class','viewports','platforms','frame_count','figma_status','runtime_strategy','owner','notes')
$expectedDecisionHeader = @('decision_id','topic','current_srs','current_runtime','recommended_contract','behavior_change','approver','status','blocking_gate')
Add-Check 'D81-V-001' (((Header $screens) -join '|') -eq ($expectedScreenHeader -join '|')) 'screen schema exact'
Add-Check 'D81-V-002' (((Header $ctas) -join '|') -eq ($expectedCtaHeader -join '|')) 'CTA schema exact'
Add-Check 'D81-V-003' (((Header $states) -join '|') -eq ($expectedStateHeader -join '|')) 'state schema exact'
Add-Check 'D81-V-004' (((Header $responsive) -join '|') -eq ($expectedResponsiveHeader -join '|')) 'responsive schema exact'
Add-Check 'D81-V-005' (((Header $decisions) -join '|') -eq ($expectedDecisionHeader -join '|')) 'decision schema exact'

$screenUnique = @($screens.family_id | Sort-Object -Unique).Count -eq 42 -and @($screens.screen_id | Sort-Object -Unique).Count -eq 42
$screenOwners = @($screens | Where-Object { [string]::IsNullOrWhiteSpace($_.owner) -or [string]::IsNullOrWhiteSpace($_.runtime_status) }).Count
Add-Check 'D81-V-006' ($screens.Count -eq 42 -and @($screens|Where-Object kind -eq 'canonical').Count -eq 32 -and @($screens|Where-Object kind -ne 'canonical').Count -eq 10 -and $screenUnique -and $screenOwners -eq 0) "screen rows=$($screens.Count); canonical=$(@($screens|Where-Object kind -eq 'canonical').Count); detail=$(@($screens|Where-Object kind -ne 'canonical').Count); blank owner/status=$screenOwners"

$ctaUnique = @($ctas.cta_id | Sort-Object -Unique).Count -eq $ctas.Count
$ctaBlank = @($ctas | Where-Object { [string]::IsNullOrWhiteSpace($_.owner_family) -or [string]::IsNullOrWhiteSpace($_.target_handler_or_route) }).Count
Add-Check 'D81-V-007' ($ctas.Count -eq 169 -and $ctaUnique -and $ctaBlank -eq 0) "CTA denominator=$($ctas.Count); unique=$ctaUnique; blank owner/target=$ctaBlank"
Add-Check 'D81-V-008' (@($ctas|Where-Object runtime_status -eq 'MISSING').Count -eq 5 -and @($ctas|Where-Object runtime_status -eq 'PARTIAL').Count -eq 1) "CTA missing=$(@($ctas|Where-Object runtime_status -eq 'MISSING').Count); partial=$(@($ctas|Where-Object runtime_status -eq 'PARTIAL').Count)"

$expectedStateIds = @(1..24 | ForEach-Object {'ST-{0:D2}' -f $_}) + @(25..28 | ForEach-Object {'UX-{0:D2}' -f $_})
$stateIdsExact = (@($states.state_id | Sort-Object) -join '|') -eq (@($expectedStateIds | Sort-Object) -join '|')
$stateBlank = @($states | Where-Object { [string]::IsNullOrWhiteSpace($_.owner) -or [string]::IsNullOrWhiteSpace($_.figma_node_id) }).Count
Add-Check 'D81-V-009' ($states.Count -eq 28 -and $stateIdsExact -and $stateBlank -eq 0) "states=$($states.Count); exact IDs=$stateIdsExact; blank owner/node=$stateBlank"

$fr = @($responsive | Where-Object responsive_class -eq 'FULL_RESPONSIVE')
$ps = @($responsive | Where-Object responsive_class -eq 'PROPORTIONAL_SCALING')
$stress = @($responsive | Where-Object responsive_class -eq 'STRESS_PROOF')
$frameTotal = ($responsive | Measure-Object -Property frame_count -Sum).Sum
Add-Check 'D81-V-010' ($responsive.Count -eq 50 -and $fr.Count -eq 21 -and $ps.Count -eq 21 -and $stress.Count -eq 8 -and $frameTotal -eq 113) "rows=$($responsive.Count); FR/PS/stress=$($fr.Count)/$($ps.Count)/$($stress.Count); frames=$frameTotal"

$technicalAmbiguity = @($screens | Where-Object { $_.runtime_status -notin @('EXISTS','PARTIAL','MISSING','OUT_OF_SCOPE') }).Count + @($ctas | Where-Object { $_.runtime_status -notin @('EXISTS','PARTIAL','MISSING','OUT_OF_SCOPE') }).Count
Add-Check 'D81-V-011' ($technicalAmbiguity -eq 0) "P0/P1 technical ambiguity rows=$technicalAmbiguity"
$pending = @($decisions | Where-Object status -ne 'APPROVED')
Add-Check 'D81-V-012' ($decisions.Count -eq 4 -and @($decisions.decision_id|Sort-Object -Unique).Count -eq 4) "decisions=$($decisions.Count); pending=$($pending.Count)"
Add-Check 'D81-V-013' ($null -ne $decisionEvidence -and $decisionEvidence.status -eq 'PASS') "decision evidence status=$($decisionEvidence.status)"
$decisionEvidenceRows = if ($null -eq $decisionEvidence) { @() } else { @($decisionEvidence.decisions) }
$technicalDecisionFailures = @($decisionEvidenceRows | Where-Object technicalStatus -ne 'PASS')
Add-Check 'D81-V-014' ($decisionEvidenceRows.Count -eq 4 -and $technicalDecisionFailures.Count -eq 0) "technical decisions=$($decisionEvidenceRows.Count); failures=$($technicalDecisionFailures.Count)"
$decisionEvidenceChecks = if ($null -eq $decisionEvidence) { @() } else { @($decisionEvidence.checks) }
$decisionEvidenceCheckFailures = @($decisionEvidenceChecks | Where-Object status -ne 'PASS')
Add-Check 'D81-V-015' ($decisionEvidenceChecks.Count -eq 8 -and $decisionEvidenceCheckFailures.Count -eq 0) "decision evidence checks=$($decisionEvidenceChecks.Count); failures=$($decisionEvidenceCheckFailures.Count)"
$governanceFailures = @($decisionEvidenceRows | Where-Object governanceStatus -ne 'APPROVED')
Add-Check 'D81-V-016' ($decisionEvidenceRows.Count -eq 4 -and $governanceFailures.Count -eq 0) "governance approvals=$($decisionEvidenceRows.Count - $governanceFailures.Count)/4"

$schemaStatus = if (@($checks | Where-Object status -eq 'FAIL').Count -eq 0) {'PASS'} else {'FAIL'}
$gateStatus = if ($schemaStatus -ne 'PASS') {'FAIL'} elseif ($pending.Count -gt 0) {'AWAITING_APPROVAL'} else {'PASS'}
$result = [ordered]@{
    schemaVersion=1; day=81; gateId='D81-EXIT-20260827'; status=$gateStatus; schemaValidation=$schemaStatus
    validatedAt=[DateTimeOffset]::UtcNow.ToString('o'); contractSha256=$contractHash
    counts=[ordered]@{screenRows=$screens.Count;ctaRows=$ctas.Count;stateRows=$states.Count;responsiveRows=$responsive.Count;figmaFrames=$frameTotal;pendingDecisions=$pending.Count}
    checks=@($checks); pendingDecisionIds=@($pending | ForEach-Object { $_.decision_id })
}
$result | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath (Join-Path $evidenceRoot 'day81-validation.json') -Encoding UTF8
$result | ConvertTo-Json -Depth 8
if ($schemaStatus -ne 'PASS') { exit 1 }
exit 0
