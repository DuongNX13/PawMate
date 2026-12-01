[CmdletBinding()]
param([ValidatePattern('^d137-private-native-[a-z0-9-]{5,28}$')][string]$RunId='d137-private-native-20261012-final')
$ErrorActionPreference='Stop'
$repo=(Resolve-Path (Join-Path $PSScriptRoot '../../../..')).Path
. (Join-Path $repo 'scripts/qa/day137/Invoke-Day137QualityDatabase.ps1') -RunId $RunId -LibraryOnly
if((Listener $PostgresPort).Count -or (Listener $RedisPort).Count -or (Test-Path -LiteralPath $out)){throw 'Fresh exclusive runtime/ports required'}
$proof=Join-Path $PSScriptRoot 'entry.ts';$tsx=[Uri]::new((Join-Path $root 'backend/node_modules/tsx/dist/loader.mjs')).AbsoluteUri
$null=[IO.Directory]::CreateDirectory($runtime)
$started=[DateTimeOffset]::UtcNow;$deadline=$started.AddMinutes(120)
Save 'runner-clock.json' @{startedAt=$started.ToString('o');deadline=$deadline.ToString('o');runId=$RunId}
$old=@{};$keys=@('DATABASE_URL','REDIS_URL','DAY137_PRIVATE_OUT')
foreach($k in $keys){$old[$k]=[Environment]::GetEnvironmentVariable($k,'Process')}
function WaitService($process,$port){
 $timer=[Diagnostics.Stopwatch]::StartNew()
 do{if($process.HasExited){throw 'Owned service exited'};$l=Listener $port;if($l.Count -and $l[0].OwningProcess -eq $process.Id){Register $process $process.Path $(if($port -eq $PostgresPort){$data}else{"$port"});return};Start-Sleep -Milliseconds 100}while($timer.ElapsedMilliseconds -lt 30000)
 throw 'Service readiness deadline exceeded'
}
try{
 Native initdb (Join-Path $pg 'initdb.exe') @('-D',$data,'-U','pawmate','-A','trust','--encoding=UTF8','--locale=C')
 $pgProcess=Start-Process -FilePath $pgExe -ArgumentList (QuotedArgs @('-D',$data,'-h','127.0.0.1','-p',"$PostgresPort",'-c','timezone=UTC')) -WorkingDirectory $runtime -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $out 'postgres.stdout.log') -RedirectStandardError (Join-Path $out 'postgres.stderr.log')
 WaitService $pgProcess $PostgresPort
 Native createdb (Join-Path $pg 'createdb.exe') @('-h','127.0.0.1','-p',"$PostgresPort",'-U','pawmate','pawmate')
 $base=@('-h','127.0.0.1','-p',"$PostgresPort",'-U','pawmate','-d','pawmate','-v','ON_ERROR_STOP=1')
 Native postgis (Join-Path $pg 'psql.exe') ($base+@('-c','CREATE EXTENSION postgis;'))
 $env:DATABASE_URL="postgresql://pawmate@127.0.0.1:$PostgresPort/pawmate?schema=public";$env:REDIS_URL="redis://127.0.0.1:$RedisPort";$env:DAY137_PRIVATE_OUT=$out
 Native schema $Node @($prisma,'db','push','--schema',$schema,'--skip-generate')
 Native postgis-index (Join-Path $pg 'psql.exe') ($base+@('-f',(Join-Path $root 'backend/prisma/sql/day1_postgis_patch.sql')))
 Native schema-parity (Join-Path $pg 'psql.exe') ($base+@('-f',(Join-Path $root 'scripts/qa/day134/day134-local-schema-parity.sql')))
 $redisProcess=Start-Process -FilePath $redisExe -ArgumentList (QuotedArgs @('--bind','127.0.0.1','--port',"$RedisPort",'--save','','--appendonly','no')) -WorkingDirectory $runtime -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $out 'redis.stdout.log') -RedirectStandardError (Join-Path $out 'redis.stderr.log')
 WaitService $redisProcess $RedisPort
 Native redis-ping (Join-Path $redis 'redis-cli.exe') @('-h','127.0.0.1','-p',"$RedisPort",'ping')
 if((Get-Content (Join-Path $out 'redis-ping.stdout.log') -Raw).Trim() -ne 'PONG'){throw 'Redis readiness failed'}
 Native private-producer $Node @('--import',$tsx,$proof) 1800000
}catch{$failure=$_.Exception.Message;Save 'runner-first-failure.json' @{error=$failure;at=[DateTimeOffset]::UtcNow.ToString('o')}}finally{
 foreach($k in $keys){[Environment]::SetEnvironmentVariable($k,$old[$k],'Process')}
 $issues=@()
 foreach($e in @(@{p=$redisProcess;exe=$redisExe;fragment="$RedisPort"},@{p=$pgProcess;exe=$pgExe;fragment=$data})){
  try{if($e.p -and -not $e.p.HasExited){$tree=StopOwnedTree $e.p $e.exe $e.fragment;Save "$($e.p.Id).cleanup-tree.json" @{identities=$tree;allGone=$true}}}catch{$issues+=$_.Exception.Message}
 }
 $writers=@(Get-CimInstance Win32_Process|Where-Object{$_.ProcessId -ne $PID -and $_.CommandLine -and $_.CommandLine.Replace('\','/').Contains($runtime.Replace('\','/'),[StringComparison]::OrdinalIgnoreCase)})
 $pgGone=-not(Listener $PostgresPort).Count;$redisGone=-not(Listener $RedisPort).Count
 if($writers.Count){$issues+='Owned writer remains'}
 $logs=@(Get-ChildItem -LiteralPath $out -File -Filter '*.log');$before=@{}
 foreach($f in $logs){$before[$f.FullName]=(Get-FileHash -LiteralPath $f.FullName).Hash}
 Start-Sleep -Milliseconds 1000
 foreach($f in $logs){if($before[$f.FullName] -ne (Get-FileHash -LiteralPath $f.FullName).Hash){$issues+='Unstable log'}}
 $removed=-not(Test-Path -LiteralPath $data)
 if(-not $issues.Count -and $pgGone -and $redisGone -and -not $removed){
  $target=(Resolve-Path -LiteralPath $data).Path;$boundary=[IO.Path]::GetFullPath($runtime)+[IO.Path]::DirectorySeparatorChar
  if($target -ne [IO.Path]::GetFullPath($data) -or -not $target.StartsWith($boundary,[StringComparison]::OrdinalIgnoreCase)){$issues+='Unsafe cleanup target'}
  else{Remove-Item -LiteralPath $target -Recurse -Force -ErrorAction Stop;$removed=-not(Test-Path -LiteralPath $target)}
 }
 $within=[DateTimeOffset]::UtcNow -lt $deadline
 if(-not $within){$issues+='Hard deadline exceeded'}
 Save 'cleanup-validation.json' @{verdict=$(if(-not $issues.Count -and $pgGone -and $redisGone -and $removed){'PASS_OWNED_LOCAL_CLEANUP'}else{'FAIL'});writerCount=$writers.Count;dataRemoved=$removed;postgresPortReleased=$pgGone;redisPortReleased=$redisGone;withinParentDeadline=$within;issues=$issues;capturedAt=[DateTimeOffset]::UtcNow.ToString('o')}
}
if($failure -or $issues.Count -or -not $removed){exit 1}
exit 0
