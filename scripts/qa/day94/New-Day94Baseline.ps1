param([string]$RepoRoot = 'D:\My Playground\PawMate')
$ErrorActionPreference = 'Stop'
$evidence = Join-Path $RepoRoot 'output-evidence/ui-v033-v034-runtime/day-94/windows'
New-Item -ItemType Directory -Force -Path $evidence | Out-Null
$roots = @('mobile/lib','mobile/assets','mobile/pubspec.yaml','mobile/pubspec.lock','mobile/android','mobile/ios','backend/src','backend/prisma')
$files = foreach($root in $roots){
  $path = Join-Path $RepoRoot $root
  if(-not (Test-Path $path)){ continue }
  $item = Get-Item $path
  $items = if($item.PSIsContainer){ Get-ChildItem $path -File -Recurse | Where-Object { $_.FullName -notmatch '[\\/](build|\.dart_tool|node_modules|Pods|\.gradle)[\\/]' } } else { @($item) }
  foreach($file in $items){
    [ordered]@{path=$file.FullName.Substring($RepoRoot.Length+1).Replace('\','/');bytes=$file.Length;sha256=(Get-FileHash $file.FullName -Algorithm SHA256).Hash.ToLowerInvariant()}
  }
}
$baseline=[ordered]@{schema_version=1;day=94;captured_at=(Get-Date).ToString('o');head=(git -C $RepoRoot rev-parse HEAD).Trim();files=@($files|Sort-Object path)}
[IO.File]::WriteAllText((Join-Path $evidence 'day94-baseline.json'),"$($baseline|ConvertTo-Json -Depth 6)`n",[Text.UTF8Encoding]::new($false))
$baseline|Select-Object schema_version,day,captured_at,head,@{n='file_count';e={$_.files.Count}}|ConvertTo-Json
