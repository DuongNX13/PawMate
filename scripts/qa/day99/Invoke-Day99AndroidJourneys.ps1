param([string]$DeviceId = 'emulator-5554')
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path
$evidence = Join-Path $root 'output-evidence/ui-v033-v034-runtime/day-99/android'
New-Item -ItemType Directory -Force -Path $evidence | Out-Null

$existingMapping = @(& cmd /c subst | Where-Object { $_ -match '^P:\:' })
if ($existingMapping.Count) { throw 'P: already mapped.' }

$rows = @(
  @{id='pet-list-text2';target='integration_test/ui_a11y_pet_list_large_text_device_test.dart'},
  @{id='pet-detail-text2';target='integration_test/ui_a11y_pet_detail_large_text_device_test.dart'},
  @{id='vet-map-location';target='integration_test/day23_vet_finder_device_test.dart'},
  @{id='vet-list-state';target='integration_test/day23_vet_list_device_test.dart'},
  @{id='vet-detail-text2';target='integration_test/ui_a11y_vet_detail_large_text_device_test.dart'},
  @{id='health-add-text2';target='integration_test/ui_a11y_add_health_large_text_device_test.dart'},
  @{id='reminder-text2';target='integration_test/day14_reminder_large_text_device_test.dart'},
  @{id='notification-text2';target='integration_test/day15_notification_large_text_device_test.dart'}
)
$journeys = @()
$mapped = $false
$started = Get-Date
$perJourneyTimeoutSeconds = 240
try {
  & cmd /c subst P: 'D:\My Playground'
  if ($LASTEXITCODE -ne 0) { throw 'subst failed.' }
  $mapped = $true
  foreach ($row in $rows) {
    $stdout = Join-Path $evidence "$($row.id).stdout.log"
    $stderr = Join-Path $evidence "$($row.id).stderr.log"
    $journeyStarted = Get-Date
    $process = Start-Process 'P:\tools\flutter\bin\flutter.bat' `
      -ArgumentList @('test','--no-pub','-d',$DeviceId,$row.target) `
      -WorkingDirectory 'P:\PawMate\mobile' `
      -RedirectStandardOutput $stdout -RedirectStandardError $stderr `
      -NoNewWindow -PassThru
    $completed = $process.WaitForExit($perJourneyTimeoutSeconds * 1000)
    if (-not $completed) {
      & taskkill.exe /PID $process.Id /T /F | Out-Null
      $process.WaitForExit()
    }
    $exitCode = if ($completed) { $process.ExitCode } else { 124 }
    $journeys += [ordered]@{
      id = $row.id
      target = $row.target
      exit_code = $exitCode
      status = if ($exitCode -eq 0) { 'PASS' } elseif ($exitCode -eq 124) { 'TIMEOUT' } else { 'FAIL' }
      duration_seconds = [math]::Round(((Get-Date) - $journeyStarted).TotalSeconds, 3)
      stdout_sha256 = (Get-FileHash $stdout -Algorithm SHA256).Hash.ToLowerInvariant()
      stderr_sha256 = (Get-FileHash $stderr -Algorithm SHA256).Hash.ToLowerInvariant()
    }
    $stop = Start-Process 'P:\PawMate\mobile\android\gradlew.bat' `
      -ArgumentList @('--stop') -WorkingDirectory 'P:\PawMate\mobile\android' `
      -NoNewWindow -PassThru
    if (-not $stop.WaitForExit(30000)) {
      & taskkill.exe /PID $stop.Id /T /F | Out-Null
      $stop.WaitForExit()
    }
    if ($exitCode -ne 0) { break }
  }
} finally {
  if ($mapped) { & cmd /c subst P: /D | Out-Null }
}

$remainingMapping = @(& cmd /c subst | Where-Object { $_ -match '^P:\:' })
$adb = "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe"
$api = ((& $adb -s $DeviceId shell getprop ro.build.version.sdk) -join '').Trim()
$apk = Join-Path $root 'mobile/build/app/outputs/flutter-apk/app-debug.apk'
$pass = $journeys.Count -eq $rows.Count -and `
  @($journeys | Where-Object status -ne 'PASS').Count -eq 0 -and `
  $remainingMapping.Count -eq 0 -and $api -eq '35' -and (Test-Path $apk)
$result = [ordered]@{
  schema_version = 1
  day = 99
  started_at = $started.ToString('o')
  finished_at = (Get-Date).ToString('o')
  status = if ($pass) { 'PASS' } else { 'FAIL' }
  device = [ordered]@{id=$DeviceId;api=$api}
  journeys = $journeys
  per_journey_timeout_seconds = $perJourneyTimeoutSeconds
  subst_rollback_pass = $remainingMapping.Count -eq 0
  apk = if (Test-Path $apk) { [ordered]@{path='mobile/build/app/outputs/flutter-apk/app-debug.apk';bytes=(Get-Item $apk).Length;sha256=(Get-FileHash $apk -Algorithm SHA256).Hash.ToLowerInvariant()} } else { $null }
}
[IO.File]::WriteAllText((Join-Path $evidence 'day99-android-journeys.json'), "$($result | ConvertTo-Json -Depth 8)`n", [Text.UTF8Encoding]::new($false))
$result | ConvertTo-Json -Depth 8
if (-not $pass) { exit 1 }
