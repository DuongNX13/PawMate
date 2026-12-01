param([ValidateSet('Fixture','Device')][string]$Mode='Fixture')
$ErrorActionPreference='Stop'
$r64Dir=$PSScriptRoot;$r64Entry=$PSCommandPath
$template="$r64Dir/Invoke-RemainingStressR63.ps1"
$pin='F077595C656CACD6562CBE930A31A404B1D1468A32D53BA21B6A6467946C2125'
if((Get-FileHash -LiteralPath $template).Hash -cne $pin){throw 'R63 lifecycle template drift'}
$r64Scenario='bd3819dcbc7337edd9431f3a45c6f15403a95e95139ba672a667799d7823ee3e'
$code=[IO.File]::ReadAllText($template).Replace("`r`n","`n").
 Replace('$entryR63=$PSCommandPath;$dirR63=$PSScriptRoot','$entryR63=$r64Entry;$dirR63=$r64Dir').
 Replace('$anchor="$PSScriptRoot/Invoke-RescueStressR62.ps1"','$anchor="$r64Dir/Invoke-RescueStressR62.ps1"').
 Replace('closure-20261118-r63-build','closure-20261118-r64-build').
 Replace("'closure-20261118-r63'","'closure-20261118-r64'").
 Replace('closure-20261118-r62-c1','closure-20261118-r63-c1').
 Replace("Replace('R61-c1','R62-c1')","Replace('R61-c1','R63-c1')").
 Replace('d122-r63-avd','d122-r64-avd').Replace("'d122-r63-'","'d122-r64-'").
 Replace('2c33fcddc8690f76806559b6e0476a08b8772d5005be2b53dbdcf418a8dfcca0','582736e69c216939ebf9bbc2ac4662146d12bab77cc2feea9bb1339b05b89fa7').
 Replace('$build.stressContract,$build.build_driver,$build.template,$build.source_copy','$build.stressContract,$build.fixture_part,$build.source_copy').
 Replace("@('Onboarding','VetMap','MyRequests')","@('Empty','Retry','Discovery')").
 Replace('RemainingStressR63Scenario.ps1','RequestRecoveryR64Scenario.ps1').
 Replace('$scenarioSha=(Get-FileHash -LiteralPath "$dirR63/RequestRecoveryR64Scenario.ps1").Hash.ToLowerInvariant()','$scenarioSha=$r64Scenario').
 Replace('Onboarding, Vet Map, My Requests; Android 320x568 OS font 2.0; offline QA','My Adoption Requests: empty, error retry and discovery via native touch; offline QA').
 Replace('Native three-family stress capture only','Native adoption collection recovery only')
if(-not $code.Contains('$scenarioSha=$r64Scenario') -or $code.Contains('d122-r63-avd')){throw 'R64 dispatch mismatch'}
& ([scriptblock]::Create($code)) -Mode $Mode
