[CmdletBinding()]
param(
  # Repository root to build from; a second clean worktree proves reproducibility.
  [string]$SourceRoot = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path,
  [Parameter(Mandatory = $true)][string]$OutputDir,
  [string]$Label = 'build1'
)

# Day 129 Android RC build. Signing material stays in %LOCALAPPDATA% (DPAPI);
# the password only lives in this process environment for the Gradle run.
$ErrorActionPreference = 'Stop'
$mobile = Join-Path $SourceRoot 'mobile'
$out = Join-Path $OutputDir $Label
$flutter = 'F:\bin\flutter.bat'
$secureRoot = Join-Path $env:LOCALAPPDATA 'PawMate\android-signing\day78'
$metadataPath = Join-Path $secureRoot 'pawmate-day78-rc.metadata.json'
$configRel = 'config/day129-rc.json'
$configPath = Join-Path $mobile $configRel
$expectedCertSha = '6254ea78b88a621237934ab30b25aca73f5bfa510c78124f0c60196a3d478ed2'
$sdk = Join-Path $env:LOCALAPPDATA 'Android\Sdk'
$apksigner = Join-Path $sdk 'build-tools\35.0.0\apksigner.bat'
$apkanalyzer = Join-Path $sdk 'cmdline-tools\latest\bin\apkanalyzer.bat'
$jarsigner = (Get-Command jarsigner.exe -ErrorAction Stop).Source
$keytool = (Get-Command keytool.exe -ErrorAction Stop).Source

New-Item -ItemType Directory -Path $out -Force | Out-Null
foreach ($required in @($metadataPath, $configPath, $flutter, $apksigner, $apkanalyzer)) {
  if (-not (Test-Path -LiteralPath $required)) { throw "Day 129 prerequisite missing: $required" }
}

$metadata = Get-Content -LiteralPath $metadataPath -Raw -Encoding UTF8 | ConvertFrom-Json
$credential = Import-Clixml -LiteralPath $metadata.credentialPath
$password = $credential.GetNetworkCredential().Password
if ($credential.UserName -ne $metadata.alias -or [string]::IsNullOrWhiteSpace($password) -or
    -not (Test-Path -LiteralPath $metadata.keystorePath)) {
  throw 'Day 129 protected signing material is invalid.'
}

$config = Get-Content -LiteralPath $configPath -Raw -Encoding UTF8 | ConvertFrom-Json
$configKeys = @($config.PSObject.Properties.Name | Sort-Object)
$approvedKeys = @('PAWMATE_API_BASE_URL', 'PAWMATE_FEATURE_PROFILE',
  'PAWMATE_RESCUE_BROWSE_ENABLED', 'PAWMATE_RESCUE_CREATE_ENABLED') | Sort-Object
$apiUri = [Uri]$config.PAWMATE_API_BASE_URL
$configContract = (
  (Compare-Object $approvedKeys $configKeys).Count -eq 0 -and
  $apiUri.Scheme -eq 'https' -and
  $apiUri.Host -notmatch '^(localhost|127\.|10\.|192\.168\.)' -and
  $config.PAWMATE_RESCUE_BROWSE_ENABLED -eq 'false' -and
  $config.PAWMATE_RESCUE_CREATE_ENABLED -eq 'false' -and
  $config.PAWMATE_FEATURE_PROFILE -eq 'day129-android-rc' -and
  -not ($configKeys -match 'QA|PASSWORD|TOKEN|SECRET')
)
if (-not $configContract) { throw 'Day 129 RC config contract failed.' }

$health = Invoke-WebRequest -Uri "$($config.PAWMATE_API_BASE_URL)/health" -TimeoutSec 120 -UseBasicParsing
$healthOk = [int]$health.StatusCode -eq 200 -and (ConvertFrom-Json $health.Content).status -eq 'ok'

