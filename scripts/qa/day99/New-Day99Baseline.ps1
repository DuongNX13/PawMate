param([string]$RepoRoot = 'D:\My Playground\PawMate')
$ErrorActionPreference = 'Stop'
$evidence = Join-Path $RepoRoot 'output-evidence/ui-v033-v034-runtime/day-99/windows'
New-Item -ItemType Directory -Force -Path $evidence | Out-Null
$previous = Get-Content (Join-Path $RepoRoot 'output-evidence/ui-v033-v034-runtime/day-97/windows/day97-baseline.json') -Raw | ConvertFrom-Json
$files = foreach ($entry in $previous.files) {
  $path = Join-Path $RepoRoot $entry.path
  if (Test-Path $path) {
    [ordered]@{path=$entry.path;bytes=(Get-Item $path).Length;sha256=(Get-FileHash $path -Algorithm SHA256).Hash.ToLowerInvariant()}
  }
}
$baseline = [ordered]@{schema_version=1;day=99;captured_at=(Get-Date).ToString('o');head=(git -C $RepoRoot rev-parse HEAD).Trim();files=@($files|Sort-Object path)}
[IO.File]::WriteAllText((Join-Path $evidence 'day99-baseline.json'),"$($baseline|ConvertTo-Json -Depth 5)`n",[Text.UTF8Encoding]::new($false))
$baseline|Select-Object day,@{n='file_count';e={$_.files.Count}}|ConvertTo-Json
