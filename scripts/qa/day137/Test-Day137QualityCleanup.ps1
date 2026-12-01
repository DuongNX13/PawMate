[CmdletBinding()]
param([Parameter(Mandatory)][ValidatePattern('^[a-z0-9-]{5,50}$')][string]$RunId,[switch]$RestoreParentOnlyDefect)
$ErrorActionPreference='Stop'
. (Join-Path $PSScriptRoot 'Invoke-Day137QualityDatabase.ps1') -RunId $RunId -LibraryOnly
if (Test-Path -LiteralPath $out) { throw 'Exclusive regression run required' }
$null=[IO.Directory]::CreateDirectory($runtime)
$childIdPath=Join-Path $out 'child-pid.txt'
$writerPath=Join-Path $out 'owned-child.log'
$childCode="const fs=require('node:fs');setInterval(()=>fs.appendFileSync("+($writerPath|ConvertTo-Json -Compress)+",'owned child write\n'),20)"
$parentCode="const fs=require('node:fs'),{spawn}=require('node:child_process');const p=spawn(process.execPath,['-e',"+($childCode|ConvertTo-Json -Compress)+"],{stdio:'ignore',detached:true,windowsHide:true});fs.writeFileSync("+($childIdPath|ConvertTo-Json -Compress)+",String(p.pid));setInterval(()=>{},1000)"
$encoded=[Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($parentCode))
$p=$null; $tree=@(); $failure=$null; $remaining=@()
try {
  $p=Start-Process -FilePath $Node -ArgumentList (QuotedArgs @('-e',"eval(Buffer.from(process.argv[1],'base64').toString('utf8'))",$encoded)) -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $out 'writer.stdout.log') -RedirectStandardError (Join-Path $out 'writer.stderr.log')
  Register $p $Node $encoded
  $clock=[Diagnostics.Stopwatch]::StartNew()
  while (-not (Test-Path -LiteralPath $writerPath) -and $clock.ElapsedMilliseconds -lt 5000) { Start-Sleep -Milliseconds 50 }
  if (-not (Test-Path -LiteralPath $writerPath)) { throw 'Fixture child not ready' }
  $tree=@(ProcessTreeSnapshot $p)
  $childId=[int](Get-Content -LiteralPath $childIdPath -Raw)
  if (-not ($tree|Where-Object { $_.pid -eq $childId -and $_.parentPid -eq $p.Id })) { throw 'Fixture writer child missing' }
  if ($RestoreParentOnlyDefect) {
    $null=Owned $p $Node $encoded
    Stop-Process -Id $p.Id -Force
    WaitOwnedTreeGone $tree 800
  } else { $null=StopOwnedTree $p $Node $encoded }
  $before=(Get-FileHash -LiteralPath $writerPath -Algorithm SHA256).Hash
  Start-Sleep -Milliseconds 200
  if ($before -ne (Get-FileHash -LiteralPath $writerPath -Algorithm SHA256).Hash) { throw 'Writer survived cleanup' }
} catch { $failure=$_.Exception.Message }
finally {
  # A failing counterfactual still restores only the exact captured identities.
  if (-not $tree.Count -and $p -and -not $p.HasExited) { $null=Owned $p $Node $encoded; $tree=@(ProcessTreeSnapshot $p) }
  foreach ($id in @($tree|Sort-Object parentPid -Descending)) {
    $live=Get-CimInstance Win32_Process -Filter "ProcessId=$($id.pid)"
    if ($live -and $live.CreationDate.ToUniversalTime().ToString('o') -eq $id.startTime) {
      if ($live.ExecutablePath -ne $id.executable -or $live.CommandLine -ne $id.commandLine) { throw 'Fixture cleanup identity drift' }
      [Diagnostics.Process]::GetProcessById($id.pid).Kill($true)
    }
  }
  if ($tree.Count) { WaitOwnedTreeGone $tree }
  Save 'regression.json' @{verdict=$(if ($failure) {'FAIL'} else {'PASS_OWNED_DESCENDANTS_STOP_BEFORE_CLEANUP'});counterfactual=[bool]$RestoreParentOnlyDefect;error=$failure;identities=$tree;cleanupVerified=$tree.Count -ge 2;fullDay137Acceptance=$false}
}
if ($failure) { throw $failure }
