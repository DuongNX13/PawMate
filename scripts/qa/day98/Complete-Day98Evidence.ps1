param([string]$RepoRoot = 'D:\My Playground\PawMate')
$ErrorActionPreference = 'Stop'
$evidence = Join-Path $RepoRoot 'output-evidence/ui-v033-v034-runtime/day-98/windows'
New-Item -ItemType Directory -Force -Path $evidence | Out-Null
$baseline = Get-Content (Join-Path $RepoRoot 'output-evidence/ui-v033-v034-runtime/day-97/windows/day97-baseline.json') -Raw | ConvertFrom-Json
$changes = @()
foreach ($entry in $baseline.files) {
  $path = Join-Path $RepoRoot $entry.path
  if (-not (Test-Path $path) -or (Get-FileHash $path -Algorithm SHA256).Hash.ToLowerInvariant() -ne $entry.sha256) { $changes += $entry.path }
}
$anchors = Get-Content (Join-Path $RepoRoot 'output-evidence/ui-v033-v034-runtime/day-89/windows/A0-ANCHORS-lock-manifest.json') -Raw | ConvertFrom-Json
$mismatches = @($anchors.source_and_navigation | Where-Object { (Get-FileHash (Join-Path $RepoRoot $_.path) -Algorithm SHA256).Hash.ToLowerInvariant() -ne $_.sha256 })
$results = @('focused-retest','anchor-smoke') | ForEach-Object { Get-Content (Join-Path $evidence "$_.result.json") -Raw | ConvertFrom-Json }
$pass = @($results | Where-Object exit_code -ne 0).Count -eq 0 -and $changes.Count -eq 0 -and $mismatches.Count -eq 0
$validation = [ordered]@{schema_version=1;gate_id='D98-EXIT-20260828';generated_at=(Get-Date).ToString('o');verdict=if($pass){'PASS'}else{'FAIL'};mode='NO_PRODUCT_CHANGE_RECONCILIATION';day97_product_defects=0;commands=@($results|ForEach-Object{[ordered]@{name=$_.name;exit_code=$_.exit_code}});production_source_changes=$changes;a0_mismatch_count=$mismatches.Count;open_p0_p1=if($pass){0}else{1};next_day=99}
[IO.File]::WriteAllText((Join-Path $evidence 'day98-validation.json'),"$($validation|ConvertTo-Json -Depth 6)`n",[Text.UTF8Encoding]::new($false))
$validation|ConvertTo-Json -Depth 6
if(-not $pass){exit 1}
