[CmdletBinding()]
param(
  [string]$Root = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
)

$ErrorActionPreference = 'Stop'
$flutter = 'D:\flutter\bin\flutter.bat'
$mobile = Join-Path $Root 'mobile'
$output = Join-Path $Root 'output-evidence\day71'
$rawPath = Join-Path $output 'day71-focused-mobile.raw.txt'
$resultPath = Join-Path $output 'day71-focused-mobile-result.json'
$testFiles = @(
  'test/accessibility/accessibility_guidelines_test.dart',
  'test/core/widgets/pawmate_bottom_nav_accessibility_test.dart',
  'test/core/widgets/pawmate_foundation_interaction_test.dart',
  'test/features/onboarding/onboarding_screen_test.dart',
  'test/features/auth/login_screen_test.dart',
  'test/features/auth/register_screen_test.dart',
  'test/features/auth/otp_screen_test.dart',
  'test/features/auth/auth_accessibility_test.dart',
  'test/features/auth/auth_return_route_test.dart',
  'test/features/auth/auth_session_coordinator_test.dart',
  'test/features/auth/auth_session_interceptor_test.dart',
  'test/features/pets/pet_list_provider_test.dart',
  'test/features/pets/pet_navigation_test.dart',
  'test/features/pets/pet_screens_day18_test.dart',
  'test/features/vets/day25_vet_feature_test.dart',
  'test/features/vets/vet_map_provider_test.dart',
  'test/features/vets/vet_map_screen_test.dart',
  'test/features/health/health_timeline_screen_test.dart',
  'test/features/notifications/notification_center_screen_test.dart',
  'test/features/rescue/day42_rescue_core_feature_test.dart',
  'test/features/rescue/day43_rescue_core_integration_test.dart',
  'test/features/rescue/day44_rescue_map_feature_test.dart',
  'test/features/rescue/day45_rescue_comment_feature_test.dart',
  'test/features/rescue/day46_rescue_status_discussion_feature_test.dart',
  'test/features/rescue/day47_rescue_interaction_feature_test.dart',
  'test/features/rescue/rescue_create_provider_test.dart',
  'test/features/rescue/rescue_create_screen_test.dart',
  'test/features/rescue/rescue_home_provider_test.dart',
  'test/features/rescue/rescue_home_screen_test.dart',
  'test/features/adoption/adoption_deck_provider_test.dart',
  'test/features/adoption/day54_adoption_ui_test.dart',
  'test/features/adoption/day55_adoption_request_chat_provider_test.dart',
  'test/features/adoption/day55_adoption_request_chat_test.dart',
  'test/features/adoption/day55_adoption_request_chat_widget_states_test.dart',
  'test/features/preferences/day61_adoption_chat_privacy_consumer_test.dart',
  'test/features/preferences/day61_rescue_comment_privacy_consumer_test.dart',
  'test/app/router/app_route_registry_test.dart',
  'test/app/router/app_router_contract_test.dart',
  'test/app/router/auth_route_guard_test.dart',
  'test/app/router/stateful_shell_navigation_test.dart',
  'test/integration/day63_support_module_integration_test.dart'
)

foreach ($relativePath in $testFiles) {
  if (-not (Test-Path -LiteralPath (Join-Path $mobile $relativePath))) {
    throw "Day 71 focused test file is missing: $relativePath"
  }
}

$startedAt = Get-Date
$previousPreference = $ErrorActionPreference
try {
  Push-Location $mobile
  $ErrorActionPreference = 'Continue'
  $lines = & $flutter test --no-pub @testFiles 2>&1
  $exitCode = $LASTEXITCODE
} finally {
  $ErrorActionPreference = $previousPreference
  Pop-Location
}
$lines | Set-Content -LiteralPath $rawPath -Encoding UTF8
$finishedAt = Get-Date
$joined = $lines -join "`n"
$matches = [regex]::Matches($joined, '\+(\d+)(?:\s+~(\d+))?:\s+All tests passed!')
$passed = 0
$skipped = 0
if ($matches.Count -gt 0) {
  $last = $matches[$matches.Count - 1]
  $passed = [int]$last.Groups[1].Value
  if ($last.Groups[2].Success) {
    $skipped = [int]$last.Groups[2].Value
  }
}
$status = if ($exitCode -eq 0 -and $passed -gt 0) { 'PASS' } else { 'FAIL' }
$result = [ordered]@{
  schemaVersion = 1
  day = 71
  status = $status
  exitCode = $exitCode
  selectedFileCount = $testFiles.Count
  testFiles = $testFiles
  passed = $passed
  skipped = $skipped
  startedAt = $startedAt.ToString('o')
  finishedAt = $finishedAt.ToString('o')
  rawLog = 'output-evidence/day71/day71-focused-mobile.raw.txt'
}
$result | ConvertTo-Json -Depth 5 |
  Set-Content -LiteralPath $resultPath -Encoding UTF8
$result | ConvertTo-Json -Depth 5
if ($status -ne 'PASS') { exit 1 }
