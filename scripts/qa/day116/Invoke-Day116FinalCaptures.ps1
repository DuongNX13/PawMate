param([string]$EvidenceDirectory='D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-116/closure-20261019-r23', [int]$StartIndex=1)
$ErrorActionPreference='Stop'
$root='D:/My Playground/PawMate'
$matrix=Get-Content -LiteralPath "$root/output-evidence/ui-v033-v034-runtime/day-116/closure-20261016-r21/state-application-matrix.json" -Raw | ConvertFrom-Json
$references=Get-Content -LiteralPath "$root/output-evidence/ui-v033-v034-runtime/day-116/run-20261013-r1/application-review-r7/reference-execution-manifest.json" -Raw | ConvertFrom-Json
$files=@($matrix.rows | ForEach-Object {
  if ($_.proof.test_source) { $_.proof.test_source }
  $_.evidence | Where-Object { $_.path -like 'mobile/test/*.dart' } | ForEach-Object { $_.path }
})+@($references.rows | ForEach-Object { $_.test_source })+@(
 'mobile/test/features/auth/day116_login_container_recovery_test.dart',
 'mobile/test/features/preferences/day116_health_hub_loading_recovery_test.dart',
 'mobile/test/features/onboarding/day116_onboarding_loading_test.dart',
 'mobile/test/features/vets/vet_detail_navigation_test.dart',
 'mobile/test/features/rescue/day116_navigation_geometry_test.dart'
)
$index=0
foreach($file in @($files | Where-Object { $_ } | Sort-Object -Unique)) {
  if (!(Test-Path -LiteralPath "$root/$file" -PathType Leaf)) { throw "Missing source: $file" }
  $index++
  if ($index -lt $StartIndex) { continue }
  $id='fresh-{0:d2}-r23' -f $index
  $captures=Join-Path $EvidenceDirectory $id
  & "$root/scripts/qa/day116/Invoke-Day116Check.ps1" -Name $id -FilePath 'D:/flutter/bin/flutter.bat' -Arguments @('test','--no-pub',$file.Substring(7),'--reporter','json') -EvidenceDirectory $EvidenceDirectory -CaptureDirectory $captures
  if ($LASTEXITCODE -ne 0) { throw "Capture source failed: $file (no automatic replay)" }
}
Write-Output "Final capture source files: $index"
