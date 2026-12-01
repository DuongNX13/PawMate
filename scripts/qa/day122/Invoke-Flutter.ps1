param([Parameter(Mandatory=$true)][ValidatePattern('^[a-z0-9-]+$')][string]$Name,[Parameter(Mandatory=$true)][string[]]$CommandArgs)
$ErrorActionPreference='Stop'
$out='D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/run-20261020-r1'
foreach($ext in @('stdout.log','stderr.log','result.json')){if(Test-Path -LiteralPath "$out/$Name.$ext"){throw 'Immutable receipt exists'}}
$env:D122_CAPTURE_DIR="$out/$Name-captures"
$qaInputs=@()
foreach($file in @('integration_test/day122_android_native_canary_test.dart','integration_test/day122_android_responsive_test.dart','integration_test/day122_android_stress_test.dart','test_driver/day122_driver.dart')){
 $source="D:/mp/PawMate/mobile/$file"
 if(Test-Path -LiteralPath $source){
  $saved="$out/$Name-build-inputs/$file"
  New-Item -ItemType Directory -Path (Split-Path $saved) -Force|Out-Null
  Copy-Item -LiteralPath $source -Destination $saved
  $qaInputs+=@{path=$file;sha256=(Get-FileHash -LiteralPath $source -Algorithm SHA256).Hash.ToLower();bytes=(Get-Item -LiteralPath $source).Length}
 }
}
$started=Get-Date
Push-Location 'D:/mp/PawMate/mobile'
try {& D:/flutter/bin/flutter.bat @CommandArgs 1> "$out/$Name.stdout.log" 2> "$out/$Name.stderr.log";$code=$LASTEXITCODE} finally {Pop-Location}
$r=@{name=$Name;command=@('D:/flutter/bin/flutter.bat')+$CommandArgs;cwd='D:/mp/PawMate/mobile';started_at=$started.ToString('o');finished_at=(Get-Date).ToString('o');exit_code=$code}
if($CommandArgs[0] -eq 'drive'){
 $apk='D:/mp/PawMate/mobile/build/app/outputs/flutter-apk/app-debug.apk'
 $saved="$out/$Name-qa.apk";Copy-Item -LiteralPath $apk -Destination $saved
 $r.apk=@{path=$saved;sha256=(Get-FileHash -LiteralPath $saved -Algorithm SHA256).Hash.ToLower();bytes=(Get-Item -LiteralPath $saved).Length}
 $r.qa_inputs=$qaInputs
}
[IO.File]::WriteAllText("$out/$Name.result.json",($r|ConvertTo-Json -Depth 8),[Text.UTF8Encoding]::new($false))
$r|ConvertTo-Json -Depth 8
exit $code
