param([ValidateSet('red','red-corrected','red-owner','red-owner-corrected','green','green-corrected','final','final-c1')][string]$Mode,[string]$EvidenceRoot)
$ErrorActionPreference='Stop'
$caseRoot="$EvidenceRoot/$Mode-cases";$null=[IO.Directory]::CreateDirectory($caseRoot)
function Save-Test($file,$value){[IO.File]::WriteAllText($file,($value|ConvertTo-Json -Depth 15),[Text.UTF8Encoding]::new($false))}
function Assert($condition,[string]$message){if(-not $condition){throw "ASSERT: $message"}}
$ps="$env:WINDIR/System32/WindowsPowerShell/v1.0/powershell.exe"
$script:children=@();$results=@()
function Spawn-Fixture($root) {
 $p=Microsoft.PowerShell.Management\Start-Process -FilePath $ps -ArgumentList @('-NoProfile','-NonInteractive','-Command','Start-Sleep -Seconds 45') -WindowStyle Hidden -PassThru -RedirectStandardOutput "$root/fixture.stdout.log" -RedirectStandardError "$root/fixture.stderr.log"
 $script:children+=@{process=$p;start=$p.StartTime.ToUniversalTime().ToString('o')};return $p
}
function Cleanup-Fixtures {
 foreach($child in $script:children) {
  $p=Get-Process -Id $child.process.Id -ErrorAction SilentlyContinue
  if($p) {
   Assert ($p.StartTime.ToUniversalTime().ToString('o') -eq $child.start) 'Fixture PID reused; no kill'
   $live=Get-CimInstance Win32_Process -Filter "ProcessId=$($p.Id)"
   Assert ($live.ParentProcessId -eq $PID -and [IO.Path]::GetFullPath($live.ExecutablePath) -eq [IO.Path]::GetFullPath($ps) -and $live.CommandLine -like '*Start-Sleep -Seconds 45*') 'Fixture identity mismatch; no kill'
   $p.Kill();Assert ($p.WaitForExit(2000)) 'Fixture did not stop'
  }
 }
}
function New-Case($name){$root="$caseRoot/$name";$null=[IO.Directory]::CreateDirectory($root);[IO.File]::WriteAllText("$root/config.ini",'SYNTHETIC_CONFIG');return $root}
if($Mode -like 'red*') {
 try {
  $root=New-Case 'old-dependency-failure'
  $old="$EvidenceRoot/rollback/DeviceCanary.ps1";$tokens=$null;$errors=$null
  $ast=[Management.Automation.Language.Parser]::ParseFile($old,[ref]$tokens,[ref]$errors);Assert ($errors.Count -eq 0) 'Pinned preimage syntax'
  $spawn=@($ast.FindAll({param($a)$a -is [Management.Automation.Language.AssignmentStatementAst] -and $a.Extent.Text -like '$process=Start-Process*'},$true));Assert ($spawn.Count -eq 1) 'Unique actual old spawn statement'
  $owner=@($ast.FindAll({param($a)$a -is [Management.Automation.Language.CommandAst] -and $a.Extent.Text -like "Save 'owner' *"},$true));Assert ($owner.Count -eq 1) 'Unique actual old owner statement'
  $actual=$spawn[0].Extent.Text+"`n"+$owner[0].Extent.Text
  [IO.File]::WriteAllText("$root/actual-old-statements.ps1",$actual)
  function Start-Process {param($FilePath,$ArgumentList,$WindowStyle,[switch]$PassThru,$RedirectStandardOutput,$RedirectStandardError) Spawn-Fixture $root}
  function Get-FileHash {
   if($Mode -eq 'red-owner-corrected'){return @{Hash='b347e5a89d6cb0f72f09d86e28f0afb19c4dabb923eb45da8ccd3e5dd7bd1d6a'}}
   if($Mode -ne 'red-owner'){throw [Management.Automation.CommandNotFoundException]::new("Get-FileHash unavailable (controlled historical lookup failure)")}
   return (Microsoft.PowerShell.Utility\Get-FileHash $config -Algorithm SHA256)
  }
  function Save($name,$value){Save-OldOwner $value}
  function Save-OldOwner($value){if($Mode -like 'red-owner*'){throw 'CONTROLLED_OWNER_WRITE_FAILURE'};[IO.File]::WriteAllText("$root/owner.json",($value|ConvertTo-Json))}
  $out=$root;$config="$root/config.ini";$exe=$ps;$serial='FIXTURE';$arguments=@('not-dispatched')
  $failure=$null;try{& ([scriptblock]::Create($actual))}catch{$failure=$_}
  if($failure){Save-Test "$root/primary-error.json" @{message=$failure.Exception.Message;exception_type=$failure.Exception.GetType().FullName;script_stack=$failure.ScriptStackTrace;position=$failure.InvocationInfo.PositionMessage}}
  if($Mode -like 'red-owner*'){Assert ($failure.Exception.Message -eq 'CONTROLLED_OWNER_WRITE_FAILURE') 'Expected controlled write failure'}
  else {Assert ($failure.Exception -is [Management.Automation.CommandNotFoundException]) 'Expected controlled lookup error not syntax failure'}
  $orphan=@($script:children|Where-Object {-not $_.process.HasExited}).Count
  Save-Test "$root/observation.json" @{expected_no_spawn=$true;actual_spawned=$script:children.Count;active_without_owner=$orphan;owner_exists=[IO.File]::Exists("$root/owner.json");error=$failure.Exception.Message;script_stack=$failure.ScriptStackTrace}
  if($Mode -like 'red-owner*'){Assert ($orphan -eq 0) 'Owner write failure must clean owned process; actual old code leaves it alive'}
  else {Assert ($script:children.Count -eq 0) 'Dependency failure must happen before spawn; actual old code leaves process without owner'}
 } finally {Cleanup-Fixtures;Save-Test "$caseRoot/cleanup.json" @{at=(Get-Date).ToUniversalTime().ToString('o');decision='PASS';fixture_pids=@($script:children|ForEach-Object{$_.process.Id});all_absent=@($script:children|Where-Object{Get-Process -Id $_.process.Id -ErrorAction SilentlyContinue}).Count -eq 0}}
 exit 0
}
. "$PSScriptRoot/DeviceBootstrap.ps1"
$argsFixture=@('-NoProfile','-NonInteractive','-Command','Start-Sleep -Seconds 45')
$rollback={param($process,$plan)
 $script:children+=@{process=$process;start=$process.StartTime.ToUniversalTime().ToString('o')}
 $owner=Get-Day122BootstrapIdentity $process $plan
 $process.Kill();if(-not $process.WaitForExit(2000)){throw 'Owned fixture stop deadline'}
 if(Get-Process -Id $owner.pid -ErrorAction SilentlyContinue){throw 'Owned fixture remains'}
 return @{decision='PASS';owner=$owner;owned_pid_absent=$true;scope='LOCAL_FIXTURE_ONLY'}
}
function Run-Case($name,[scriptblock]$test) {
 $root=New-Case $name;$script:rootCurrent=$root
 try {& $test $root;$script:results+=@{id=$name;verdict='PASS'}}
 catch {$script:results+=@{id=$name;verdict='FAIL';error=$_.Exception.Message};throw}
}
$script:results=@()
try {
 Run-Case 'dependency-fails-before-spawn' {param($root)
  $failed=$false
  try{Start-Day122OwnedProcess -EvidenceRoot $root -Executable $ps -Arguments $argsFixture -Config "$root/config.ini" -Serial FIXTURE -Rollback $rollback -BeforeSpawn {throw [Management.Automation.CommandNotFoundException]::new('Get-FileHash unavailable (controlled historical lookup failure)')}}catch{$failed=$true}
  Assert $failed 'Dependency must fail';$f=Get-Content "$root/bootstrap-failure.json" -Raw|ConvertFrom-Json
  Assert (-not $f.spawned -and -not [IO.File]::Exists("$root/bootstrap-intent.json")) 'No intent/spawn after dependency failure'
  Assert ($f.primary.script_stack -and $f.primary.fully_qualified_error_id -and $f.primary.position) 'Full ErrorRecord fields retained'
 }
 Run-Case 'missing-config-before-spawn' {param($root)
  try{Start-Day122OwnedProcess -EvidenceRoot $root -Executable $ps -Arguments $argsFixture -Config "$root/missing.ini" -Serial FIXTURE -Rollback $rollback;throw 'Unexpected success'}catch{Assert (-not [IO.File]::Exists("$root/bootstrap-intent.json")) 'Missing config must stop before spawn'}
 }
 Run-Case 'missing-executable-before-spawn' {param($root)
  try{Start-Day122OwnedProcess -EvidenceRoot $root -Executable "$root/missing.exe" -Arguments $argsFixture -Config "$root/config.ini" -Serial FIXTURE -Rollback $rollback;throw 'Unexpected success'}catch{Assert (-not [IO.File]::Exists("$root/bootstrap-intent.json")) 'Missing executable must stop before spawn'}
 }
 Run-Case 'successful-owner-and-exact-cleanup' {param($root)
  $owner=Start-Day122OwnedProcess -EvidenceRoot $root -Executable $ps -Arguments $argsFixture -Config "$root/config.ini" -Serial FIXTURE -Rollback $rollback
  $p=Get-Process -Id $owner.pid;$script:children+=@{process=$p;start=$owner.start_time}
  Assert ([IO.File]::Exists("$root/owner.json")) 'Owner must exist';Assert ($owner.config_hash -eq (Get-Day122ConfigHash "$root/config.ini")) 'Hash before spawn'
  $plan=Get-Content "$root/bootstrap-intent.json" -Raw|ConvertFrom-Json;$proof=& $rollback $p $plan;Save-Test "$root/cleanup.json" $proof
  Assert ($proof.decision -eq 'PASS') 'Exact fixture cleanup proof'
 }
 Run-Case 'owner-write-failure-still-cleans' {param($root)
  $failed=$false
  try{Start-Day122OwnedProcess -EvidenceRoot $root -Executable $ps -Arguments $argsFixture -Config "$root/config.ini" -Serial FIXTURE -Rollback $rollback -WriteOwner {param($owner,$root) throw 'CONTROLLED_OWNER_WRITE_FAILURE'}}catch{$failed=$_.Exception.Message -eq 'CONTROLLED_OWNER_WRITE_FAILURE'}
  $f=Get-Content "$root/bootstrap-failure.json" -Raw|ConvertFrom-Json
  Assert ($failed -and $f.spawned -and $f.cleanup.decision -eq 'PASS' -and $f.cleanup.owned_pid_absent) 'Primary retained and owned child absent without owner file'
  Assert (-not [IO.File]::Exists("$root/owner.json")) 'No fake owner receipt'
 }
 Run-Case 'incomplete-owner-write-rejected' {param($root)
  $failed=$false
  try{Start-Day122OwnedProcess -EvidenceRoot $root -Executable $ps -Arguments $argsFixture -Config "$root/config.ini" -Serial FIXTURE -Rollback $rollback -WriteOwner {param($owner,$root)[IO.File]::WriteAllText("$root/owner.json",'{}')}}catch{$failed=$true}
  $f=Get-Content "$root/bootstrap-failure.json" -Raw|ConvertFrom-Json
  Assert ($failed -and $f.cleanup.decision -eq 'PASS' -and $f.primary.message -eq 'Owner receipt readback mismatch') 'No false success from incomplete owner receipt'
 }
 Run-Case 'adb-wrapper-exit-code-oracle' {param($root)
  $output=Invoke-Day122BootstrapAdb $ps '-NoProfile -NonInteractive -Command [Console]::Error.WriteLine(''EXPECTED_STDERR'');exit 0'
  $failed=$false;try{Invoke-Day122BootstrapAdb $ps '-NoProfile -NonInteractive -Command exit 7'}catch{$failed=$_.Exception.Message -match 'exit 7'}
  Assert $failed 'Nonzero exit must fail, stderr alone with exit0 must not'
 }
 Run-Case 'existing-receipt-no-overwrite' {param($root)
  [IO.File]::WriteAllText("$root/owner.json",'KEEP_ME');$failed=$false
  try{Start-Day122OwnedProcess -EvidenceRoot $root -Executable $ps -Arguments $argsFixture -Config "$root/config.ini" -Serial FIXTURE -Rollback $rollback}catch{$failed=$true}
  Assert ($failed -and [IO.File]::ReadAllText("$root/owner.json") -eq 'KEEP_ME' -and -not [IO.File]::Exists("$root/bootstrap-intent.json")) 'No spawn/overwrite on receipt collision'
 }
 Run-Case 'cleanup-failure-not-hidden' {param($root)
  $script:pending=$null;$failed=$false
  try{Start-Day122OwnedProcess -EvidenceRoot $root -Executable $ps -Arguments $argsFixture -Config "$root/config.ini" -Serial FIXTURE -Rollback {param($p,$plan)$script:pending=@{process=$p;plan=$plan};throw 'CONTROLLED_CLEANUP_FAILURE'} -WriteOwner {throw 'PRIMARY_WRITE_FAILURE'}}catch{$failed=$_.Exception.Message -eq 'PRIMARY_WRITE_FAILURE'}
  try{$f=Get-Content "$root/bootstrap-failure.json" -Raw|ConvertFrom-Json;Assert ($failed -and $f.cleanup.decision -eq 'INCOMPLETE' -and $f.cleanup.message -eq 'CONTROLLED_CLEANUP_FAILURE') 'Cannot turn failed cleanup into PASS'}
  finally{if($script:pending){$proof=& $rollback $script:pending.process $script:pending.plan;Save-Test "$root/test-owned-final-cleanup.json" $proof}}
 }
 Run-Case 'identity-mismatch-no-kill' {param($root)
  $owner=Start-Day122OwnedProcess -EvidenceRoot $root -Executable $ps -Arguments $argsFixture -Config "$root/config.ini" -Serial FIXTURE -Rollback $rollback
  $p=Get-Process -Id $owner.pid;$script:children+=@{process=$p;start=$owner.start_time};$plan=Get-Content "$root/bootstrap-intent.json" -Raw|ConvertFrom-Json
  $bad=@{parent_pid=-1;executable=$plan.executable;args=$plan.args};$refused=$false
  try{Get-Day122BootstrapIdentity $p $bad}catch{$refused=$true}
  Assert ($refused -and -not $p.HasExited) 'Wrong identity cannot stop fixture'
  Save-Test "$root/cleanup.json" (& $rollback $p $plan)
 }
 Save-Test "$caseRoot/results.json" @{decision='PASS_LOCAL_BOOTSTRAP_ONLY';cases=$script:results;count=$script:results.Count;android_boots=0;builds=0}
} finally {Cleanup-Fixtures;Save-Test "$caseRoot/final-cleanup.json" @{decision='PASS';tracked_fixture_pids=@($script:children|ForEach-Object{$_.process.Id});all_absent=@($script:children|Where-Object{Get-Process -Id $_.process.Id -ErrorAction SilentlyContinue}).Count -eq 0}}
Write-Output "LOCAL_BOOTSTRAP_PASS_$($script:results.Count)"
