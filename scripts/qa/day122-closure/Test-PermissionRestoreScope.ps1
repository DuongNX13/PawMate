param([ValidateSet('Legacy','Candidate')][string]$Mode='Candidate')
$ErrorActionPreference='Stop'
. "$PSScriptRoot/PermissionRestoreReadiness.ps1"
. "$PSScriptRoot/PermissionRestoreTransient.ps1"
. "$PSScriptRoot/PermissionRestoreSample.ps1"
$r40="$PSScriptRoot/../../../output-evidence/ui-v033-v034-runtime/day-122/closure-20261111-r40"
$failed=Get-Content -LiteralPath "$r40/runtime-result.json" -Raw | ConvertFrom-Json
if(-not ($failed.cleanup_errors -match "^Settings rollback: The term 'ReadRestoreState' is not recognized")){
 throw 'R40 restore-scope failure not in replay fixture'
}
$script:reads=0;$script:clock=0
$before=Get-Content -LiteralPath "$r40/device-before.json" -Raw | ConvertFrom-Json -AsHashtable
& {
function ReadRestoreState([int]$remaining) {
 if($remaining -le 0){throw 'No read budget'}
 $script:reads++;$script:clock+=100
 if($script:reads -eq 1){throw 'ADB command timeout'}
 return $before
}
if($Mode -eq 'Legacy') {
 $reader=New-Day122ReadOnlyRestoreSampler ({param($remaining) ReadRestoreState $remaining}.GetNewClosure())
 try { $null=& $reader 2000 } catch {
  if($_.Exception.Message -like "The term 'ReadRestoreState' is not recognized*"){
   'RED: script-local reader inaccessible after module closure (R40 defect reproduced)';exit 1
  }
  throw
 }
 'INVALID: counterfactual did not reproduce the R40 closure scope failure';exit 2
}
$result=Wait-Day122PermissionRestore $before {
 param($remaining)
 Invoke-Day122ReadOnlyRestoreSample {param($ms) ReadRestoreState $ms} $remaining
} {$script:clock} {param($ms) $script:clock+=$ms}
if(-not $result.restored -or $result.samples.Count -ne 3 -or $result.samples[0].state.observation_error -cne 'ADB_READ_TIMEOUT' -or $result.consecutive_matches -ne 2){
 throw 'Script-scope reader/timeout/two-matching-samples contract failed'
}
try {
 $null=Invoke-Day122ReadOnlyRestoreSample {throw 'NON_TRANSIENT'} 2000
 throw 'Unexpected success for non-transient failure'
} catch {if($_.Exception.Message -cne 'NON_TRANSIENT'){throw}}
'GREEN: script-local reader works; timeout did not count; two complete readings and non-transient propagation verified'
}
