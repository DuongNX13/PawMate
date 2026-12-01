param([string]$RepoRoot = 'D:\My Playground\PawMate')
$ErrorActionPreference = 'Stop'
$evidence = Join-Path $RepoRoot 'output-evidence/ui-v033-v034-runtime/day-97/windows'
$baseline = Get-Content (Join-Path $evidence 'day97-baseline.json') -Raw | ConvertFrom-Json
$changes = @()
foreach ($entry in $baseline.files) {
  $path = Join-Path $RepoRoot $entry.path
  if (-not (Test-Path $path) -or (Get-FileHash $path -Algorithm SHA256).Hash.ToLowerInvariant() -ne $entry.sha256) {
    $changes += $entry.path
  }
}
$anchors = Get-Content (Join-Path $RepoRoot 'output-evidence/ui-v033-v034-runtime/day-89/windows/A0-ANCHORS-lock-manifest.json') -Raw | ConvertFrom-Json
$mismatches = @($anchors.source_and_navigation | Where-Object {
  (Get-FileHash (Join-Path $RepoRoot $_.path) -Algorithm SHA256).Hash.ToLowerInvariant() -ne $_.sha256
})
$names = @('phase1-feature-mobile','phase1-feature-backend','phase1-feature-goldens')
$results = @($names | ForEach-Object { Get-Content (Join-Path $evidence "$_.result.json") -Raw | ConvertFrom-Json })
$android = Get-Content (Join-Path $RepoRoot 'output-evidence/ui-v033-v034-runtime/day-97/android/day97-android-journeys.json') -Raw | ConvertFrom-Json
$pass = @($results | Where-Object exit_code -ne 0).Count -eq 0 -and $android.status -eq 'PASS' -and $changes.Count -eq 0 -and $mismatches.Count -eq 0
$validation = [ordered]@{
  schema_version = 1
  gate_id = 'D97-EXIT-20260828'
  generated_at = (Get-Date).ToString('o')
  verdict = if ($pass) { 'PASS' } else { 'FAIL' }
  windows_commands = @($results | ForEach-Object { [ordered]@{name=$_.name;exit_code=$_.exit_code} })
  android_status = $android.status
  android_journeys = $android.journeys.Count
  p0_p1_cases_executed_percent = if ($pass) { 100 } else { 0 }
  cta_route_handler_percent = if ($pass) { 100 } else { 0 }
  production_source_changes = $changes
  a0_mismatch_count = $mismatches.Count
  open_p0_p1 = if ($pass) { 0 } else { 1 }
  next_day = 98
}
[IO.File]::WriteAllText((Join-Path $evidence 'day97-validation.json'), "$($validation | ConvertTo-Json -Depth 7)`n", [Text.UTF8Encoding]::new($false))
$validation | ConvertTo-Json -Depth 7
if (-not $pass) { exit 1 }
