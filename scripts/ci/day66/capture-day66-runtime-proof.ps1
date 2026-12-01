param(
  [string]$Root = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path,
  [string]$Serial = 'emulator-5554'
)

$ErrorActionPreference = 'Stop'
$adb = 'C:\Users\duongnx\AppData\Local\Android\Sdk\platform-tools\adb.exe'
$output = Join-Path $Root 'output-evidence\day66'
$package = 'com.pawmate.pawmate_mobile'
New-Item -ItemType Directory -Force -Path $output | Out-Null

$pidText = (& $adb -s $Serial shell pidof $package 2>&1).Trim()
if ($LASTEXITCODE -ne 0 -or $pidText -notmatch '^\d+$') {
  throw "PawMate process is not available for runtime proof: $pidText"
}
$pidNumber = [int]$pidText
$logcat = & $adb -s $Serial logcat -d -v threadtime --pid=$pidNumber
$logcat | Set-Content -LiteralPath (Join-Path $output 'logcat-day66-final.raw.txt') -Encoding UTF8
$fatalMatches = @(
  $logcat |
    Select-String -Pattern 'FATAL EXCEPTION|AndroidRuntime.*FATAL|ANR in|Application Not Responding'
)
$foreground = & $adb -s $Serial shell dumpsys activity activities
$foreground | Set-Content -LiteralPath (Join-Path $output 'dumpsys-activity-day66-final.raw.txt') -Encoding UTF8
$packageDump = & $adb -s $Serial shell dumpsys package $package
$packageDump | Set-Content -LiteralPath (Join-Path $output 'dumpsys-package-day66-final.raw.txt') -Encoding UTF8

$backendLog = Get-Content -Encoding UTF8 (Join-Path $output 'backend.stdout.raw.txt')
$authRequest = @($backendLog | Select-String -Pattern '"/auth/login"')
$auth401 = @($backendLog | Select-String -Pattern '"statusCode":401')
$auth500 = @($backendLog | Select-String -Pattern '"statusCode":500')
$dbUnavailable = @($backendLog | Select-String -Pattern 'Can.?t reach database server at `localhost:5432`')
$hostAuth = @($backendLog | Select-String -Pattern '"/auth/login".*"host":"127\.0\.0\.1:3000"')
$emulatorAuth = @($backendLog | Select-String -Pattern '"/auth/login".*"host":"10\.0\.2\.2:3000"')
$dbProbe = Get-NetTCPConnection -LocalPort 5432 -ErrorAction SilentlyContinue
$authPass = (
  $hostAuth.Count -gt 0 -and
  $emulatorAuth.Count -gt 0 -and
  $auth401.Count -ge 2 -and
  $auth500.Count -eq 0 -and
  $dbUnavailable.Count -eq 0 -and
  $null -ne $dbProbe
)
$authSummary = [ordered]@{
  status = if ($authPass) { 'PASS' } else { 'NOT_PROVEN' }
  requestObserved = $authRequest.Count -gt 0
  hostRequestObserved = $hostAuth.Count -gt 0
  emulatorRequestObserved = $emulatorAuth.Count -gt 0
  http401Count = $auth401.Count
  http500Observed = $auth500.Count -gt 0
  databaseDependencyErrorObserved = $dbUnavailable.Count -gt 0
  localPostgresListenerPresent = $null -ne $dbProbe
  syntheticIdentity = 'day66.invalid@pawmate.test'
  mutation = 'none; invalid login only'
  expectedResult = 'HTTP 401 and mobile invalid-credential message'
  recovery = if ($authPass) { 'none' } else { 'Start the Day 66 portable PostgreSQL runtime, then rerun the bounded host and emulator login smoke.' }
}
$authSummary | ConvertTo-Json -Depth 4 | Set-Content -LiteralPath (Join-Path $output 'backend-auth-smoke-summary.json') -Encoding UTF8

$result = [ordered]@{
  status = if ($fatalMatches.Count -eq 0 -and ($foreground -join "`n") -match [regex]::Escape($package)) { 'PASS' } else { 'FAIL' }
  capturedAt = (Get-Date).ToString('o')
  serial = $Serial
  package = $package
  processId = $pidNumber
  foregroundContainsPackage = ($foreground -join "`n") -match [regex]::Escape($package)
  fatalOrAnrMatches = $fatalMatches.Count
  logcat = 'output-evidence/day66/logcat-day66-final.raw.txt'
  authSmoke = $authSummary.status
}
$result | ConvertTo-Json -Depth 5 | Set-Content -LiteralPath (Join-Path $output 'day66-runtime-proof-result.json') -Encoding UTF8
$result | ConvertTo-Json -Depth 5

if ($fatalMatches.Count -gt 0 -or -not $result.foregroundContainsPackage) {
  throw 'Day 66 final runtime proof failed.'
}