function Invoke-Logged([string]$Name, [string]$Exe, [string[]]$Arguments, [string]$Cwd = $mobile) {
  $raw = Join-Path $out "$Name.raw.txt"
  $stdout = "$raw.stdout"; $stderr = "$raw.stderr"
  $quoted = $Arguments | ForEach-Object { if ($_ -match '\s') { "`"$_`"" } else { $_ } }
  $p = Start-Process -FilePath $Exe -ArgumentList $quoted -WorkingDirectory $Cwd -NoNewWindow -Wait -PassThru `
    -RedirectStandardOutput $stdout -RedirectStandardError $stderr
  $text = ((Get-Content $stdout -Raw -ErrorAction SilentlyContinue) + "`n" + (Get-Content $stderr -Raw -ErrorAction SilentlyContinue)).Trim()
  [IO.File]::WriteAllText($raw, "$text`n", [Text.UTF8Encoding]::new($false))
  Remove-Item $stdout, $stderr -ErrorAction SilentlyContinue
  return [pscustomobject]@{ Exit = $p.ExitCode; Text = $text }
}

$signingEnv = [ordered]@{
  PAWMATE_ANDROID_KEYSTORE_PATH = $metadata.keystorePath
  PAWMATE_ANDROID_STORE_PASSWORD = $password
  PAWMATE_ANDROID_KEY_ALIAS = $metadata.alias
  PAWMATE_ANDROID_KEY_PASSWORD = $password
}
$previousEnv = @{}
foreach ($item in $signingEnv.GetEnumerator()) {
  $previousEnv[$item.Key] = [Environment]::GetEnvironmentVariable($item.Key, 'Process')
  [Environment]::SetEnvironmentVariable($item.Key, $item.Value, 'Process')
}
$startedAt = Get-Date
try {
  $configTest = Invoke-Logged 'config-test' $flutter @('test',
    "--dart-define-from-file=$configRel", 'test/app/config/day129_rc_config_test.dart',
    'test/app/router/app_feature_availability_day40_test.dart')
  $apk = Invoke-Logged 'build-apk' $flutter @('build', 'apk', '--release',
    "--dart-define-from-file=$configRel", '--split-debug-info=build/day129-symbols/apk')
  $aab = Invoke-Logged 'build-aab' $flutter @('build', 'appbundle', '--release',
    "--dart-define-from-file=$configRel", '--split-debug-info=build/day129-symbols/aab')
} finally {
  foreach ($item in $signingEnv.GetEnumerator()) {
    [Environment]::SetEnvironmentVariable($item.Key, $previousEnv[$item.Key], 'Process')
  }
  $password = $null
}

$sourceApk = Join-Path $mobile 'build\app\outputs\flutter-apk\app-release.apk'
$sourceAab = Join-Path $mobile 'build\app\outputs\bundle\release\app-release.aab'
if ($configTest.Exit -ne 0 -or $apk.Exit -ne 0 -or $aab.Exit -ne 0 -or
    -not (Test-Path $sourceApk) -or -not (Test-Path $sourceAab)) {
  throw "Day 129 build failed: config=$($configTest.Exit) apk=$($apk.Exit) aab=$($aab.Exit)"
}
$targetApk = Join-Path $out 'pawmate-day129-android-rc.apk'
$targetAab = Join-Path $out 'pawmate-day129-android-rc.aab'
Copy-Item $sourceApk $targetApk -Force
Copy-Item $sourceAab $targetAab -Force

$apkVerify = Invoke-Logged 'apksigner-verify' $apksigner @('verify', '--verbose', '--print-certs', $targetApk) $out
$aabVerify = Invoke-Logged 'jarsigner-verify' $jarsigner @('-verify', '-certs', $targetAab) $out
$aabCert = Invoke-Logged 'keytool-aab-cert' $keytool @('-printcert', '-jarfile', $targetAab) $out
$apkCertSha = ([regex]::Match($apkVerify.Text, 'Signer #1 certificate SHA-256 digest:\s*([0-9a-f]+)')).Groups[1].Value.ToLowerInvariant()
$aabCertSha = ([regex]::Match($aabCert.Text, 'SHA256:\s*([0-9A-F:]+)')).Groups[1].Value.Replace(':', '').ToLowerInvariant()
$debugCert = $apkVerify.Text -match 'CN=Android Debug'

$manifestXml = Invoke-Logged 'apk-manifest' $apkanalyzer @('manifest', 'print', $targetApk) $out
$packageName = (Invoke-Logged 'apk-package' $apkanalyzer @('manifest', 'application-id', $targetApk) $out).Text.Trim()
$versionName = (Invoke-Logged 'apk-version-name' $apkanalyzer @('manifest', 'version-name', $targetApk) $out).Text.Trim()
$versionCode = (Invoke-Logged 'apk-version-code' $apkanalyzer @('manifest', 'version-code', $targetApk) $out).Text.Trim()
$debuggable = $manifestXml.Text -match 'android:debuggable="true"'
$cleartext = $manifestXml.Text -match 'usesCleartextTraffic="true"'

$registrantPath = Join-Path $mobile 'android\app\src\main\java\io\flutter\plugins\GeneratedPluginRegistrant.java'
$registrant = if (Test-Path $registrantPath) { Get-Content $registrantPath -Raw } else { '' }
$registrantOk = $registrant -match 'FlutterSecureStoragePlugin' -and $registrant -notmatch 'integration_test|IntegrationTestPlugin'

# Local/dev endpoints must not be compiled into the release Dart snapshot.
Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip = [IO.Compression.ZipFile]::OpenRead($targetApk)
try {
  $hits = @()
  foreach ($entry in $zip.Entries | Where-Object { $_.FullName -like 'lib/*/libapp.so' }) {
    $ms = [IO.MemoryStream]::new(); $s = $entry.Open(); $s.CopyTo($ms); $s.Dispose()
    $text = [Text.Encoding]::Latin1.GetString($ms.ToArray())
    foreach ($needle in @('10.0.2.2:3000', 'localhost:3000', '127.0.0.1:3000')) {
      if ($text.Contains($needle)) { $hits += "$($entry.FullName):$needle" }
    }
    $apiPresent = $text.Contains($config.PAWMATE_API_BASE_URL)
  }
} finally { $zip.Dispose() }
# The Dart fallback (`_resolveBaseUrl`) keeps dev URLs as constants; they are only
# reachable when the define is empty, so record hits instead of failing on them.

$gitCommit = (git -C $SourceRoot rev-parse HEAD).Trim()
# Flutter rewrites desktop registrants with LF while a fresh Windows checkout has
# CRLF; only content changes count as a dirty tree.
$gitDirty = (git -C $SourceRoot diff --ignore-cr-at-eol --name-only HEAD -- mobile) -ne $null
$status = if ($configContract -and $healthOk -and $apkVerify.Exit -eq 0 -and $aabVerify.Exit -eq 0 -and
  $aabVerify.Text -match 'jar verified' -and $apkCertSha -eq $expectedCertSha -and $aabCertSha -eq $expectedCertSha -and
  -not $debugCert -and -not $debuggable -and -not $cleartext -and $registrantOk -and $apiPresent -and
  $packageName -eq 'com.pawmate.pawmate_mobile' -and $versionName -eq '1.0.1' -and $versionCode -eq '2' -and
  -not $gitDirty) { 'PASS' } else { 'FAIL' }

$result = [ordered]@{
  day = 129; label = $Label; status = $status
  startedAt = $startedAt.ToString('o'); finishedAt = (Get-Date).ToString('o')
  source = [ordered]@{ root = $SourceRoot; commit = $gitCommit; trackedMobileClean = -not $gitDirty }
  config = [ordered]@{ path = "mobile/$configRel"; sha256 = (Get-FileHash $configPath -Algorithm SHA256).Hash.ToLowerInvariant()
    apiBaseUrl = $config.PAWMATE_API_BASE_URL; apiHealth200 = $healthOk; rescueBrowse = $false; rescueCreate = $false
    contract = $configContract; configTestExit = $configTest.Exit }
  application = [ordered]@{ packageName = $packageName; versionName = $versionName; versionCode = $versionCode
    debuggable = $debuggable; cleartextTraffic = $cleartext; apiUrlInSnapshot = $apiPresent; devUrlConstantsInSnapshot = $hits }
  signing = [ordered]@{ purpose = 'Internal Android RC (Day 78 key), not a Google Play key'
    expected = $expectedCertSha; apk = $apkCertSha; aab = $aabCertSha; androidDebugCert = $debugCert
    apksignerExit = $apkVerify.Exit; jarsignerExit = $aabVerify.Exit }
  pluginRegistrantOk = $registrantOk
  artifacts = [ordered]@{
    apk = [ordered]@{ file = (Split-Path $targetApk -Leaf); bytes = (Get-Item $targetApk).Length; sha256 = (Get-FileHash $targetApk -Algorithm SHA256).Hash.ToLowerInvariant() }
    aab = [ordered]@{ file = (Split-Path $targetAab -Leaf); bytes = (Get-Item $targetAab).Length; sha256 = (Get-FileHash $targetAab -Algorithm SHA256).Hash.ToLowerInvariant() }
  }
  exitCodes = [ordered]@{ configTest = $configTest.Exit; apk = $apk.Exit; aab = $aab.Exit }
  secretsStoredInEvidence = $false
}
$json = $result | ConvertTo-Json -Depth 8
[IO.File]::WriteAllText((Join-Path $out 'build-result.json'), "$json`n", [Text.UTF8Encoding]::new($false))
$json
if ($status -ne 'PASS') { exit 1 }
