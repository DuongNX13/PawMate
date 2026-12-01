[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
$mobile = Join-Path $root 'mobile'
$output = Join-Path $root 'output-evidence\day78'
$flutter = Join-Path $root 'scripts\dev\pawmate-flutter.ps1'
$rawPath = Join-Path $output 'day78-release-signing-negative.raw.txt'
$stdoutPath = Join-Path $output 'day78-release-signing-negative.stdout.txt'
$stderrPath = Join-Path $output 'day78-release-signing-negative.stderr.txt'
$releaseApk = Join-Path $mobile 'build\app\outputs\flutter-apk\app-release.apk'
$variables = @(
  'PAWMATE_ANDROID_KEYSTORE_PATH',
  'PAWMATE_ANDROID_STORE_PASSWORD',
  'PAWMATE_ANDROID_KEY_ALIAS',
  'PAWMATE_ANDROID_KEY_PASSWORD'
)
$previousValues = @{}
foreach ($variable in $variables) {
  $previousValues[$variable] = [Environment]::GetEnvironmentVariable(
    $variable,
    'Process'
  )
  [Environment]::SetEnvironmentVariable($variable, $null, 'Process')
}
$startedAt = Get-Date
$exitCode = 0
try {
  $arguments = @(
    '-NoProfile',
    '-ExecutionPolicy',
    'Bypass',
    '-File',
    "`"$flutter`"",
    'build',
    'apk',
    '--release',
    '--no-pub',
    '--dart-define-from-file=config/day78-production-release.json'
  )
  $process = Start-Process `
    -FilePath 'powershell.exe' `
    -ArgumentList $arguments `
    -WorkingDirectory $mobile `
    -NoNewWindow `
    -Wait `
    -PassThru `
    -RedirectStandardOutput $stdoutPath `
    -RedirectStandardError $stderrPath
  $exitCode = $process.ExitCode
} finally {
  foreach ($variable in $variables) {
    [Environment]::SetEnvironmentVariable(
      $variable,
      $previousValues[$variable],
      'Process'
    )
  }
}
$rawParts = @()
if (Test-Path -LiteralPath $stdoutPath) {
  $rawParts += Get-Content -LiteralPath $stdoutPath -Raw -Encoding UTF8
}
if (Test-Path -LiteralPath $stderrPath) {
  $rawParts += Get-Content -LiteralPath $stderrPath -Raw -Encoding UTF8
}
[System.IO.File]::WriteAllText(
  $rawPath,
  (($rawParts -join "`n").TrimEnd() + "`n"),
  [System.Text.UTF8Encoding]::new($false)
)
$raw = Get-Content -LiteralPath $rawPath -Raw -Encoding UTF8
$expectedMessage = $raw -match 'PawMate Android release signing is not configured'
$debugFallbackDenied = $raw -match 'never fall back to the Android debug key'
$freshArtifactProduced = (
  (Test-Path -LiteralPath $releaseApk) -and
  (Get-Item -LiteralPath $releaseApk).LastWriteTime -ge $startedAt
)
$result = [ordered]@{
  schemaVersion = 1
  day = 78
  status = if (
    $exitCode -ne 0 -and
    $expectedMessage -and
    $debugFallbackDenied -and
    -not $freshArtifactProduced
  ) { 'PASS' } else { 'FAIL' }
  contract = 'Release build without all four signing values must fail closed.'
  attempt = 'EXACT_RERUN_AFTER_D78-HARNESS-001'
  retries = 1
  exitCode = $exitCode
  expectedMessagePresent = $expectedMessage
  debugFallbackDenied = $debugFallbackDenied
  freshReleaseArtifactProduced = $freshArtifactProduced
  startedAt = $startedAt.ToString('o')
  finishedAt = (Get-Date).ToString('o')
  rawLog = 'output-evidence/day78/day78-release-signing-negative.raw.txt'
}
[System.IO.File]::WriteAllText(
  (Join-Path $output 'day78-release-signing-negative-result.json'),
  "$($result | ConvertTo-Json -Depth 8)`n",
  [System.Text.UTF8Encoding]::new($false)
)
$result | ConvertTo-Json -Depth 8
if ($result.status -ne 'PASS') { exit 1 }
