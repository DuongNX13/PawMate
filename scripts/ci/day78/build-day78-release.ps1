[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
$mobile = Join-Path $root 'mobile'
$output = Join-Path $root 'output-evidence\day78'
$flutter = Join-Path $root 'scripts\dev\pawmate-flutter.ps1'
$secureRoot = Join-Path $env:LOCALAPPDATA 'PawMate\android-signing\day78'
$metadataPath = Join-Path $secureRoot 'pawmate-day78-rc.metadata.json'
$configPath = Join-Path $mobile 'config\day78-production-release.json'
$sourceApk = Join-Path $mobile 'build\app\outputs\flutter-apk\app-release.apk'
$sourceAab = Join-Path $mobile 'build\app\outputs\bundle\release\app-release.aab'
$targetApk = Join-Path $output 'pawmate-day78-android-rc-release.apk'
$targetAab = Join-Path $output 'pawmate-day78-android-rc-release.aab'
$apkRaw = Join-Path $output 'day78-release-apk-build.raw.txt'
$aabRaw = Join-Path $output 'day78-release-aab-build.raw.txt'
$configTestRaw = Join-Path $output 'day78-release-config-test.raw.txt'
$apksignerRaw = Join-Path $output 'day78-apksigner-verify.raw.txt'
$jarsignerRaw = Join-Path $output 'day78-jarsigner-verify.raw.txt'
$sdk = Join-Path $env:LOCALAPPDATA 'Android\Sdk'
$apksigner = Join-Path $sdk 'build-tools\35.0.0\apksigner.bat'
$apkanalyzer = Join-Path $sdk 'cmdline-tools\latest\bin\apkanalyzer.bat'
$jarsigner = (Get-Command jarsigner.exe -ErrorAction Stop).Source
$keytool = (Get-Command keytool.exe -ErrorAction Stop).Source

New-Item -ItemType Directory -Path $output -Force | Out-Null
foreach ($required in @(
  $metadataPath,
  $configPath,
  $flutter,
  $apksigner,
  $apkanalyzer,
  $jarsigner,
  $keytool
)) {
  if (-not (Test-Path -LiteralPath $required)) {
    throw "Day 78 release prerequisite missing: $required"
  }
}

$metadata = Get-Content -LiteralPath $metadataPath -Raw -Encoding UTF8 |
  ConvertFrom-Json
$credential = Import-Clixml -LiteralPath $metadata.credentialPath
$password = $credential.GetNetworkCredential().Password
if (
  $credential.UserName -ne $metadata.alias -or
  [string]::IsNullOrWhiteSpace($password) -or
  -not (Test-Path -LiteralPath $metadata.keystorePath)
) {
  throw 'Day 78 protected signing material is invalid.'
}

$config = Get-Content -LiteralPath $configPath -Raw -Encoding UTF8 |
  ConvertFrom-Json
$configKeys = @($config.PSObject.Properties.Name | Sort-Object)
$approvedConfigKeys = @(
  'PAWMATE_API_BASE_URL',
  'PAWMATE_FEATURE_PROFILE',
  'PAWMATE_RESCUE_BROWSE_ENABLED',
  'PAWMATE_RESCUE_CREATE_ENABLED'
) | Sort-Object
$configContract = (
  (Compare-Object $approvedConfigKeys $configKeys).Count -eq 0 -and
  $config.PAWMATE_API_BASE_URL -eq 'https://pawmate-api-yteu.onrender.com' -and
  $config.PAWMATE_RESCUE_BROWSE_ENABLED -eq 'false' -and
  $config.PAWMATE_RESCUE_CREATE_ENABLED -eq 'false' -and
  $config.PAWMATE_FEATURE_PROFILE -eq 'day78-android-rc-production' -and
  -not ($configKeys -match 'QA|PASSWORD|TOKEN|SECRET')
)
if (-not $configContract) { throw 'Day 78 production config contract failed.' }

$health = Invoke-WebRequest `
  -Uri "$($config.PAWMATE_API_BASE_URL)/health" `
  -Method Get `
  -TimeoutSec 120 `
  -UseBasicParsing
if (
  [int]$health.StatusCode -ne 200 -or
  (ConvertFrom-Json $health.Content).status -ne 'ok'
) {
  throw 'Day 78 production API health check failed.'
}

$previousEnvironment = @{}
$signingEnvironment = [ordered]@{
  PAWMATE_ANDROID_KEYSTORE_PATH = $metadata.keystorePath
  PAWMATE_ANDROID_STORE_PASSWORD = $password
  PAWMATE_ANDROID_KEY_ALIAS = $metadata.alias
  PAWMATE_ANDROID_KEY_PASSWORD = $password
}
foreach ($item in $signingEnvironment.GetEnumerator()) {
  $previousEnvironment[$item.Key] = [Environment]::GetEnvironmentVariable(
    $item.Key,
    'Process'
  )
  [Environment]::SetEnvironmentVariable($item.Key, $item.Value, 'Process')
}

function Invoke-LoggedNative(
  [string]$RawPath,
  [scriptblock]$Command
) {
  $previousPreference = $ErrorActionPreference
  $ErrorActionPreference = 'Continue'
  & $Command 2>&1 | Tee-Object -FilePath $RawPath | Out-Null
  $exitCode = $LASTEXITCODE
  $ErrorActionPreference = $previousPreference
  return $exitCode
}

function Invoke-FlutterProcess(
  [string]$RawPath,
  [string[]]$FlutterArguments
) {
  $stdoutPath = $RawPath.Replace('.raw.txt', '.stdout.txt')
  $stderrPath = $RawPath.Replace('.raw.txt', '.stderr.txt')
  $arguments = @(
    '-NoProfile',
    '-ExecutionPolicy',
    'Bypass',
    '-File',
    "`"$flutter`""
  ) + $FlutterArguments
  $process = Start-Process `
    -FilePath 'powershell.exe' `
    -ArgumentList $arguments `
    -WorkingDirectory $mobile `
    -NoNewWindow `
    -Wait `
    -PassThru `
    -RedirectStandardOutput $stdoutPath `
    -RedirectStandardError $stderrPath
  $parts = @()
  if (Test-Path -LiteralPath $stdoutPath) {
    $parts += Get-Content -LiteralPath $stdoutPath -Raw -Encoding UTF8
  }
  if (Test-Path -LiteralPath $stderrPath) {
    $parts += Get-Content -LiteralPath $stderrPath -Raw -Encoding UTF8
  }
  [System.IO.File]::WriteAllText(
    $RawPath,
    (($parts -join "`n").TrimEnd() + "`n"),
    [System.Text.UTF8Encoding]::new($false)
  )
  return $process.ExitCode
}

$startedAt = Get-Date
try {
  $configTestExit = Invoke-FlutterProcess -RawPath $configTestRaw -FlutterArguments @(
    'test',
    '--no-pub',
    '--dart-define-from-file=config/day78-production-release.json',
    'test/app/router/app_feature_availability_day40_test.dart'
  )
  $apkExit = Invoke-FlutterProcess -RawPath $apkRaw -FlutterArguments @(
    'build',
    'apk',
    '--release',
    '--dart-define-from-file=config/day78-production-release.json',
    '--split-debug-info=build/day78-symbols/apk'
  )
  $aabExit = Invoke-FlutterProcess -RawPath $aabRaw -FlutterArguments @(
    'build',
    'appbundle',
    '--release',
    '--dart-define-from-file=config/day78-production-release.json',
    '--split-debug-info=build/day78-symbols/aab'
  )
} finally {
  foreach ($item in $signingEnvironment.GetEnumerator()) {
    [Environment]::SetEnvironmentVariable(
      $item.Key,
      $previousEnvironment[$item.Key],
      'Process'
    )
  }
  $password = $null
}
if (
  $configTestExit -ne 0 -or
  $apkExit -ne 0 -or
  $aabExit -ne 0 -or
  -not (Test-Path -LiteralPath $sourceApk) -or
  -not (Test-Path -LiteralPath $sourceAab)
) {
  throw "Day 78 release build failed: config=$configTestExit apk=$apkExit aab=$aabExit"
}
Copy-Item -LiteralPath $sourceApk -Destination $targetApk -Force
Copy-Item -LiteralPath $sourceAab -Destination $targetAab -Force

$apksignerExit = Invoke-LoggedNative $apksignerRaw {
  & $apksigner verify --verbose --print-certs $targetApk
}
$apksignerOutput = Get-Content -LiteralPath $apksignerRaw -Raw -Encoding UTF8
$jarsignerExit = Invoke-LoggedNative $jarsignerRaw {
  & $jarsigner -verify -verbose -certs $targetAab
}
$jarsignerOutput = Get-Content -LiteralPath $jarsignerRaw -Raw -Encoding UTF8
$previousPreference = $ErrorActionPreference
$ErrorActionPreference = 'Continue'
try {
  $aabCertOutput = & $keytool -printcert -jarfile $targetAab 2>&1 |
    Out-String
  $aabCertExit = $LASTEXITCODE
} finally {
  $ErrorActionPreference = $previousPreference
}

$apkShaMatch = [regex]::Match(
  $apksignerOutput,
  'Signer #1 certificate SHA-256 digest:\s*([0-9a-f]+)',
  'IgnoreCase'
)
$aabShaMatch = [regex]::Match(
  $aabCertOutput,
  'SHA256:\s*([0-9A-F:]+)',
  'IgnoreCase'
)
if (-not $apkShaMatch.Success -or -not $aabShaMatch.Success) {
  throw 'Unable to parse APK/AAB certificate fingerprints.'
}
$apkCertificateSha256 = $apkShaMatch.Groups[1].Value.ToLowerInvariant()
$aabCertificateSha256 = $aabShaMatch.Groups[1].Value.
  Replace(':', '').ToLowerInvariant()
$provision = Get-Content -LiteralPath (
  Join-Path $output 'day78-signing-provision-result.json'
) -Raw -Encoding UTF8 | ConvertFrom-Json
$expectedCertificateSha256 = $provision.certificate.sha256

$registrantPath = Join-Path $mobile (
  'android\app\src\main\java\io\flutter\plugins\GeneratedPluginRegistrant.java'
)
$registrantExists = Test-Path -LiteralPath $registrantPath
$registrantText = if ($registrantExists) {
  Get-Content -LiteralPath $registrantPath -Raw -Encoding UTF8
} else { '' }
$registrantContract = (
  $registrantExists -and
  $registrantText -match 'FlutterSecureStoragePlugin' -and
  $registrantText -notmatch 'integration_test|IntegrationTestPlugin'
)

$previousPreference = $ErrorActionPreference
$ErrorActionPreference = 'Continue'
try {
  $packageName = (& $apkanalyzer manifest application-id $targetApk 2>&1 |
    Out-String).Trim()
  $packageExit = $LASTEXITCODE
  $versionName = (& $apkanalyzer manifest version-name $targetApk 2>&1 |
    Out-String).Trim()
  $versionNameExit = $LASTEXITCODE
  $versionCode = (& $apkanalyzer manifest version-code $targetApk 2>&1 |
    Out-String).Trim()
  $versionCodeExit = $LASTEXITCODE
} finally {
  $ErrorActionPreference = $previousPreference
}
if ($packageExit -ne 0 -or $versionNameExit -ne 0 -or $versionCodeExit -ne 0) {
  throw 'apkanalyzer could not read package/version metadata.'
}
$apkItem = Get-Item -LiteralPath $targetApk
$aabItem = Get-Item -LiteralPath $targetAab
$status = if (
  $configContract -and
  $configTestExit -eq 0 -and
  $apkExit -eq 0 -and
  $aabExit -eq 0 -and
  $apksignerExit -eq 0 -and
  $jarsignerExit -eq 0 -and
  $aabCertExit -eq 0 -and
  $apksignerOutput -match 'Verified' -and
  $jarsignerOutput -match 'jar verified' -and
  $apkCertificateSha256 -eq $expectedCertificateSha256 -and
  $aabCertificateSha256 -eq $expectedCertificateSha256 -and
  -not $provision.certificate.androidDebugIdentity -and
  $registrantContract -and
  $packageName -eq 'com.pawmate.pawmate_mobile' -and
  $versionName -eq '1.0.0' -and
  $versionCode -eq '1'
) { 'PASS' } else { 'FAIL' }

$result = [ordered]@{
  schemaVersion = 1
  day = 78
  status = $status
  attempt = 'FINAL_EXACT_RETEST_AFTER_D78-P1-002'
  retries = 2
  startedAt = $startedAt.ToString('o')
  finishedAt = (Get-Date).ToString('o')
  config = [ordered]@{
    path = 'mobile/config/day78-production-release.json'
    sha256 = (Get-FileHash -LiteralPath $configPath -Algorithm SHA256).
      Hash.ToLowerInvariant()
    exactKeys = $configKeys
    apiBaseUrl = $config.PAWMATE_API_BASE_URL
    apiHealthStatus = [int]$health.StatusCode
    rescueBrowse = $false
    rescueCreate = $false
    qaOnlyDefineCount = 0
    contractStatus = if ($configContract -and $configTestExit -eq 0) { 'PASS' } else { 'FAIL' }
  }
  application = [ordered]@{
    packageName = $packageName
    versionName = $versionName
    versionCode = [int]$versionCode
  }
  signing = [ordered]@{
    purpose = 'Internal Android release candidate'
    googlePlayProductionKey = $false
    certificateSha256 = $expectedCertificateSha256
    apkCertificateSha256 = $apkCertificateSha256
    aabCertificateSha256 = $aabCertificateSha256
    sameCertificate = (
      $apkCertificateSha256 -eq $aabCertificateSha256 -and
      $apkCertificateSha256 -eq $expectedCertificateSha256
    )
    androidDebugIdentity = $provision.certificate.androidDebugIdentity
    apksignerExitCode = $apksignerExit
    jarsignerExitCode = $jarsignerExit
  }
  pluginRegistrant = [ordered]@{
    path = 'mobile/android/app/src/main/java/io/flutter/plugins/GeneratedPluginRegistrant.java'
    exists = $registrantExists
    productionPluginPresent = $registrantText -match 'FlutterSecureStoragePlugin'
    devIntegrationTestAbsent = $registrantText -notmatch 'integration_test|IntegrationTestPlugin'
    contractStatus = if ($registrantContract) { 'PASS' } else { 'FAIL' }
  }
  artifacts = [ordered]@{
    apk = [ordered]@{
      path = 'output-evidence/day78/pawmate-day78-android-rc-release.apk'
      bytes = $apkItem.Length
      sha256 = (Get-FileHash -LiteralPath $targetApk -Algorithm SHA256).
        Hash.ToLowerInvariant()
    }
    aab = [ordered]@{
      path = 'output-evidence/day78/pawmate-day78-android-rc-release.aab'
      bytes = $aabItem.Length
      sha256 = (Get-FileHash -LiteralPath $targetAab -Algorithm SHA256).
        Hash.ToLowerInvariant()
    }
  }
  exitCodes = [ordered]@{
    configTest = $configTestExit
    apkBuild = $apkExit
    aabBuild = $aabExit
  }
  rawLogs = [ordered]@{
    configTest = 'output-evidence/day78/day78-release-config-test.raw.txt'
    apkBuild = 'output-evidence/day78/day78-release-apk-build.raw.txt'
    aabBuild = 'output-evidence/day78/day78-release-aab-build.raw.txt'
    apkVerify = 'output-evidence/day78/day78-apksigner-verify.raw.txt'
    aabVerify = 'output-evidence/day78/day78-jarsigner-verify.raw.txt'
  }
  secretsStoredInEvidence = $false
}
[System.IO.File]::WriteAllText(
  (Join-Path $output 'day78-release-build-result.json'),
  "$($result | ConvertTo-Json -Depth 12)`n",
  [System.Text.UTF8Encoding]::new($false)
)
$result | ConvertTo-Json -Depth 12
if ($status -ne 'PASS') { exit 1 }
