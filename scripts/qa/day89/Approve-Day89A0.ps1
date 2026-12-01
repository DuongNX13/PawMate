[CmdletBinding()]
param(
  [string]$RepoRoot,
  [Parameter(Mandatory = $true)][string]$ApprovalMessage
)

$ErrorActionPreference = 'Stop'
if (-not $RepoRoot) {
  $RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path
}

$evidence = Join-Path $RepoRoot 'output-evidence/ui-v033-v034-runtime/day-89/windows'
$validationPath = Join-Path $evidence 'day89-validation.json'
$lockPath = Join-Path $evidence 'A0-ANCHORS-lock-manifest.json'
$visualPath = Join-Path $evidence 'screenshots/manifest.json'
$driftPath = Join-Path $evidence 'day89-production-drift.json'
$validation = Get-Content -LiteralPath $validationPath -Raw -Encoding UTF8 | ConvertFrom-Json
$lock = Get-Content -LiteralPath $lockPath -Raw -Encoding UTF8 | ConvertFrom-Json
$visual = Get-Content -LiteralPath $visualPath -Raw -Encoding UTF8 | ConvertFrom-Json
$drift = Get-Content -LiteralPath $driftPath -Raw -Encoding UTF8 | ConvertFrom-Json

if ($validation.technical_status -ne 'PASS') { throw 'Day 89 technical gate is not PASS.' }
if ([int]$validation.unresolved_p0_p1 -ne 0) { throw 'Day 89 still has unresolved P0/P1 findings.' }
if ($visual.status -ne 'PASS' -or [int]$visual.pass_count -ne 15) { throw 'Five-anchor visual proof is not 15/15 PASS.' }
if ($drift.status -ne 'PASS' -or [int]$drift.outside_allowlist_count -ne 0) { throw 'Production allowlist proof is not PASS.' }
if ($lock.decision -ne 'AWAITING_DESIGN_PRODUCT_SIGNOFF') { throw "Unexpected lock decision: $($lock.decision)" }

$sourceMismatches = @()
foreach ($item in $lock.source_and_navigation) {
  $path = Join-Path $RepoRoot $item.path
  if (-not (Test-Path -LiteralPath $path)) {
    $sourceMismatches += "$($item.path):missing"
    continue
  }
  $current = (Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash.ToLowerInvariant()
  if ($current -ne $item.sha256) { $sourceMismatches += "$($item.path):hash" }
}
if ($sourceMismatches.Count -gt 0) { throw "A0 source drift: $($sourceMismatches -join ', ')" }

$visualMismatches = @()
foreach ($item in $lock.visual_artifacts) {
  $path = Join-Path $RepoRoot $item.artifact
  if (-not (Test-Path -LiteralPath $path)) {
    $visualMismatches += "$($item.artifact):missing"
    continue
  }
  $current = (Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash.ToLowerInvariant()
  if ($current -ne $item.sha256) { $visualMismatches += "$($item.artifact):hash" }
}
if ($visualMismatches.Count -gt 0) { throw "A0 visual drift: $($visualMismatches -join ', ')" }

$approvedAt = (Get-Date).ToString('o')
$lock.decision = 'APPROVED'
$lock.lock_enforcement = 'ACTIVE_FOR_DAYS_90_PLUS'
$lock | Add-Member -NotePropertyName approval -NotePropertyValue ([ordered]@{
  approved_at = $approvedAt
  approved_by = 'Product Owner / Design approver (user)'
  approval_source = 'Codex conversation'
  approval_message = $ApprovalMessage
  scope = 'Five PawMate anchors and locked bottom-navigation geometry'
}) -Force
[IO.File]::WriteAllText($lockPath, "$($lock | ConvertTo-Json -Depth 10)`n", [Text.UTF8Encoding]::new($false))
$lockHash = (Get-FileHash -LiteralPath $lockPath -Algorithm SHA256).Hash.ToLowerInvariant()

$validation.design_product_signoff = 'APPROVED'
$validation.anchor_lock_decision = 'APPROVED'
$validation.overall_status = 'PASS'
$validation | Add-Member -NotePropertyName completed_at -NotePropertyValue $approvedAt -Force
$validation | Add-Member -NotePropertyName exit_gate -NotePropertyValue 'D89-EXIT-20260828' -Force
$validation | Add-Member -NotePropertyName a0_lock_sha256 -NotePropertyValue $lockHash -Force
[IO.File]::WriteAllText($validationPath, "$($validation | ConvertTo-Json -Depth 10)`n", [Text.UTF8Encoding]::new($false))
$validationHash = (Get-FileHash -LiteralPath $validationPath -Algorithm SHA256).Hash.ToLowerInvariant()
$visualHash = (Get-FileHash -LiteralPath $visualPath -Algorithm SHA256).Hash.ToLowerInvariant()
$driftHash = (Get-FileHash -LiteralPath $driftPath -Algorithm SHA256).Hash.ToLowerInvariant()

$gateDirectory = Join-Path $RepoRoot 'docs/management/gates'
New-Item -ItemType Directory -Force -Path $gateDirectory | Out-Null
$a0Gate = [ordered]@{
  schema_version = 1
  gate_id = 'A0-ANCHORS-20260828'
  decision = 'APPROVED'
  approved_at = $approvedAt
  approved_by = 'Product Owner / Design approver (user)'
  approval_message = $ApprovalMessage
  anchors = @($lock.anchors)
  unresolved_p0_p1 = 0
  visual = '15/15 PASS'
  navigation_drift = 0
  lock_manifest = 'output-evidence/ui-v033-v034-runtime/day-89/windows/A0-ANCHORS-lock-manifest.json'
  lock_manifest_sha256 = $lockHash
  enforcement = 'ACTIVE_FOR_DAYS_90_PLUS'
}
$a0GatePath = Join-Path $gateDirectory 'A0-ANCHORS-20260828.json'
[IO.File]::WriteAllText($a0GatePath, "$($a0Gate | ConvertTo-Json -Depth 10)`n", [Text.UTF8Encoding]::new($false))
$a0GateHash = (Get-FileHash -LiteralPath $a0GatePath -Algorithm SHA256).Hash.ToLowerInvariant()

$exitGate = [ordered]@{
  schema_version = 1
  gate_id = 'D89-EXIT-20260828'
  day = 89
  status = 'PASS'
  completed_at = $approvedAt
  dependency = 'D88-VIS-001'
  resolved_findings = @('D88-VIS-001')
  technical_status = 'PASS'
  design_product_signoff = 'APPROVED'
  unresolved_p0_p1 = 0
  next_day = 90
  validation = 'output-evidence/ui-v033-v034-runtime/day-89/windows/day89-validation.json'
  validation_sha256 = $validationHash
  a0_gate = 'docs/management/gates/A0-ANCHORS-20260828.json'
  a0_gate_sha256 = $a0GateHash
  lock_manifest_sha256 = $lockHash
  visual_manifest_sha256 = $visualHash
  production_drift_sha256 = $driftHash
}
$exitPath = Join-Path $gateDirectory 'D89-EXIT-20260828.json'
[IO.File]::WriteAllText($exitPath, "$($exitGate | ConvertTo-Json -Depth 10)`n", [Text.UTF8Encoding]::new($false))

[pscustomobject]@{
  day = 89
  status = 'PASS'
  a0 = 'APPROVED'
  enforcement = 'ACTIVE_FOR_DAYS_90_PLUS'
  source_hash_mismatches = $sourceMismatches.Count
  visual_hash_mismatches = $visualMismatches.Count
  next_day = 90
} | ConvertTo-Json

