param([ValidateSet('red','red-corrected','green','green-corrected','final')][string]$Mode,[string]$EvidenceRoot,[string]$NodePath)
$ErrorActionPreference='Stop'
$repo=(Resolve-Path "$PSScriptRoot/../../..").Path
$out=$EvidenceRoot
$utf8=[Text.UTF8Encoding]::new($false)
function Save($name,$value) {
 $file="$out/$name.json"
 if(Test-Path -LiteralPath $file){throw "Immutable $file"}
 [IO.File]::WriteAllText($file,($value|ConvertTo-Json -Depth 12),$utf8)
}
$fixture="$PSScriptRoot/command-monitor-fixture.mjs"
if($Mode -in @('red','red-corrected')) {
 # Invoke the actual pinned old function, not a reimplementation of its bug.
 $tokens=$null;$errors=$null
 $ast=[Management.Automation.Language.Parser]::ParseFile("$out/rollback/Invoke-R9Canary.ps1",[ref]$tokens,[ref]$errors)
 if($errors.Count){throw 'Preimage parse failed'}
 $function=$ast.Find({param($a) $a -is [Management.Automation.Language.FunctionDefinitionAst] -and $a.Name -eq 'Run'},$true)
 if(-not $function){throw 'Pinned Run missing'}
 Invoke-Expression $function.Extent.Text
 $watch=[Diagnostics.Stopwatch]::StartNew()
 if($Mode -eq 'red') {Run 'legacy-inherited' $NodePath @("`"$fixture`"",'inherit',"`"$out/red-child.json`"")}
 else {Run 'legacy-inherited-c1' (Get-Command powershell.exe).Source @('-NoProfile','-NonInteractive','-File',"`"$PSScriptRoot/command-monitor-fixture.ps1`"",'-Mode','parent','-Receipt',"`"$out/red-c1-child.json`"")}
 $elapsed=$watch.ElapsedMilliseconds
 Save "$Mode-oracle" @{scope='SYNTHETIC_NOT_R9_DEVICE';elapsed_ms=$elapsed;expected_upper_ms=1500;root_exit=0;pipe_outlives_root=$elapsed -gt 3000}
 if($elapsed -ge 1500){Write-Output 'RED: exited root still waits for inherited pipe EOF';exit 1}
 throw 'Regression did not reproduce'
}
. "$PSScriptRoot/CommandMonitor.ps1"
$cases=@()
$label=switch($Mode){'green-corrected'{'green-c1'};'final'{'final'};default{'green'}}
foreach($modeName in @('zero','seven','inherit','redirect','hold')) {
 $prefix="$out/$label-$modeName"
 $arguments="`"$fixture`" $modeName `"$out/green-child.json`""
 $deadline=if($modeName -eq 'hold'){500}else{5000}
 $watch=[Diagnostics.Stopwatch]::StartNew()
 $exe=$NodePath
 if($modeName -in @('inherit','redirect')) {
  $exe=(Get-Command powershell.exe).Source
  $arguments="-NoProfile -NonInteractive -File `"$PSScriptRoot/command-monitor-fixture.ps1`" -Mode parent -Receipt `"$out/$label-$modeName-child.json`""
  if($modeName -eq 'redirect'){$arguments+=' -RedirectChild'}
 }
 $result=Invoke-Day122BoundedCommand -FilePath $exe -Arguments $arguments -WorkingDirectory $repo -OutputPrefix $prefix -ProcessTimeoutMs $deadline -DrainTimeoutMs 300
 $elapsed=$watch.ElapsedMilliseconds
 switch($modeName) {
  'zero' {if($result.classification -ne 'PASS' -or $result.exit_code -ne 0){throw 'Exit zero rejected'}}
  'seven' {if($result.classification -ne 'COMMAND_FAILED' -or $result.exit_code -ne 7){throw 'Exit seven falsely passed'}}
  'inherit' {if($result.classification -ne 'PIPE_DRAIN_DEADLINE' -or $result.exit_code -ne 0 -or $elapsed -ge 2500){throw 'Inherited EOF not bounded'}}
  # The first retained device-shaped fixture proves redirect alone does not close the parent pipe.
  'redirect' {if($result.classification -ne 'PIPE_DRAIN_DEADLINE' -or $result.exit_code -ne 0 -or $elapsed -ge 2500){throw 'Redirected descendant EOF not bounded'}}
  'hold' {if($result.classification -ne 'PROCESS_DEADLINE' -or -not $result.owned_root_stopped -or $elapsed -ge 2500){throw 'Root deadline not bounded'}}
 }
 if(-not $result.capture_flushed -or $result.failure){throw 'Capture not frozen cleanly'}
 if(-not (Get-Content -LiteralPath "$prefix.stdout.log" -Raw).Length){throw 'Partial stdout lost'}
 if($modeName -in @('zero','seven')){if((Get-Content -LiteralPath "$prefix.stderr.log" -Raw) -notmatch 'STDERR_RETAINED'){throw 'stderr lost'}}
 $cases+=@{case=$modeName;elapsed_ms=$elapsed;classification=$result.classification;exit_code=$result.exit_code}
}
# Fixture descendant is bounded itself; do not kill it by PID or kill a process tree.
foreach($childCase in @('inherit','redirect')) {
 $childFile="$out/$label-$childCase-child.json"
 $wait=[Diagnostics.Stopwatch]::StartNew()
 while(-not (Test-Path -LiteralPath "$childFile.done") -and $wait.ElapsedMilliseconds -lt 6000){Start-Sleep -Milliseconds 50}
 if(-not (Test-Path -LiteralPath "$childFile.done")){throw 'Fixture child did not finish'}
 $owner=Get-Content -LiteralPath $childFile -Raw|ConvertFrom-Json
 $wait.Restart()
 while((Get-Process -Id $owner.pid -ErrorAction SilentlyContinue) -and $wait.ElapsedMilliseconds -lt 2000){Start-Sleep -Milliseconds 25}
 if(Get-Process -Id $owner.pid -ErrorAction SilentlyContinue){throw 'Fixture descendant remains'}
}
Save "$label-oracle" @{scope='LOCAL_PROCESS_ONLY';cases=$cases;fixture_descendant_absent=$true;native_dispatched=$false}
if($Mode -eq 'final') {
 $rejected=$false
 try {Invoke-Day122BoundedCommand -FilePath $NodePath -Arguments "`"$fixture`" zero" -WorkingDirectory $repo -OutputPrefix "$out/final-zero"|Out-Null}
 catch {if($_.Exception.Message -match 'must be fresh'){$rejected=$true}else{throw}}
 if(-not $rejected){throw 'Immutable artifacts overwritten'}
 Save 'immutable-artifacts-test' @{existing_prefix_rejected=$true;new_process_dispatched=$false}
}
Write-Output 'GREEN: bounded root/EOF, exact exit codes, partial stdout/stderr retained, fixture cleanup proved'
