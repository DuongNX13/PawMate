param([string]$RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path)
$ErrorActionPreference = 'Stop'
$out = Join-Path $RepoRoot 'output-evidence\ui-v033-v034-runtime\day-102\windows'
function Hash([string]$Path) { (Get-FileHash -LiteralPath $Path -Algorithm SHA256).Hash.ToLowerInvariant() }
$commands = @('final-coverage','analyze-final','integration-updated','golden-update','android-build') | ForEach-Object {
  $r = Get-Content "$out\$_.result.json" -Raw | ConvertFrom-Json
  [ordered]@{name=$_;arguments=$r.arguments;exit_code=$r.exit_code;started_at=$r.started_at;finished_at=$r.finished_at;stdout_sha256=(Hash "$out\$_.stdout.log");stderr_sha256=(Hash "$out\$_.stderr.log")}
}
$red = @('focused-red','review-gate-counterfactual-red') | ForEach-Object {
  $r = Get-Content "$out\$_.result.json" -Raw | ConvertFrom-Json
  [ordered]@{name=$_;exit_code=$r.exit_code;stdout_sha256=(Hash "$out\$_.stdout.log")}
}
$protected = @(Get-Content "$out\protected-before.json" -Raw | ConvertFrom-Json | ForEach-Object {
  $actual = Hash $_.Path
  [ordered]@{path=$_.Path;before=$_.Hash.ToLowerInvariant();after=$actual;match=$actual -eq $_.Hash.ToLowerInvariant()}
})
$a0 = Get-Content (Join-Path $RepoRoot 'output-evidence\ui-v033-v034-runtime\day-89\windows\A0-ANCHORS-lock-manifest.json') -Raw | ConvertFrom-Json
$a0Rows = @($a0.source_and_navigation | Where-Object {$_.path -ne 'mobile/lib/features/rescue/presentation/rescue_home_screen.dart'} | ForEach-Object {
  $actual=Hash (Join-Path $RepoRoot $_.path)
  [ordered]@{path=$_.path;expected=$_.sha256;actual=$actual;match=$actual -eq $_.sha256}
})
$lf=0; $lh=0
Get-Content "$out\lcov.info" | ForEach-Object {
  if ($_ -match '^LF:(\d+)') {$lf += [int]$Matches[1]}
  if ($_ -match '^LH:(\d+)') {$lh += [int]$Matches[1]}
}
$goldens = @(Get-ChildItem (Join-Path $RepoRoot 'mobile\test\visual\goldens\day102') -Filter '*.png' | ForEach-Object {
  [ordered]@{path="mobile/test/visual/goldens/day102/$($_.Name)";bytes=$_.Length;sha256=(Hash $_.FullName)}
})
$sources = @(
  'mobile/lib/features/rescue/application/rescue_create_provider.dart',
  'mobile/lib/features/rescue/presentation/rescue_info_form_screen.dart',
  'mobile/lib/features/rescue/presentation/rescue_report_review_sheet.dart'
) | ForEach-Object {
  $base=Join-Path "$out\baseline" (Split-Path $_ -Leaf)
  [ordered]@{path=$_;before_sha256=$(if(Test-Path $base){Hash $base}else{$null});after_sha256=(Hash (Join-Path $RepoRoot $_))}
}
$apk=Join-Path $RepoRoot 'mobile\build\app\outputs\flutter-apk\app-debug.apk'
$p=@((subst) | Where-Object {$_ -match '^P:'}).Count
$canonical = -not ((Get-Content (Join-Path $RepoRoot 'mobile\.dart_tool\package_config.json') -Raw) -match 'file:///P:/')
$sdkRestored = (Get-Content (Join-Path $RepoRoot 'mobile\android\local.properties') -Raw).Contains('flutter.sdk=D:\\My Playground\\tools\\flutter')
$pass = @($commands | Where-Object {$_.exit_code -ne 0}).Count -eq 0 -and @($red | Where-Object {$_.exit_code -ne 1}).Count -eq 0 -and @($protected | Where-Object {-not $_.match}).Count -eq 0 -and @($a0Rows | Where-Object {-not $_.match}).Count -eq 0 -and $goldens.Count -eq 4 -and $lh/$lf -ge .8 -and $p -eq 0 -and $canonical -and $sdkRestored
$result=[ordered]@{
  schema_version=1;gate_id='D102-EXIT-20260904';generated_at=(Get-Date).ToString('o');verdict=$(if($pass){'PASS'}else{'FAIL'})
  scope='Day 102 pre-publish Rescue report review, not moderation report submission'
  commands=$commands;counterfactuals=$red
  coverage=[ordered]@{lines_hit=$lh;lines_found=$lf;percent=[math]::Round(100*$lh/$lf,2);sha256=(Hash "$out\lcov.info")}
  protected_day101_baseline=$protected;a0_unchanged=$a0Rows;production_sources=$sources
  visual=[ordered]@{original_size_reviewed='4/4';goldens=$goldens;note='Summary/actions at 390, summary at 430, validation/actions at 320 text2. Scroll clipping at viewport boundaries is intentional; no Figma pixel parity claim.'}
  apk=[ordered]@{bytes=(Get-Item $apk).Length;sha256=(Hash $apk);runtime='NOT_RUN_DAY102'}
  cleanup=[ordered]@{subst_p_count=$p;package_config_canonical=$canonical;sdk_restored=$sdkRestored}
  limitations=@('One existing conditional local logout integration skip.','Android/iOS device journeys, TalkBack/VoiceOver not executed.','No new dependency audit; no dependency or backend changes.','Day81 moderation DT-08 gap is not closed by this pre-publish sheet.','Location privacy uses existing house-number redaction; real picker and privacy integration remain Day103/104.')
  next_day=103
}
$result | ConvertTo-Json -Depth 10 | Set-Content "$out\day102-validation.json" -Encoding UTF8
"DAY102_VERDICT=$($result.verdict)"
if(-not $pass){exit 1}
