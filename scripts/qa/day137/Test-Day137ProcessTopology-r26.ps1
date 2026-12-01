[CmdletBinding()]
param([Parameter(Mandatory=$true)][ValidateSet('legacy','direct')][string]$Mode,[ValidatePattern('^[a-z0-9-]{1,16}$')][string]$RunTag='initial')
$ErrorActionPreference='Stop'
$root=(Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path
$out=Join-Path $root 'output-evidence/security/day137/d137-harness-correction-20261006-r26'
$node='C:/Users/duongnx/AppData/Local/Programs/OpenClawCLI/node.exe'
$fixture=Join-Path $PSScriptRoot 'day137-inert-process-r26.ts'
$cli=Join-Path $root 'backend/node_modules/tsx/dist/cli.mjs'
$loader=Join-Path $root 'backend/node_modules/tsx/dist/loader.mjs'
$loaderUri=[Uri]::new($loader).AbsoluteUri
$prefix="$Mode-$RunTag"
$stdout=Join-Path $out "$prefix.stdout.log"; $stderr=Join-Path $out "$prefix.stderr.log"
if((Test-Path -LiteralPath $stdout) -or (Test-Path -LiteralPath (Join-Path $out "$prefix.topology.json"))){throw 'Preserve first-failure; output must be fresh.'}
$argv=if($Mode -eq 'legacy'){@("`"$cli`"","`"$fixture`"")}else{@('--import',"`"$loaderUri`"","`"$fixture`"")}
$owned=@{}; $p=$null
function Read-SharedText([string]$file){
  $stream=[IO.FileStream]::new($file,[IO.FileMode]::Open,[IO.FileAccess]::Read,[IO.FileShare]::ReadWrite)
  $reader=[IO.StreamReader]::new($stream,[Text.Encoding]::UTF8)
  try{$reader.ReadToEnd()}finally{$reader.Dispose()}
}
function Identity([int]$ProcessId){
  $v=Get-CimInstance Win32_Process -Filter "ProcessId=$ProcessId"
  if(-not $v){return $null}
  [pscustomobject]@{pid=$v.ProcessId;parentPid=$v.ParentProcessId;startedAt=$v.CreationDate.ToUniversalTime().ToString('o');executable=$v.ExecutablePath;commandLine=$v.CommandLine}
}
function Stop-Owned($identity){
  if(-not $identity){return}
  $live=Identity $identity.pid
  if(-not $live){return}
  if($live.startedAt -ne $identity.startedAt -or $live.executable -ne $identity.executable -or $live.commandLine -ne $identity.commandLine){throw 'Refuse reused/unowned process stop.'}
  if([IO.Path]::GetFullPath($live.executable) -ne [IO.Path]::GetFullPath($node) -or -not $live.commandLine.Contains($fixture)){throw 'Refuse unrelated process stop.'}
  Stop-Process -Id $identity.pid -Force
  $deadline=[Environment]::TickCount64+3000
  do{$after=Identity $identity.pid;if(-not $after){return};Start-Sleep -Milliseconds 50}while([Environment]::TickCount64 -lt $deadline)
  throw 'Owned inert process did not stop within deadline.'
}
try{
  $p=Start-Process -FilePath $node -ArgumentList $argv -WorkingDirectory (Join-Path $root 'backend') -WindowStyle Hidden -PassThru -RedirectStandardOutput $stdout -RedirectStandardError $stderr
  $parent=Identity $p.Id; if(-not $parent){throw 'Launcher identity missing.'};$owned[$parent.pid]=$parent
  $deadline=[Environment]::TickCount64+5000;$line=$null
  do{if(Test-Path -LiteralPath $stdout){$raw=Read-SharedText $stdout;if($raw.Trim()){$line=$raw.Trim();break}};if($p.HasExited){throw 'Fixture exited before checkpoint.'};Start-Sleep -Milliseconds 50}while([Environment]::TickCount64 -lt $deadline)
  if(-not $line){throw 'No inert fixture readiness; no PASS.'}
  $actual=$line|ConvertFrom-Json
  if($actual.fixture -ne 'day137-inert-process-r26'){throw 'Wrong fixture.'}
  $inner=Identity $actual.pid;if(-not $inner -or -not $inner.commandLine.Contains($fixture)){throw 'Inner ownership missing.'}
  if($inner.startedAt -lt $parent.startedAt){throw 'Unrelated older process.'};$owned[$inner.pid]=$inner
  Stop-Owned $parent
  $survivor=Identity $inner.pid
  $proof=[ordered]@{mode=$Mode;capturedAt=[DateTimeOffset]::UtcNow.ToString('o');launcher=$parent;fixture=$inner;pidMatches=($parent.pid -eq $inner.pid);survivedWrapperStop=[bool]$survivor;networkCalls=0;servicesStarted=0;verdict='NOT_VALIDATED'}
  if($Mode -eq 'legacy'){
    if($parent.pid -eq $inner.pid -or -not $survivor){throw 'Legacy orphan hypothesis disproven or inconclusive.'}
    $proof.verdict='CONFIRMED_LEGACY_WRAPPER_KILL_LEAVES_PRODUCER_CHILD'
  }else{
    if($parent.pid -ne $inner.pid -or $survivor){throw 'Direct loader failed same-PID stop oracle.'}
    $proof.verdict='PASS_DIRECT_LOADER_SAME_PID_AND_STOP'
  }
  [IO.File]::WriteAllText((Join-Path $out "$prefix.topology.json"),($proof|ConvertTo-Json -Depth 8)+"`n",[Text.UTF8Encoding]::new($false))
}catch{
  [IO.File]::WriteAllText((Join-Path $out "$prefix.first-failure.json"),(@{error=$_.Exception.Message;at=[DateTimeOffset]::UtcNow.ToString('o');classification='TEST_OR_ENV_FAILURE_NOT_PRODUCT'}|ConvertTo-Json)+"`n",[Text.UTF8Encoding]::new($false));throw
}finally{
  # Discover a ready fixture child even when the main checkpoint failed, before
  # stopping its parent. No PID is stopped without exact captured identity.
  if($p -and $parent -and (Test-Path -LiteralPath $stdout)){
    $tail=Read-SharedText $stdout
    if($tail.Trim()){
      $ready=$tail.Trim()|ConvertFrom-Json
      if($ready.fixture -eq 'day137-inert-process-r26'){
        $child=Identity $ready.pid
        if($child -and $child.commandLine.Contains($fixture) -and $child.executable -eq $parent.executable -and $child.startedAt -ge $parent.startedAt -and ($child.pid -eq $parent.pid -or $child.parentPid -eq $parent.pid)){$owned[$child.pid]=$child}
      }
    }
  }
  foreach($identity in @($owned.Values|Sort-Object startedAt -Descending)){Stop-Owned $identity}
  $remaining=@($owned.Values|Where-Object{Identity $_.pid})
  [IO.File]::WriteAllText((Join-Path $out "$prefix.cleanup.json"),(@{remainingOwned=$remaining.Count;pidCount=$owned.Count;verdict=if($remaining.Count -eq 0){'PASS_OWNED_CLEANUP'}else{'BLOCKED'}}|ConvertTo-Json -Depth 4)+"`n",[Text.UTF8Encoding]::new($false))
  if($remaining.Count){throw 'Owned process cleanup incomplete.'}
}
