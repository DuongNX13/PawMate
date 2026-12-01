param([string]$RepoRoot='D:\My Playground\PawMate')
$ErrorActionPreference='Stop'
$evidence=Join-Path $RepoRoot 'output-evidence/ui-v033-v034-runtime/day-94/windows'
$baseline=Get-Content (Join-Path $evidence 'day94-baseline.json') -Raw|ConvertFrom-Json
$changes=@()
foreach($entry in $baseline.files){
  $path=Join-Path $RepoRoot $entry.path
  if(-not(Test-Path $path) -or (Get-FileHash $path -Algorithm SHA256).Hash.ToLowerInvariant() -ne $entry.sha256){$changes+=$entry.path}
}
$anchor=Get-Content (Join-Path $RepoRoot 'output-evidence/ui-v033-v034-runtime/day-89/windows/A0-ANCHORS-lock-manifest.json') -Raw|ConvertFrom-Json
$mismatch=@($anchor.source_and_navigation|Where-Object{(Get-FileHash (Join-Path $RepoRoot $_.path) -Algorithm SHA256).Hash.ToLowerInvariant() -ne $_.sha256})
$names=@('vet-mobile-contracts','vet-backend-contracts','vet-goldens')
$results=@($names|ForEach-Object{Get-Content (Join-Path $evidence "$_.result.json") -Raw|ConvertFrom-Json})
$failed=@($results|Where-Object exit_code -ne 0)
$pass=$failed.Count -eq 0 -and $mismatch.Count -eq 0
$validation=[ordered]@{
  schema_version=1;gate_id='D94-EXIT-20260828';generated_at=(Get-Date).ToString('o');verdict=if($pass){'PASS'}else{'FAIL'}
  mode='IMPLEMENTATION_RECONCILIATION';commands=@($results|ForEach-Object{[ordered]@{name=$_.name;exit_code=$_.exit_code}})
  production_source_changes=$changes;a0_mismatch_count=$mismatch.Count;open_p0_p1=if($pass){0}else{$failed.Count};next_day=95
}
[IO.File]::WriteAllText((Join-Path $evidence 'day94-validation.json'),"$($validation|ConvertTo-Json -Depth 7)`n",[Text.UTF8Encoding]::new($false))
$validation|ConvertTo-Json -Depth 7
if(-not $pass){exit 1}
