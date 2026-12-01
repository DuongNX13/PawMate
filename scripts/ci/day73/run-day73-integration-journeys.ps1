[CmdletBinding()]
param([string]$Serial = 'emulator-5554')

$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
$mobile = Join-Path $root 'mobile'
$output = Join-Path $root 'output-evidence\day73'
$flutter = Join-Path $root 'scripts\dev\pawmate-flutter.ps1'
$adb = Join-Path $env:LOCALAPPDATA 'Android\Sdk\platform-tools\adb.exe'
$runtime = Get-Content -LiteralPath (
  Join-Path $output 'day73-runtime.json'
) -Raw -Encoding UTF8 | ConvertFrom-Json

if ($runtime.status -ne 'PASS' -or $runtime.emulator.serial -ne $Serial) {
  throw 'Day 73 runtime is not ready for integration journeys.'
}
if (
  ((& $adb -s $Serial shell getprop sys.boot_completed) -join '').Trim() -ne '1'
) {
  throw 'Day 73 emulator is not booted.'
}

function Invoke-Journey {
  param(
    [Parameter(Mandatory = $true)][string]$Id,
    [Parameter(Mandatory = $true)][string]$Path,
    [Parameter(Mandatory = $true)][string]$Contract
  )
  $rawPath = Join-Path $output "day73-$Id.raw.txt"
  $startedAt = Get-Date
  Push-Location $mobile
  try {
    $previousPreference = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    & $flutter test --no-pub -d $Serial $Path 2>&1 |
      Tee-Object -FilePath $rawPath |
      Out-Null
    $exitCode = $LASTEXITCODE
    $ErrorActionPreference = $previousPreference
  } finally {
    Pop-Location
  }
  return [ordered]@{
    id = $Id
    contract = $Contract
    test = "mobile/$Path"
    status = if ($exitCode -eq 0) { 'PASS' } else { 'FAIL' }
    exitCode = $exitCode
    startedAt = $startedAt.ToString('o')
    finishedAt = (Get-Date).ToString('o')
    rawLog = "output-evidence/day73/day73-$Id.raw.txt"
    rawLogBytes = (Get-Item -LiteralPath $rawPath).Length
    rawLogSha256 = (
      Get-FileHash -LiteralPath $rawPath -Algorithm SHA256
    ).Hash.ToLowerInvariant()
  }
}

$journeys = @()
$journeys += Invoke-Journey `
  -Id 'android-auth-home-pet-profile' `
  -Path 'integration_test/day21_auth_home_pet_profile_gate_test.dart' `
  -Contract 'Auth -> Home -> Pet Detail/List -> Profile shared state'
$journeys += Invoke-Journey `
  -Id 'android-vet-map-list' `
  -Path 'integration_test/day23_vet_finder_device_test.dart' `
  -Contract 'Vet map/list rendering and deterministic location state'
$journeys += Invoke-Journey `
  -Id 'android-health-persistence' `
  -Path 'integration_test/health_backend_persistence_test.dart' `
  -Contract 'Selected pet -> Health event -> backend reopen persistence'
$journeys += Invoke-Journey `
  -Id 'android-reminder-notification' `
  -Path 'integration_test/day6_reminder_notification_test.dart' `
  -Contract 'Reminder -> due notification -> mark-read propagation'
$journeys += Invoke-Journey `
  -Id 'android-rescue-conflict-recovery' `
  -Path 'integration_test/day48_rescue_interaction_device_test.dart' `
  -Contract 'Rescue optimistic conflict -> refresh -> successful retry'

$appLog = @(& $adb -s $Serial logcat -d -t 4000 2>&1)
$fatalLines = @(
  $appLog |
    Where-Object {
      $_ -match 'FATAL EXCEPTION|Fatal signal|ANR in com\.pawmate'
    }
)
$status = if (
  @($journeys | Where-Object status -eq 'FAIL').Count -eq 0 -and
  $fatalLines.Count -eq 0
) { 'PASS' } else { 'FAIL' }
$result = [ordered]@{
  schemaVersion = 1
  day = 73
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
  journeys = $journeys
  fatalAnrSignatureCount = $fatalLines.Count
  fatalAnrSignatures = $fatalLines
  containsTestDataOnly = $true
  passwordStored = $false
  tokenStored = $false
}
[System.IO.File]::WriteAllText(
  (Join-Path $output 'day73-integration-journeys-result.json'),
  "$($result | ConvertTo-Json -Depth 10)`n",
  [System.Text.UTF8Encoding]::new($false)
)
$result | ConvertTo-Json -Depth 10
if ($status -ne 'PASS') { exit 1 }
