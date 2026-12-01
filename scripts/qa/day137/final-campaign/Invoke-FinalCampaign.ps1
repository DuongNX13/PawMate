[CmdletBinding()]
param(
  [Parameter(Mandatory)][ValidatePattern('^d137-review-photo-final-(local|native)-[1-9][0-9]*$')][string]$RunId,
  [ValidateSet('synthetic','native')][string]$Mode='synthetic',
  [string]$ApprovalPath,
  [string]$ReviewPath
)
$ErrorActionPreference='Stop'
$repo=(Resolve-Path (Join-Path $PSScriptRoot '../../../..')).Path
. (Join-Path $repo 'scripts/qa/day137/Invoke-Day137QualityDatabase.ps1') -RunId $RunId -LibraryOnly
$proof=Join-Path $PSScriptRoot 'entry.ts'
$close=Join-Path $PSScriptRoot 'close.mjs'
$tsx=Join-Path $root 'backend/node_modules/tsx/dist/loader.mjs';$import=[Uri]::new($tsx).AbsoluteUri
foreach($p in @($Node,$pgExe,$redisExe,$prisma,$schema,$proof,$close,$tsx)){if(-not(Test-Path -LiteralPath $p)){throw 'Missing prerequisite; no install'}}
if((Listener $PostgresPort).Count -or (Listener $RedisPort).Count -or (Test-Path -LiteralPath $runtime)){throw 'Fresh exclusive runtime/ports required'}
if($Mode -eq 'synthetic' -and (Test-Path -LiteralPath $out)){throw 'Fresh local output required'}
if($Mode -eq 'native' -and (-not(Test-Path -LiteralPath (Join-Path $out 'candidate.json')) -or -not $ApprovalPath -or -not $ReviewPath)){throw 'Reviewed candidate and exact authority required; no native activation'}
if(($Mode -eq 'synthetic') -ne $RunId.Contains('-local-')){throw 'Run/mode mismatch'}
$source=Get-Content -LiteralPath (Join-Path $root 'output-evidence/security/day137/d137-full-closure-20261007/source-candidate-8.json') -Raw -Encoding UTF8|ConvertFrom-Json -DateKind String
foreach($r in $source.files){$p=Join-Path $root $r.path;if((Get-Item -LiteralPath $p).Length -ne $r.bytes -or (Get-FileHash -LiteralPath $p -Algorithm SHA256).Hash.ToLower() -ne $r.sha256){throw 'Source8 drift before runtime'}}
$null=[IO.Directory]::CreateDirectory($runtime)
$old=@{};$keys=@('DATABASE_URL','REDIS_URL','DAY137_FINAL_OUT','DAY137_FINAL_MODE','NODE_V8_COVERAGE','DAY137_FINAL_APPROVAL','DAY137_FINAL_REVIEW')
foreach($k in $keys){$old[$k]=[Environment]::GetEnvironmentVariable($k,'Process')}
$dbUrl="postgresql://pawmate@127.0.0.1:$PostgresPort/pawmate?schema=public"
function RegisterObservable($process,$exe,$fragment){
  $watch=[Diagnostics.Stopwatch]::StartNew();$observed=$null
  do{
    if($process.HasExited){throw 'Owned process exited before identity readiness'}
    $p=Get-CimInstance Win32_Process -Filter "ProcessId=$($process.Id)"
    if($p -and $p.ExecutablePath -and $p.CommandLine){
      if([IO.Path]::GetFullPath($p.ExecutablePath) -ne [IO.Path]::GetFullPath($exe) -or [Math]::Abs($p.CreationDate.ToUniversalTime().Ticks-$process.StartTime.ToUniversalTime().Ticks) -gt 9 -or -not $p.CommandLine.Replace('\','/').Contains($fragment.Replace('\','/'),[StringComparison]::OrdinalIgnoreCase)){throw 'Observable process identity mismatch; no retry'}
      $observed=$p;break
    }
    Start-Sleep -Milliseconds 100
  }while($watch.ElapsedMilliseconds -lt 2000)
  if(-not $observed){throw 'Process metadata not ready within2seconds'}
  Register $process $exe $fragment
  Save "$($process.Id).identity-readiness.json" @{pid=$process.Id;waitMs=$watch.ElapsedMilliseconds;executable=$observed.ExecutablePath;commandLine=$observed.CommandLine;startTime=$process.StartTime.ToUniversalTime().ToString('o');verified=$true}
}
function WaitService($process,$port,$attempts){
  for($i=0;$i -lt $attempts;$i++){
    if($process.HasExited){throw 'Owned service exited'}
    $l=Listener $port;if($l.Count -and $l[0].OwningProcess -eq $process.Id){return}
    Start-Sleep -Milliseconds 200
  }
  throw 'Owned service readiness deadline exceeded'
}
function ParentRemainingMs {
  $clock=Join-Path $out 'clock-start.json'
  if(-not(Test-Path -LiteralPath $clock)){return [long]7200000}
  $c=Get-Content -LiteralPath $clock -Raw -Encoding UTF8|ConvertFrom-Json -DateKind String
  $start=[DateTimeOffset]::Parse($c.startedAt);$deadline=[DateTimeOffset]::Parse($c.deadline)
  if(($deadline-$start).TotalMilliseconds -ne 7200000){throw 'Parent deadline changed'}
  return [long][Math]::Floor(($deadline-[DateTimeOffset]::UtcNow).TotalMilliseconds)
}
function FinalNative($id,$exe,$arguments,[int]$timeout=30000){
  $remaining=(ParentRemainingMs)-120000
  if($remaining -le 0){throw 'Parent terminal cleanup reserve exhausted'}
  Native $id $exe $arguments ([int][Math]::Min($timeout,$remaining))
}
function RecoveryStopProof {
  $commands=@()
  foreach($name in @('provider-photo-producer','private-producer')){
    $p=Join-Path $out "$name.command.json"
    if(-not(Test-Path -LiteralPath $p)){continue}
    $c=Get-Content -LiteralPath $p -Raw -Encoding UTF8|ConvertFrom-Json -DateKind String
    if(Get-CimInstance Win32_Process -Filter "ProcessId=$($c.pid)"){throw 'Producer PID still present; no recovery dispatch'}
    if($c.timedOut){$t=Get-Content -LiteralPath (Join-Path $out "$name.timeout-tree.json") -Raw -Encoding UTF8|ConvertFrom-Json -DateKind String;if(-not $t.allGone){throw 'Producer descendants not gone'}}
    $commands+=@{path=[IO.Path]::GetRelativePath($root,$p).Replace('\','/');bytes=(Get-Item -LiteralPath $p).Length;sha256=(Get-FileHash -LiteralPath $p -Algorithm SHA256).Hash.ToLower()}
  }
  $c=Get-Content -LiteralPath (Join-Path $out 'contract.json') -Raw -Encoding UTF8|ConvertFrom-Json -DateKind String
  Save 'recover-stop-proof.json' @{runId=$RunId;sourceFingerprint=$c.sourceFingerprint;harnessFingerprint=$c.harnessFingerprint;syntheticOnly=($Mode -eq 'synthetic');originalProducerGone=$true;commands=$commands;capturedAt=[DateTimeOffset]::UtcNow.ToString('o')}
}
Save 'scope.json' @{runId=$RunId;sourceFingerprint=$source.sourceFingerprint;cloudCallsMax=$(if($Mode -eq 'native'){91}else{0});syntheticOnly=($Mode -eq 'synthetic');fullDay137Acceptance=$false;startedAt=[DateTimeOffset]::UtcNow.ToString('o');deadline='one parent120min including setup/cleanup; native child30min watchdog; local child120seconds; no automatic retry';oldNotifications2='not touched';expectedAPI=54;expectedSyntheticSDK=85}
try{
  $env:DAY137_FINAL_OUT=$out;$env:DAY137_FINAL_MODE=$Mode
  $env:NODE_V8_COVERAGE=Join-Path $out 'coverage'
  if($Mode -eq 'synthetic'){Native contract-before-services $Node @('--import',$import,$proof,'--prepare')}
  else{
    $env:DAY137_FINAL_APPROVAL=$ApprovalPath;$env:DAY137_FINAL_REVIEW=$ReviewPath
    Native contract-before-services $Node @('--import',$import,$proof,'--activate')
  }
  $env:NODE_V8_COVERAGE=$null
  FinalNative initdb (Join-Path $pg 'initdb.exe') @('-D',$data,'-U','pawmate','-A','trust','--encoding=UTF8','--locale=C')
  $pgProcess=Start-Process -FilePath $pgExe -ArgumentList (QuotedArgs @('-D',$data,'-h','127.0.0.1','-p',"$PostgresPort",'-c','timezone=UTC')) -WorkingDirectory $runtime -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $out 'postgres.stdout.log') -RedirectStandardError (Join-Path $out 'postgres.stderr.log')
  RegisterObservable $pgProcess $pgExe $data;WaitService $pgProcess $PostgresPort 150
  FinalNative createdb (Join-Path $pg 'createdb.exe') @('-h','127.0.0.1','-p',"$PostgresPort",'-U','pawmate','pawmate')
  $base=@('-h','127.0.0.1','-p',"$PostgresPort",'-U','pawmate','-d','pawmate','-v','ON_ERROR_STOP=1')
  FinalNative postgis (Join-Path $pg 'psql.exe') ($base+@('-c','CREATE EXTENSION postgis;'))
  $env:DATABASE_URL=$dbUrl;$env:REDIS_URL="redis://127.0.0.1:$RedisPort"
  FinalNative schema $Node @($prisma,'db','push','--schema',$schema,'--skip-generate')
  FinalNative postgis-index (Join-Path $pg 'psql.exe') ($base+@('-f',(Join-Path $root 'backend/prisma/sql/day1_postgis_patch.sql')))
  FinalNative schema-parity (Join-Path $pg 'psql.exe') ($base+@('-f',(Join-Path $root 'scripts/qa/day134/day134-local-schema-parity.sql')))
  $redisProcess=Start-Process -FilePath $redisExe -ArgumentList (QuotedArgs @('--bind','127.0.0.1','--port',"$RedisPort",'--save','','--appendonly','no')) -WorkingDirectory $runtime -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $out 'redis.stdout.log') -RedirectStandardError (Join-Path $out 'redis.stderr.log')
  RegisterObservable $redisProcess $redisExe "$RedisPort";WaitService $redisProcess $RedisPort 60
  FinalNative redis-ping (Join-Path $redis 'redis-cli.exe') @('-h','127.0.0.1','-p',"$RedisPort",'ping')
  if((Get-Content -LiteralPath (Join-Path $out 'redis-ping.stdout.log') -Raw).Trim() -ne 'PONG'){throw 'Redis PING failed'}
  $env:NODE_V8_COVERAGE=Join-Path $out 'coverage'
  FinalNative provider-photo-producer $Node @('--import',$import,$proof) $(if($Mode -eq 'native'){1800000}else{120000})
  FinalNative private-producer $Node @('--import',$import,$proof,'--private') $(if($Mode -eq 'native'){1800000}else{120000})
  FinalNative campaign-close $Node @($close,$out) 30000
  $r=Get-Content -LiteralPath (Join-Path $out 'campaign-validation.json') -Raw -Encoding UTF8|ConvertFrom-Json -DateKind String
  $expected=$(if($Mode -eq 'synthetic'){'PASS_THREE_LANE_LOCAL_NOT_NATIVE'}else{'PASS_NATIVE_THREE_LANE_SCOPED_NOT_WHOLE_DAY'})
  if($r.verdict -ne $expected -or $r.caseIds.Count -ne 33 -or $r.runtimeActions -ne 54 -or $r.sdkActions -ne 85 -or $r.cloudCalls -ne $(if($Mode -eq 'synthetic'){0}else{85}) -or $r.externalAttempts -ne 0 -or -not $r.finalGuard.closed){throw 'Three-lane scoped proof incomplete'}
}catch{$failure=$_.Exception.Message;Save 'runner-first-failure.json' @{error=$failure;at=[DateTimeOffset]::UtcNow.ToString('o')}}finally{
  $recoveryIssues=@();$remoteRecovery='NOT_REQUIRED_NORMAL_CHILD_CLEANUP'
  if($failure -and (Test-Path -LiteralPath (Join-Path $out 'parent.jsonl'))){
    try{
      RecoveryStopProof
      $reserve=(ParentRemainingMs)-120000;if($reserve -le 0){throw 'No original deadline remaining for remote recovery'}
      Native failure-remote-recovery $Node @('--import',$import,$proof,'--recover') ([int][Math]::Min(600000,$reserve))
      $remoteRecovery=(Get-Content -LiteralPath (Join-Path $out 'remote-recovery.json') -Raw -Encoding UTF8|ConvertFrom-Json -DateKind String).verdict
    }catch{$recoveryIssues+=$_.Exception.Message;$remoteRecovery='BLOCKED_REMOTE_RECOVERY';Save 'remote-recovery-failure.json' @{error=$_.Exception.Message;at=[DateTimeOffset]::UtcNow.ToString('o');fullDay137Acceptance=$false}}
  }
  foreach($k in $keys){[Environment]::SetEnvironmentVariable($k,$old[$k],'Process')}
  $issues=@($recoveryIssues)
  foreach($e in @(@{p=$redisProcess;exe=$redisExe;fragment="$RedisPort"},@{p=$pgProcess;exe=$pgExe;fragment=$data})){
    try{if($e.p -and -not $e.p.HasExited){$tree=StopOwnedTree $e.p $e.exe $e.fragment;Save "$($e.p.Id).cleanup-tree.json" @{identities=$tree;allGone=$true}}}catch{$issues+=$_.Exception.Message}
  }
  $writers=@(Get-CimInstance Win32_Process|Where-Object{$_.ProcessId -ne $PID -and $_.CommandLine -and $_.CommandLine.Replace('\','/').Contains($runtime.Replace('\','/'),[StringComparison]::OrdinalIgnoreCase)})
  if($writers.Count){$issues+='Owned writer remains'}
  $pgGone=-not(Listener $PostgresPort).Count;$redisGone=-not(Listener $RedisPort).Count
  $logs=@(Get-ChildItem -LiteralPath $out -File -Filter '*.log');$before=@{}
  foreach($f in $logs){$before[$f.FullName]=(Get-FileHash -LiteralPath $f.FullName -Algorithm SHA256).Hash}
  Start-Sleep -Milliseconds 1000
  foreach($f in $logs){if($before[$f.FullName] -ne (Get-FileHash -LiteralPath $f.FullName -Algorithm SHA256).Hash){$issues+='Unstable log'}}
  $dataRemoved=-not(Test-Path -LiteralPath $data)
  if(-not $issues.Count -and $pgGone -and $redisGone -and (Test-Path -LiteralPath $data)){
    $target=(Resolve-Path -LiteralPath $data).Path;$boundary=[IO.Path]::GetFullPath($runtime)+[IO.Path]::DirectorySeparatorChar
    if($target -ne [IO.Path]::GetFullPath($data) -or -not $target.StartsWith($boundary,[StringComparison]::OrdinalIgnoreCase)){$issues+='Unsafe target'}
    else{Remove-Item -LiteralPath $target -Recurse -Force;$dataRemoved=-not(Test-Path -LiteralPath $target)}
  }
  $withinDeadline=(ParentRemainingMs) -gt 0
  if(-not $withinDeadline){$issues+='Parent hard120min exceeded at cleanup terminal'}
  Save 'cleanup-validation.json' @{verdict=$(if(-not $issues.Count -and $pgGone -and $redisGone -and $dataRemoved){'PASS_OWNED_LOCAL_CLEANUP'}else{'FAIL'});postgresPortReleased=$pgGone;redisPortReleased=$redisGone;dataRemoved=$dataRemoved;writerCount=$writers.Count;issues=$issues;remoteRecovery=$remoteRecovery;withinParentDeadline=$withinDeadline;capturedAt=[DateTimeOffset]::UtcNow.ToString('o');fullDay137Acceptance=$false}
  $refs=@(Get-ChildItem -LiteralPath $out -File|Where-Object{$_.Extension -in '.json','.jsonl','.log','.png'}|ForEach-Object{@{path=[IO.Path]::GetRelativePath($root,$_.FullName).Replace('\','/');bytes=$_.Length;sha256=(Get-FileHash -LiteralPath $_.FullName -Algorithm SHA256).Hash.ToLower()}})
  if((ParentRemainingMs) -le 0){$issues+='Parent hard120min exceeded during terminal hash freeze'}
  Save 'terminal-validation.json' @{verdict=$(if(-not $failure -and -not $issues.Count){'PASS_SCOPED_CAMPAIGN_TERMINAL_NOT_WHOLE_DAY'}else{'BLOCKED'});files=$refs;withinParentDeadline=((ParentRemainingMs) -gt 0);clockReset=$false;fullDay137Acceptance=$false;recordedAt=[DateTimeOffset]::UtcNow.ToString('o')}
}
if($failure -or $issues.Count -or -not $pgGone -or -not $redisGone -or -not $dataRemoved){exit 1}
exit 0
