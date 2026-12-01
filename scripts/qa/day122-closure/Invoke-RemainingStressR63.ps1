param([ValidateSet('Fixture','Device')][string]$Mode='Fixture')
$ErrorActionPreference='Stop'
$anchor="$PSScriptRoot/Invoke-RescueStressR62.ps1"
$entryR63=$PSCommandPath;$dirR63=$PSScriptRoot
$anchorSha='dcba12b52cbe94d4b48d05a9e3aafd31ba81a2e79ef3614d3ee6c80628fd7728'
if((Get-FileHash -LiteralPath $anchor).Hash.ToLowerInvariant() -cne $anchorSha){throw 'Device lifecycle drift'}
$recipe=[IO.File]::ReadAllText($anchor).Replace("`r`n","`n")
$start=$recipe.IndexOf('$scenario=@'+"'`n")
$end=$recipe.IndexOf("`n'@`n"+'$effective=', $start)
if($start -lt 0 -or $end -le $start){throw 'Cannot delimit approved lifecycle'}
$recipe=$recipe.Substring(0,$start)+@'
$scenario=(PinText 'RemainingStressR63Scenario.ps1' $scenarioSha)+"`nTestR63`n"+'if($Mode -eq ''Fixture''){return}'
'@+$recipe.Substring($end+3)
$recipe=$recipe.Replace('$qaDir=$PSScriptRoot;$entryPath=$PSCommandPath','$qaDir=$dirR63;$entryPath=$entryR63').
 Replace('closure-20261118-r62-build','closure-20261118-r63-build').
 Replace("Replace('closure-20261118-r59-c1','closure-20261118-r62')","Replace('closure-20261118-r59-c1','closure-20261118-r63')").
 Replace('closure-20261118-r61-c1','closure-20261118-r62-c1').Replace('R61-c1','R62-c1').
 Replace('d122-r62-avd','d122-r63-avd').Replace("'d122-r62-'","'d122-r63-'").
 Replace('02181d1093ca059f0df4c718dd53ff19836a374f9cd1d78201b5c0791faa025f','2c33fcddc8690f76806559b6e0476a08b8772d5005be2b53dbdcf418a8dfcca0').
 Replace('$build.stressContract,$build.fixture_part,$build.source_copy','$build.stressContract,$build.build_driver,$build.template,$build.source_copy').
 Replace("@('RescueExpanded','RescueSelected')","@('Onboarding','VetMap','MyRequests')").
 Replace("Replace('`$complete -ne 3','`$complete -ne 2')","Replace('`$complete -ne 3','`$complete -ne 3')").
 Replace('Rescue Expanded and Selected, Android 320x568 system font 2.0, offline synthetic fixtures','Onboarding, Vet Map, My Requests; Android 320x568 OS font 2.0; offline QA').
 Replace('Native Rescue stress capture only','Native three-family stress capture only').
 Replace("Replace('DiscussionContinuityOracle.ps1','RescueStressR62Oracle.ps1')","Replace('DiscussionContinuityOracle.ps1','RemainingStressR63Scenario.ps1')")
$scenarioSha=(Get-FileHash -LiteralPath "$dirR63/RemainingStressR63Scenario.ps1").Hash.ToLowerInvariant()
if($recipe.Contains("@('RescueExpanded','RescueSelected')") -or -not $recipe.Contains("@('Onboarding','VetMap','MyRequests')")){throw 'R63 scope mismatch'}
& ([scriptblock]::Create($recipe)) -Mode $Mode
