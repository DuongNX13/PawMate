param([ValidateSet('Legacy','Candidate')][string]$Mode='Candidate')
$ErrorActionPreference='Stop'
. "$PSScriptRoot/PermissionControllerLocator.ps1"
. "$PSScriptRoot/PermissionDialogReadiness.ps1"
. "$PSScriptRoot/RepeatedPermissionDialog.ps1"
. "$PSScriptRoot/RepeatedPermissionTransition.ps1"
$base="$PSScriptRoot/../../../output-evidence/ui-v033-v034-runtime/day-122"
$failed="$base/closure-20261111-r42"
$pkg='com.pawmate.pawmate_mobile'
$receipt=Get-Content -Raw -LiteralPath "$failed/first-failure.json" | ConvertFrom-Json
if($receipt.message -cne 'Unexpected permission window 1 : UNRECOGNIZED_WINDOW_STATE'){throw 'R42 first failure mismatch'}
$raw=Get-Content -Raw -LiteralPath "$failed/system-permission-1-0.xml"
$observe=if($Mode -ceq 'Legacy'){ ${function:Get-Day122RepeatedPermissionDialog} } else { ${function:Get-Day122RepeatedPermissionObservation} }
$first=& $observe ([xml]$raw) $pkg 1
if($first.state -cne 'PENDING' -or $first.node){
 if($Mode -ceq 'Legacy' -and $first.state -ceq 'UNEXPECTED'){
  'RED: R42 opening controller rejected before its content existed';exit 1
 }
 'INVALID: opening controller did not return read-only pending';exit 2
}
$ready=Get-Content -Raw -LiteralPath "$base/closure-20261111-r39/system-permission-1-1.xml"
if((& $observe ([xml]$ready) $pkg 1).state -cne 'READY'){throw 'Read-only pending did not preserve active target selection'}
if((& $observe ([xml]$ready) $pkg 2).state -cne 'UNEXPECTED'){throw 'Wrong Deny resource became acceptable'}
foreach($unexpected in @(
 $raw.Replace('com.google.android.permissioncontroller',$pkg),
 $raw.Replace('][1052,1236]','][1052,1237]'),
 $raw.Replace('clickable="false"','clickable="true"'),
 $raw.Replace('bounds="[28,1236][1052,1236]" />','bounds="[28,1236][1052,1236]"><node class="android.widget.Button"/></node>')
)){
 if($unexpected -ceq $raw){throw 'Invalid fixture did not change source XML'}
 if((& $observe ([xml]$unexpected) $pkg 1).state -cne 'UNEXPECTED'){throw 'Invalid transition was accepted'}
}
'GREEN: actual empty Android controller is pending without a tap target; active and wrong-round targets and four invalid transitions verified'
