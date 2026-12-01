[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'
$repo = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
$mobile = Join-Path $repo 'mobile'
$output = Join-Path $repo 'output-evidence\day69'
$flutter = 'D:\flutter\bin\flutter.bat'

if (-not (Test-Path -LiteralPath $flutter)) {
  throw "Flutter runner not found: $flutter"
}
New-Item -ItemType Directory -Path $output -Force | Out-Null

$suites = @(
  @{
    Id = 'phase2-rescue-focused'
    Tests = @(
      'test/features/rescue/rescue_home_screen_test.dart',
      'test/features/rescue/rescue_create_screen_test.dart',
      'test/features/rescue/day42_rescue_core_feature_test.dart',
      'test/features/rescue/day43_rescue_core_integration_test.dart',
      'test/features/rescue/day44_rescue_map_feature_test.dart',
      'test/features/rescue/day45_rescue_comment_feature_test.dart',
      'test/features/rescue/day46_rescue_status_discussion_feature_test.dart',
      'test/features/rescue/day47_rescue_interaction_feature_test.dart'
    )
  },
  @{
    Id = 'phase2-adoption-focused'
    Tests = @(
      'test/features/adoption/adoption_api_test.dart',
      'test/features/adoption/adoption_deck_provider_test.dart',
      'test/features/adoption/adoption_foundation_coverage_test.dart',
      'test/features/adoption/adoption_models_test.dart',
      'test/features/adoption/adoption_profile_saved_provider_test.dart',
      'test/features/adoption/adoption_request_chat_api_test.dart',
      'test/features/adoption/adoption_share_service_test.dart',
      'test/features/adoption/day54_adoption_ui_test.dart',
      'test/features/adoption/day55_adoption_request_chat_test.dart',
      'test/features/adoption/day55_adoption_request_chat_widget_states_test.dart'
    )
  },
  @{
    Id = 'phase2-support-focused'
    Tests = @(
      'test/features/preferences/day59_preference_provider_test.dart',
      'test/features/preferences/day60_health_preferences_screen_test.dart',
      'test/features/preferences/day61_profile_privacy_screen_test.dart',
      'test/features/preferences/day61_rescue_comment_privacy_consumer_test.dart',
      'test/features/preferences/day61_adoption_chat_privacy_consumer_test.dart',
      'test/features/notifications/notification_center_screen_test.dart',
      'test/app/router/app_router_contract_test.dart'
    )
  },
  @{
    Id = 'phase2-representative-matrix'
    Tests = @(
      'test/features/rescue/day44_rescue_map_feature_test.dart',
      'test/features/rescue/day47_rescue_interaction_feature_test.dart',
      'test/features/adoption/day54_adoption_ui_test.dart',
      'test/features/adoption/day55_adoption_request_chat_test.dart',
      'test/features/preferences/day60_health_preferences_screen_test.dart',
      'test/features/preferences/day61_profile_privacy_screen_test.dart'
    )
  },
  @{
    Id = 'phase2-canonical-visual'
    Tests = @(
      'test/visual/ui_v031_rescue_live_golden_test.dart',
      'test/visual/ui_v031_rescue_create_golden_test.dart',
      'test/visual/ui_v031_rescue_case_detail_golden_test.dart',
      'test/visual/day44_rescue_map_golden_test.dart',
      'test/visual/day45_rescue_comment_golden_test.dart',
      'test/visual/day46_rescue_status_discussion_golden_test.dart',
      'test/visual/day54_adoption_golden_test.dart',
      'test/visual/day55_adoption_request_chat_golden_test.dart',
      'test/visual/day60_health_preferences_golden_test.dart',
      'test/visual/day61_profile_privacy_golden_test.dart'
    )
  }
)

$results = @()
Push-Location $mobile
try {
  foreach ($suite in $suites) {
    $startedAt = Get-Date
    $rawPath = Join-Path $output "$($suite.Id).raw.txt"
    & $flutter test --no-pub @($suite.Tests) 2>&1 |
      Tee-Object -FilePath $rawPath
    $exitCode = $LASTEXITCODE
    $finishedAt = Get-Date
    $rawText = Get-Content -LiteralPath $rawPath -Raw -Encoding UTF8
    $passed = 0
    $skipped = 0
    $matches = [regex]::Matches(
      $rawText,
      '\+(\d+)(?:\s+~(\d+))?: All tests passed!'
    )
    if ($matches.Count -gt 0) {
      $last = $matches[$matches.Count - 1]
      $passed = [int]$last.Groups[1].Value
      if ($last.Groups[2].Success) {
        $skipped = [int]$last.Groups[2].Value
      }
    }
    $results += [ordered]@{
      id = $suite.Id
      status = if ($exitCode -eq 0) { 'PASS' } else { 'FAIL' }
      exitCode = $exitCode
      passed = $passed
      skipped = $skipped
      tests = $suite.Tests
      startedAt = $startedAt.ToString('o')
      finishedAt = $finishedAt.ToString('o')
      rawLog = "output-evidence/day69/$($suite.Id).raw.txt"
      rawLogBytes = (Get-Item -LiteralPath $rawPath).Length
      rawLogSha256 = (
        Get-FileHash -LiteralPath $rawPath -Algorithm SHA256
      ).Hash.ToLowerInvariant()
    }
  }
} finally {
  Pop-Location
}

$status = if (@($results | Where-Object status -eq 'FAIL').Count -eq 0) {
  'PASS'
} else {
  'FAIL'
}
$summary = [ordered]@{
  schemaVersion = 1
  day = 69
  status = $status
  runner = $flutter
  generatedAt = (Get-Date).ToString('o')
  firstFailurePreserved = $true
  retries = 0
  suites = $results
}
$summaryPath = Join-Path $output 'day69-mobile-suites-result.json'
$summary | ConvertTo-Json -Depth 8 |
  Set-Content -LiteralPath $summaryPath -Encoding UTF8
$summary | ConvertTo-Json -Depth 8
if ($status -ne 'PASS') {
  exit 1
}
