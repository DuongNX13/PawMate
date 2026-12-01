$ErrorActionPreference='Stop'
$out='D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/run-20261020-r1'
$file="$out/local-harness-validation.json"
if(Test-Path -LiteralPath $file){throw 'Immutable validation exists'}
foreach($f in Get-ChildItem 'scripts/qa/day122' -Filter '*.mjs'){
 & node --check $f.FullName
 if($LASTEXITCODE-ne 0){throw "Node syntax failed: $($f.Name)"}
}
foreach($f in Get-ChildItem 'scripts/qa/day122' -Filter '*.ps1'){
 $tokens=$null;$errors=$null
 [Management.Automation.Language.Parser]::ParseFile($f.FullName,[ref]$tokens,[ref]$errors)|Out-Null
 if($errors.Count-ne 0){throw "PowerShell parse failed: $($f.Name)"}
}
$start=Get-Date
& node --test scripts/qa/day122/validate.test.mjs scripts/qa/day122/runtime-result.test.mjs 1> "$out/local-harness-tests.stdout.log" 2> "$out/local-harness-tests.stderr.log"
$code=$LASTEXITCODE
$log=[IO.File]::ReadAllText("$out/local-harness-tests.stdout.log")
$valid=($code-eq 0 -and $log-match 'pass 21' -and $log-match 'fail 0')
[IO.File]::WriteAllText($file,(@{command=@('node','--test','scripts/qa/day122/validate.test.mjs','scripts/qa/day122/runtime-result.test.mjs');started_at=$start.ToString('o');ended_at=(Get-Date).ToString('o');exit_code=$code;expected_tests=21;oracle_matches=$valid;syntax='PASS';scope='Local validator/negative-fixture tests, not Android acceptance';decision=$(if($valid){'PASS'}else{'FAIL'})}|ConvertTo-Json),[Text.UTF8Encoding]::new($false))
if(-not $valid){throw 'Local harness failed'}
'Local harness 21/21 PASS; no native upgrade'
