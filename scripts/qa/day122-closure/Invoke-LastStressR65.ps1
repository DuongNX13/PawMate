param([ValidateSet('Legacy','Fixture','Device')][string]$Mode='Fixture')
$ErrorActionPreference='Stop'
$r65Dir=$PSScriptRoot;$r65Entry=$PSCommandPath
$r65Root=(Resolve-Path -LiteralPath "$r65Dir/../../..").Path
$r65Legacy=$Mode -ceq 'Legacy'
$template="$r65Dir/Invoke-RemainingStressR63.ps1"
$scenario="$r65Dir/RemainingStressR63Scenario.ps1"
$overlay="$r65Dir/LastStressR65Overlay.ps1"
foreach($p in @{
 $template='F077595C656CACD6562CBE930A31A404B1D1468A32D53BA21B6A6467946C2125'
 $scenario='A9A3B524AE680CD5644E556DE8457EC34BB6A4F62F361526083B57D6C455B5A7'
}.GetEnumerator()){
 if((Get-FileHash -LiteralPath $p.Key).Hash -cne $p.Value){throw 'R63 lifecycle or scenario drift'}
}
$code=[IO.File]::ReadAllText($template).Replace("`r`n","`n").
 Replace('$entryR63=$PSCommandPath;$dirR63=$PSScriptRoot','$entryR63=$r65Entry;$dirR63=$r65Dir').
 Replace('$anchor="$PSScriptRoot/Invoke-RescueStressR62.ps1"','$anchor="$r65Dir/Invoke-RescueStressR62.ps1"').
 Replace("'closure-20261118-r63'","'closure-20261118-r65'").
 Replace('closure-20261118-r62-c1','closure-20261118-r64').
 Replace("Replace('R61-c1','R62-c1')","Replace('R61-c1','R64')").
 Replace('d122-r63-avd','d122-r65-avd').Replace("'d122-r63-'","'d122-r65-'").
 Replace('2c33fcddc8690f76806559b6e0476a08b8772d5005be2b53dbdcf418a8dfcca0','10992c13efe7a6f09c8e3ca4fd529f3bdfb8251542513ce45963ba3172685f66').
 Replace("@('Onboarding','VetMap','MyRequests')","@('Onboarding','VetMap')").
 Replace('Onboarding, Vet Map, My Requests; Android 320x568 OS font 2.0; offline QA','Last stress: Onboarding + Vet Map; reuse pinned R63 APK, native touch, offline').
 Replace('Native three-family stress capture only','Native Onboarding/Vet stress capture only')
$old="(PinText 'RemainingStressR63Scenario.ps1' "+'$scenarioSha)'
$r65Effective=(
 [IO.File]::ReadAllText($scenario).Replace('D122_R63','D122_R65')+"`n"+
 [IO.File]::ReadAllText($overlay)
).Replace("`r`n","`n")
if(-not $code.Contains($old)){throw 'R65 scenario boundary missing'}
$code=$code.Replace($old,'$r65Effective').Replace(
 '$scenarioSha=(Get-FileHash -LiteralPath "$dirR63/RemainingStressR63Scenario.ps1").Hash.ToLowerInvariant()',
 '$scenarioSha=[Convert]::ToHexString([Security.Cryptography.SHA256]::HashData([Text.Encoding]::UTF8.GetBytes($r65Effective))).ToLowerInvariant()')
# The pinned lifecycle already requires the prior terminal receipt, untouched
# AVD and protected source. Confirm the new case count before execution.
$countOld=@'
Replace('`$complete -ne 3','`$complete -ne 3')
'@
$countNew=@'
Replace('`$complete -ne 3','`$complete -ne 2')
'@
if(-not $code.Contains($countOld)){throw 'Immutable success-count marker missing'}
$code=$code.Replace($countOld,$countNew)
if($code.Contains("@('Onboarding','VetMap','MyRequests')") -or $code.Contains('d122-r63-avd')){throw 'R65 dispatch scope mismatch'}
$dispatch=if($Mode -ceq 'Device'){'Device'}else{'Fixture'}
& ([scriptblock]::Create($code)) -Mode $dispatch
