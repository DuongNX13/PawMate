param([ValidateSet('Legacy','Fixture','Device')][string]$Mode='Fixture')
$ErrorActionPreference='Stop'
$r66Dir=$PSScriptRoot;$r66Entry=$PSCommandPath
$r66Legacy=$Mode -ceq 'Legacy'
$entry="$r66Dir/Invoke-LastStressR65.ps1";$oldOverlay="$r66Dir/LastStressR65Overlay.ps1"
foreach($p in @{
 $entry='925859151B5C2207F21219E6618A4FD565AE9045793535B23CAB40CAFB9B0051'
 $oldOverlay='59A1D4BC05507F2B9AE6CC1E01BA582CB407220C4F993257E76DE3A89A4A80D1'
}.GetEnumerator()){
 if((Get-FileHash -LiteralPath $p.Key).Hash -cne $p.Value){throw 'R65 source drift'}
}
$r66Overlay=[IO.File]::ReadAllText($oldOverlay).Replace('d122-r65-','d122-r66-').
 Replace('R65Seek $initial $sample','R66SeekName $initial $sample').
 Replace("FindR63 `$inputView.tree 'TÊN THÚ CƯNG, bắt buộc' 'android.widget.EditText'",'R66FocusedEdit $inputView').
 Replace("FindR63 `$typed.tree 'TÊN THÚ CƯNG, bắt buộc' 'android.widget.EditText'",'R66FocusedEdit $typed').
 Replace("R65Seek `$closed `$sample 'GIỐNG' 'breed' 'android.widget.EditText'","R66RemainingForm `$closed `$sample").
 Replace("R65Seek `$breed.view `$sample 'TUỔI (NĂM)' 'age' 'android.widget.EditText'",'$breed').
 Replace('$s.area[3]-$b[3] -ge 44 -and $b[3]-$b[1] -ge 300','(R66FullPanel $s.area $b)').
 Replace('$s.area[3]-$b[3] -lt 44 -or -not (InsideStress $b $s.area 0)','-not (R66FullPanel $s.area $b)')
if((([regex]::Matches($r66Overlay,'R66FocusedEdit')).Count -ne 2) -or ($r66Overlay -notmatch 'R66SeekName \$initial') -or (([regex]::Matches($r66Overlay,'R66FullPanel')).Count -ne 2)){throw 'R66 correction boundaries drift'}
$r66Overlay+="`n"+[IO.File]::ReadAllText("$r66Dir/LastStressR66Oracle.ps1")
$code=[IO.File]::ReadAllText($entry).
 Replace('$r65Dir=$PSScriptRoot;$r65Entry=$PSCommandPath','$r65Dir=$r66Dir;$r65Entry=$r66Entry').
 Replace('-LiteralPath $p.Key','-LiteralPath $p.Key').
 Replace('[IO.File]::ReadAllText($overlay)','$r66Overlay').
 Replace("'closure-20261118-r65'","'closure-20261118-r66'").
 Replace("'closure-20261118-r64'","'closure-20261118-r65'").
 Replace('d122-r65-avd','d122-r66-avd').Replace("'d122-r65-'","'d122-r66-'").
 Replace("'D122_R65'","'D122_R66'").
 Replace("Replace('R61-c1','R64')","Replace('R61-c1','R65')").
 Replace('10992c13efe7a6f09c8e3ca4fd529f3bdfb8251542513ce45963ba3172685f66','6e140f52704d38a1236833472782b542c22696bc2000817dbdf6efc4a9aefd87')
# The prior run used a terminal receipt despite two case failures; the
# boot ownership/restore decision is independently PASS and is hash pinned.
& ([scriptblock]::Create($code)) -Mode $Mode
