param([string]$RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path)
$ErrorActionPreference = 'Stop'
$out = Join-Path $RepoRoot 'output-evidence\ui-v033-v034-runtime\day-101\windows'
function Hash([string]$Path) { (Get-FileHash -LiteralPath $Path -Algorithm SHA256).Hash.ToLowerInvariant() }
$names = @('focused-verified','analyze-final-verified','rescue-module','full-final-coverage','golden-update','android-final-build')
$commands = @($names | ForEach-Object {
  $r = Get-Content "$out\$_.result.json" -Raw | ConvertFrom-Json
  [ordered]@{name=$_;arguments=$r.arguments;exit_code=$r.exit_code;stdout_sha256=(Hash "$out\$_.stdout.log");stderr_sha256=(Hash "$out\$_.stderr.log")}
})
$red = Get-Content "$out\focused-red-valid.result.json" -Raw | ConvertFrom-Json
$lf=0; $lh=0
Get-Content "$out\lcov.info" | ForEach-Object {
  if ($_ -match '^LF:(\d+)') { $lf += [int]$Matches[1] }
  if ($_ -match '^LH:(\d+)') { $lh += [int]$Matches[1] }
}
$a0 = Get-Content (Join-Path $RepoRoot 'output-evidence\ui-v033-v034-runtime\day-89\windows\A0-ANCHORS-lock-manifest.json') -Raw | ConvertFrom-Json
$a0Rows = @($a0.source_and_navigation | ForEach-Object {
  $actual = Hash (Join-Path $RepoRoot $_.path)
  [ordered]@{path=$_.path;expected=$_.sha256;actual=$actual;match=$actual -eq $_.sha256;authorized_rescue_delta=$_.path -eq 'mobile/lib/features/rescue/presentation/rescue_home_screen.dart'}
})
$unexpected = @($a0Rows | Where-Object { -not $_.match -and -not $_.authorized_rescue_delta })
$sources = @('rescue_home_screen.dart','rescue_map_preview.dart') | ForEach-Object {
  $path="mobile/lib/features/rescue/presentation/$_"
  [ordered]@{path=$path;before_sha256=(Hash "$out\baseline\$_");after_sha256=(Hash (Join-Path $RepoRoot $path))}
}
$goldens = @(Get-ChildItem (Join-Path $RepoRoot 'mobile\test\visual\goldens\day101') -Filter '*.png' | ForEach-Object {
  [ordered]@{path="mobile/test/visual/goldens/day101/$($_.Name)";bytes=$_.Length;sha256=(Hash $_.FullName)}
})
$apk=Join-Path $RepoRoot 'mobile\build\app\outputs\flutter-apk\app-debug.apk'
$p=@((subst) | Where-Object {$_ -match '^P:'}).Count
$canonical = -not ((Get-Content (Join-Path $RepoRoot 'mobile\.dart_tool\package_config.json') -Raw) -match 'file:///P:/')
$pass = @($commands | Where-Object {$_.exit_code -ne 0}).Count -eq 0 -and $red.exit_code -eq 1 -and $unexpected.Count -eq 0 -and $goldens.Count -eq 3 -and $lh/$lf -ge .8 -and $p -eq 0 -and $canonical
$result=[ordered]@{
  schema_version=1;gate_id='D101-EXIT-20260904';generated_at=(Get-Date).ToString('o');verdict=$(if($pass){'PASS'}else{'FAIL'})
  scope='DT-05 selected-marker contextual card';commands=$commands
  counterfactual=[ordered]@{red_exit=$red.exit_code;red_log_sha256=(Hash "$out\focused-red-valid.stdout.log");green='focused-verified';marker_overlap_red_sha256=(Hash "$out\marker-overlap-red.stdout.log");marker_overlap_green='full-final-coverage'}
  coverage=[ordered]@{lines_hit=$lh;lines_found=$lf;line_percent=[math]::Round(100*$lh/$lf,2);sha256=(Hash "$out\lcov.info")}
  a0=[ordered]@{unexpected_mismatch_count=$unexpected.Count;rows=$a0Rows};authorized_source_delta=$sources
  visual=[ordered]@{original_size_reviewed='3/3';goldens=$goldens;note='New card and CTA checked. Locked A0 navigation two-line labels at text scale 2 remain unchanged; no overall pixel-parity claim.'}
  apk=[ordered]@{bytes=(Get-Item $apk).Length;sha256=(Hash $apk);build='PASS';runtime='NOT_RUN_DAY101'}
  cleanup=[ordered]@{subst_p_count=$p;package_config_canonical=$canonical}
  limitations=@('Preview is an approximate schematic, not live geospatial mapping; Day 103 owns real location picker.','One conditional logout integration remains skipped in default full test, as at Day 100.','Android/iOS device journeys, TalkBack/VoiceOver and new dependency audit were not run in this scoped UI change.')
  next_day=102
}
$result | ConvertTo-Json -Depth 10 | Set-Content "$out\day101-validation.json" -Encoding UTF8
"DAY101_VERDICT=$($result.verdict)"
if(-not $pass){exit 1}
