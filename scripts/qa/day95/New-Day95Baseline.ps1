param([string]$RepoRoot = 'D:\My Playground\PawMate')
$ErrorActionPreference='Stop';$e=Join-Path $RepoRoot 'output-evidence/ui-v033-v034-runtime/day-95/windows';New-Item -ItemType Directory -Force -Path $e|Out-Null
$b=Get-Content (Join-Path $RepoRoot 'output-evidence/ui-v033-v034-runtime/day-94/windows/day94-baseline.json') -Raw|ConvertFrom-Json
$files=foreach($x in $b.files){$p=Join-Path $RepoRoot $x.path;if(Test-Path $p){[ordered]@{path=$x.path;bytes=(Get-Item $p).Length;sha256=(Get-FileHash $p -Algorithm SHA256).Hash.ToLowerInvariant()}}}
$o=[ordered]@{schema_version=1;day=95;captured_at=(Get-Date).ToString('o');head=(git -C $RepoRoot rev-parse HEAD).Trim();files=@($files|Sort-Object path)}
[IO.File]::WriteAllText((Join-Path $e 'day95-baseline.json'),"$($o|ConvertTo-Json -Depth 5)`n",[Text.UTF8Encoding]::new($false));$o|Select-Object day,@{n='file_count';e={$_.files.Count}}|ConvertTo-Json
