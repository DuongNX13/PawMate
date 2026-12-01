param([string]$RepoRoot = 'D:\My Playground\PawMate')
$ErrorActionPreference = 'Stop'
$evidence = Join-Path $RepoRoot 'output-evidence/ui-v033-v034-runtime/day-92/windows'
New-Item -ItemType Directory -Force -Path $evidence | Out-Null
$roots = @('mobile/lib','mobile/assets','mobile/pubspec.yaml','mobile/pubspec.lock','mobile/android','mobile/ios','backend/src','backend/prisma')
$files = foreach($root in $roots){$p=Join-Path $RepoRoot $root;if(-not(Test-Path $p)){continue};$i=Get-Item $p;$xs=if($i.PSIsContainer){Get-ChildItem $p -File -Recurse|Where-Object{$_.FullName-notmatch'[\\/](build|\.dart_tool|node_modules|Pods|\.gradle)[\\/]'}}else{@($i)};foreach($f in $xs){[ordered]@{path=$f.FullName.Substring($RepoRoot.Length+1).Replace('\','/');bytes=$f.Length;sha256=(Get-FileHash $f.FullName -Algorithm SHA256).Hash.ToLowerInvariant()}}}
$apk=Join-Path $RepoRoot 'mobile/build/app/outputs/flutter-apk/app-debug.apk'
$baseline=[ordered]@{schema_version=1;day=92;captured_at=(Get-Date).ToString('o');head=(git -C $RepoRoot rev-parse HEAD).Trim();files=@($files|Sort-Object path);apk_before=if(Test-Path $apk){[ordered]@{path='mobile/build/app/outputs/flutter-apk/app-debug.apk';bytes=(Get-Item $apk).Length;sha256=(Get-FileHash $apk -Algorithm SHA256).Hash.ToLowerInvariant()}}else{$null}}
[IO.File]::WriteAllText((Join-Path $evidence 'day92-baseline.json'),"$($baseline|ConvertTo-Json -Depth 6)`n",[Text.UTF8Encoding]::new($false))
$baseline|Select-Object schema_version,day,captured_at,head,@{n='file_count';e={$_.files.Count}},apk_before|ConvertTo-Json -Depth 5
