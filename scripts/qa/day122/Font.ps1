param([ValidateSet('Large','Restore')][string]$Phase)
$ErrorActionPreference='Stop'
$out='D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/run-20261020-r1'
$adb='C:/Users/duongnx/AppData/Local/Android/Sdk/platform-tools/adb.exe'
$file="$out/font-$Phase.json"
if(Test-Path -LiteralPath $file){throw 'Immutable receipt exists'}
$before=(& $adb -s emulator-5556 shell settings get system font_scale).Trim()
if($LASTEXITCODE-ne 0){throw 'Cannot read font state'}
if($Phase-eq 'Large'){$target='2.0'}else{$target=(Get-Content "$out/font-Large.json" -Raw|ConvertFrom-Json).before}
if($target-eq 'null'){
 & $adb -s emulator-5556 shell settings delete system font_scale | Out-Null
}else{
 if($target-notmatch '^\d+(\.\d+)?$'){throw 'Unexpected font target'}
 & $adb -s emulator-5556 shell settings put system font_scale $target
}
if($LASTEXITCODE-ne 0){throw 'Font mutation failed'}
$after=(& $adb -s emulator-5556 shell settings get system font_scale).Trim()
if($LASTEXITCODE-ne 0 -or $after-ne $target){throw 'Font readback mismatch'}
[IO.File]::WriteAllText($file,(@{phase=$Phase;before=$before;target=$target;after=$after;at=(Get-Date).ToString('o');decision='PASS'}|ConvertTo-Json),[Text.UTF8Encoding]::new($false))
Write-Output "Font $Phase readback verified"
