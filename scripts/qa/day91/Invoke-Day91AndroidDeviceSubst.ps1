param(
  [string]$WorkspaceRoot = 'D:\My Playground',
  [string]$DeviceId = 'emulator-5554',
  [string]$EvidenceDirectory = 'D:\My Playground\PawMate\output-evidence\ui-v033-v034-runtime\day-91\android'
)

$ErrorActionPreference = 'Stop'
New-Item -ItemType Directory -Force -Path $EvidenceDirectory | Out-Null
$name = 'android-pet-detail-device-subst'
$stdoutPath = Join-Path $EvidenceDirectory "$name.stdout.log"
$stderrPath = Join-Path $EvidenceDirectory "$name.stderr.log"
$resultPath = Join-Path $EvidenceDirectory "$name.result.json"
$before = @(& cmd.exe /c subst)
$pMappingBefore = @($before | Where-Object { $_ -match '^P:\\:' })
if ($pMappingBefore.Count -gt 0) {
  throw "P: is already mapped; refusing to replace it: $pMappingBefore"
}

$target = 'integration_test/ui_a11y_pet_detail_large_text_device_test.dart'
$buildArguments = @('build', 'apk', '--debug', '--no-pub', '--target', $target)
$driveArguments = @(
  'drive', '--no-pub',
  '--driver', 'test_driver/integration_test.dart',
  '--target', $target,
  '--use-application-binary', 'P:\PawMate\mobile\build\app\outputs\flutter-apk\app-debug.apk',
  '-d', $DeviceId
)
$startedAt = Get-Date
$stopwatch = [Diagnostics.Stopwatch]::StartNew()
$mappingCreated = $false
$buildExitCode = 1
$driveExitCode = 1
try {
  & cmd.exe /c subst P: "$WorkspaceRoot"
  if ($LASTEXITCODE -ne 0) { throw "subst P: failed with exit $LASTEXITCODE" }
  $mappingCreated = $true
  $mapping = @(& cmd.exe /c subst | Where-Object { $_ -match '^P:\\:' })
  if ($mapping.Count -ne 1 -or $mapping[0] -notmatch [regex]::Escape($WorkspaceRoot)) {
    throw "P: mapping verification failed: $mapping"
  }

  Push-Location 'P:\PawMate\mobile'
  try {
    $build = Start-Process -FilePath 'P:\tools\flutter\bin\flutter.bat' `
      -ArgumentList $buildArguments -WorkingDirectory 'P:\PawMate\mobile' `
      -RedirectStandardOutput $stdoutPath -RedirectStandardError $stderrPath `
      -NoNewWindow -Wait -PassThru
    $buildExitCode = $build.ExitCode
    if ($buildExitCode -eq 0) {
      $driveStdout = Join-Path $EvidenceDirectory "$name.drive.stdout.log"
      $driveStderr = Join-Path $EvidenceDirectory "$name.drive.stderr.log"
      $drive = Start-Process -FilePath 'P:\tools\flutter\bin\flutter.bat' `
        -ArgumentList $driveArguments -WorkingDirectory 'P:\PawMate\mobile' `
        -RedirectStandardOutput $driveStdout -RedirectStandardError $driveStderr `
        -NoNewWindow -Wait -PassThru
      $driveExitCode = $drive.ExitCode
    }
  } finally {
    Pop-Location
  }
} finally {
  if ($mappingCreated) { & cmd.exe /c subst P: /D | Out-Null }
}

$pMappingAfter = @(& cmd.exe /c subst | Where-Object { $_ -match '^P:\\:' })
$restoreStdout = Join-Path $EvidenceDirectory "$name.restore-package-config.stdout.log"
$restoreStderr = Join-Path $EvidenceDirectory "$name.restore-package-config.stderr.log"
$restore = Start-Process -FilePath 'D:\flutter\bin\flutter.bat' `
  -ArgumentList @('pub', 'get') -WorkingDirectory 'D:\My Playground\PawMate\mobile' `
  -RedirectStandardOutput $restoreStdout -RedirectStandardError $restoreStderr `
  -NoNewWindow -Wait -PassThru
$restoreExitCode = $restore.ExitCode
$packageConfigPath = 'D:\mp\PawMate\mobile\.dart_tool\package_config.json'
$packageConfigCanonical = $restoreExitCode -eq 0 -and
  (Get-Content -LiteralPath $packageConfigPath -Raw -Encoding UTF8) -notmatch 'file:///P:/'
$stopwatch.Stop()
$exitCode = if ($buildExitCode -eq 0 -and $driveExitCode -eq 0 -and $packageConfigCanonical) { 0 } else { 1 }
$result = [ordered]@{
  schema_version = 1
  name = $name
  command = 'build-through-P-subst then drive prebuilt integration APK'
  build_arguments = $buildArguments
  drive_arguments = $driveArguments
  working_directory = 'P:\PawMate\mobile then D:\mp\PawMate\mobile'
  started_at = $startedAt.ToString('o')
  finished_at = (Get-Date).ToString('o')
  duration_ms = $stopwatch.ElapsedMilliseconds
  exit_code = $exitCode
  build_exit_code = $buildExitCode
  drive_exit_code = $driveExitCode
  restore_package_config_exit_code = $restoreExitCode
  package_config_canonical = $packageConfigCanonical
  subst_before = $pMappingBefore
  subst_after = $pMappingAfter
  rollback_pass = $pMappingAfter.Count -eq 0
  stdout = $stdoutPath
  stderr = $stderrPath
  stdout_sha256 = if (Test-Path $stdoutPath) { (Get-FileHash $stdoutPath -Algorithm SHA256).Hash.ToLowerInvariant() } else { $null }
  stderr_sha256 = if (Test-Path $stderrPath) { (Get-FileHash $stderrPath -Algorithm SHA256).Hash.ToLowerInvariant() } else { $null }
  drive_stdout = $driveStdout
  drive_stderr = $driveStderr
  drive_stdout_sha256 = if ($driveStdout -and (Test-Path $driveStdout)) { (Get-FileHash $driveStdout -Algorithm SHA256).Hash.ToLowerInvariant() } else { $null }
  drive_stderr_sha256 = if ($driveStderr -and (Test-Path $driveStderr)) { (Get-FileHash $driveStderr -Algorithm SHA256).Hash.ToLowerInvariant() } else { $null }
}
[IO.File]::WriteAllText($resultPath, "$($result | ConvertTo-Json -Depth 6)`n", [Text.UTF8Encoding]::new($false))
[pscustomobject]$result | ConvertTo-Json -Depth 6
if ($exitCode -ne 0 -or $pMappingAfter.Count -ne 0) { exit 1 }
