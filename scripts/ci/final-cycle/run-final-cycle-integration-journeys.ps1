[CmdletBinding()]
param(
  [Parameter(Mandatory = $true)][ValidateRange(74, 78)][int]$Day,
  [Parameter(Mandatory = $true)][string[]]$JourneyIds,
  [string]$Serial = 'emulator-5554',
  [string]$EvidenceRelativePath = ''
)

$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
$mobile = Join-Path $root 'mobile'
$evidenceRelative = if ($EvidenceRelativePath) {
  $EvidenceRelativePath.TrimStart('\', '/')
} else {
  "output-evidence\day$Day"
}
$output = Join-Path $root $evidenceRelative
$flutter = Join-Path $root 'scripts\dev\pawmate-flutter.ps1'
$adb = Join-Path $env:LOCALAPPDATA 'Android\Sdk\platform-tools\adb.exe'
$runtime = Get-Content -LiteralPath (
  Join-Path $output "day$Day-runtime.json"
) -Raw -Encoding UTF8 | ConvertFrom-Json
$catalog = @{
  'onboarding-smoke' = [ordered]@{
    test = 'integration_test/app_smoke_test.dart'
    contract = 'Cold app boot -> onboarding content and entry actions'
  }
  'pet-crud-full' = [ordered]@{
    test = 'integration_test/day20_pet_home_profile_test.dart'
    contract = 'Pet list -> create -> persisted home/profile state -> cleanup'
  }
  'auth-home-pet-profile' = [ordered]@{
    test = 'integration_test/day21_auth_home_pet_profile_gate_test.dart'
    contract = 'Auth -> Home -> Pet Detail/List -> Profile shared state'
  }
  'vet-map-list' = [ordered]@{
    test = 'integration_test/day23_vet_finder_device_test.dart'
    contract = 'Vet map/list rendering and deterministic location state'
  }
  'vet-list-render' = [ordered]@{
    test = 'integration_test/day23_vet_list_device_test.dart'
    contract = 'Vet list rendering and Android screenshot-safe behavior'
  }
  'health-persistence' = [ordered]@{
    test = 'integration_test/health_backend_persistence_test.dart'
    contract = 'Selected pet -> Health event -> backend reopen persistence'
  }
  'reminder-notification' = [ordered]@{
    test = 'integration_test/day6_reminder_notification_test.dart'
    contract = 'Reminder -> due notification -> mark-read propagation'
  }
  'rescue-conflict-recovery' = [ordered]@{
    test = 'integration_test/day48_rescue_interaction_device_test.dart'
    contract = 'Rescue optimistic conflict -> refresh -> successful retry'
  }
  'adoption-full' = [ordered]@{
    test = 'integration_test/srs_adoption_full_journey_test.dart'
    contract = 'Adoption deck -> profile -> request -> chat -> my requests'
  }
  'health-preferences-full' = [ordered]@{
    test = 'integration_test/srs_health_preferences_full_journey_test.dart'
    contract = 'Health Hub -> Profile Controls -> notification/privacy persistence'
  }
}
$resolvedJourneyIds = @(
  $JourneyIds |
    ForEach-Object { $_ -split ',' } |
    ForEach-Object { $_.Trim() } |
    Where-Object { $_ }
)
if ($runtime.status -ne 'PASS' -or $runtime.emulator.serial -ne $Serial) {
  throw "Day $Day runtime is not ready."
}
$package = [string]$runtime.app.package
$packagePath = ((& $adb -s $Serial shell pm path $package 2>$null) -join '').
  Trim()
$preTestPackagePresent = $packagePath -match '^package:'
$preTestUninstallExitCode = 0
if ($preTestPackagePresent) {
  $previousPreference = $ErrorActionPreference
  try {
    $ErrorActionPreference = 'Continue'
    $preTestUninstall = @(& $adb -s $Serial uninstall $package 2>&1)
    $preTestUninstallExitCode = $LASTEXITCODE
  } finally {
    $ErrorActionPreference = $previousPreference
  }
  if ($preTestUninstallExitCode -ne 0) {
    throw "Cannot remove exact release APK before installing the integration-test build."
  }
}

function Invoke-Journey([string]$Id) {
  if (-not $catalog.ContainsKey($Id)) { throw "Unknown journey: $Id" }
  $item = $catalog[$Id]
  $rawPath = Join-Path $output "day$Day-android-$Id.raw.txt"
  $startedAt = Get-Date
  Push-Location $mobile
  try {
    $previousPreference = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    & $flutter test --no-pub -d $Serial $item.test 2>&1 |
      Tee-Object -FilePath $rawPath |
      Out-Null
    $exitCode = $LASTEXITCODE
    $ErrorActionPreference = $previousPreference
  } finally {
    Pop-Location
  }
  return [ordered]@{
    id = $Id
    contract = $item.contract
    test = "mobile/$($item.test)"
    status = if ($exitCode -eq 0) { 'PASS' } else { 'FAIL' }
    exitCode = $exitCode
    startedAt = $startedAt.ToString('o')
    finishedAt = (Get-Date).ToString('o')
    rawLog = "$($evidenceRelative.Replace('\', '/'))/day$Day-android-$Id.raw.txt"
    rawLogBytes = (Get-Item -LiteralPath $rawPath).Length
    rawLogSha256 = (
      Get-FileHash -LiteralPath $rawPath -Algorithm SHA256
    ).Hash.ToLowerInvariant()
  }
}
$journeys = @($resolvedJourneyIds | ForEach-Object { Invoke-Journey $_ })
$cleanupScript = Join-Path $root 'scripts\qa\srs-e2e\cleanup-srs-e2e-data.ps1'
$cleanupEvidence = Join-Path $output "day$Day-srs-e2e-cleanup.json"
$cleanupExitCode = 0
$previousPreference = $ErrorActionPreference
try {
  $ErrorActionPreference = 'Continue'
  & $cleanupScript `
    -RuntimeManifest (Join-Path $output "day$Day-runtime.json") `
    -EvidencePath $cleanupEvidence |
    Out-Null
  $cleanupExitCode = $LASTEXITCODE
} finally {
  $ErrorActionPreference = $previousPreference
}
$appLog = @(& $adb -s $Serial logcat -d -t 4000 2>&1)
$fatalLines = @(
  $appLog |
    Where-Object {
      $_ -match 'FATAL EXCEPTION|Fatal signal|ANR in com\.pawmate'
    }
)
$status = if (
  @($journeys | Where-Object status -eq 'FAIL').Count -eq 0 -and
  $cleanupExitCode -eq 0 -and
  $fatalLines.Count -eq 0
) { 'PASS' } else { 'FAIL' }
$result = [ordered]@{
  schemaVersion = 1
  runId = Split-Path $output -Leaf
  evidenceRoot = $evidenceRelative.Replace('\', '/')
  day = $Day
  status = $status
  attempt = 'FIRST'
  retries = 0
  generatedAt = (Get-Date).ToString('o')
  device = [ordered]@{
    serial = $Serial
    api = ((& $adb -s $Serial shell getprop ro.build.version.sdk) -join '').
      Trim()
    abi = ((& $adb -s $Serial shell getprop ro.product.cpu.abi) -join '').
      Trim()
  }
  preTestReleaseUninstall = [ordered]@{
    exitCode = $preTestUninstallExitCode
    status = if ($preTestPackagePresent) { 'REMOVED' } else { 'NOT_INSTALLED' }
  }
  journeys = $journeys
  fixtureCleanup = [ordered]@{
    status = if ($cleanupExitCode -eq 0) { 'PASS' } else { 'FAIL' }
    exitCode = $cleanupExitCode
    evidence = "$($evidenceRelative.Replace('\', '/'))/day$Day-srs-e2e-cleanup.json"
  }
  fatalAnrSignatureCount = $fatalLines.Count
  fatalAnrSignatures = $fatalLines
  containsTestDataOnly = $true
  passwordStored = $false
  tokenStored = $false
}
[System.IO.File]::WriteAllText(
  (Join-Path $output "day$Day-integration-journeys-result.json"),
  "$($result | ConvertTo-Json -Depth 10)`n",
  [System.Text.UTF8Encoding]::new($false)
)
$result | ConvertTo-Json -Depth 10
if ($status -ne 'PASS') { exit 1 }
