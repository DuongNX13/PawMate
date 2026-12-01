[CmdletBinding()]
param(
  [string]$Root = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path,
  [string]$Serial = 'emulator-5554'
)

$ErrorActionPreference = 'Stop'
$output = Join-Path $Root 'output-evidence\day72'
$apk = Join-Path $output 'pawmate-day72-st20-fixed-android-test-debug.apk'
$resultPath = Join-Path $output 'day72-device-verification.json'
$package = 'com.pawmate.pawmate_mobile'
$adb = Join-Path $env:LOCALAPPDATA 'Android\Sdk\platform-tools\adb.exe'

if (!(Test-Path -LiteralPath $adb -PathType Leaf)) {
  throw "ADB not found at $adb"
}
if (!(Test-Path -LiteralPath $apk -PathType Leaf)) {
  throw "Exact Day 72 APK not found at $apk"
}

function Invoke-Adb {
  param([Parameter(ValueFromRemainingArguments = $true)][string[]]$Arguments)
  $previousErrorAction = $ErrorActionPreference
  try {
    $ErrorActionPreference = 'Continue'
    $lines = @(& $adb -s $Serial @Arguments 2>&1)
    $exitCode = $LASTEXITCODE
  } finally {
    $ErrorActionPreference = $previousErrorAction
  }
  if ($exitCode -ne 0) {
    throw "ADB failed ($exitCode): $($Arguments -join ' ')`n$($lines -join [Environment]::NewLine)"
  }
  return $lines
}

function Dump-Ui {
  param(
    [Parameter(Mandatory = $true)][string]$RemoteName,
    [Parameter(Mandatory = $true)][string]$LocalName
  )
  Invoke-Adb shell uiautomator dump "/sdcard/$RemoteName" | Out-Null
  Invoke-Adb pull "/sdcard/$RemoteName" (Join-Path $output $LocalName) |
    Out-Null
  return [xml][System.IO.File]::ReadAllText(
    (Join-Path $output $LocalName),
    [System.Text.Encoding]::UTF8
  )
}

function Find-Node {
  param(
    [Parameter(Mandatory = $true)][xml]$Document,
    [Parameter(Mandatory = $true)][string]$Pattern
  )
  return $Document.SelectNodes('//node') |
    Where-Object {
      $_.text -match $Pattern -or $_.'content-desc' -match $Pattern
    } |
    Select-Object -First 1
}

function Get-BoundsCenter {
  param(
    [Parameter(Mandatory = $true)][string]$Bounds,
    [int]$LeftInset = 0,
    [int]$RightInset = 0
  )
  $match = [regex]::Match(
    $Bounds,
    '^\[(\d+),(\d+)\]\[(\d+),(\d+)\]$'
  )
  if (!$match.Success) {
    throw "Invalid UIAutomator bounds: $Bounds"
  }
  $x1 = [int]$match.Groups[1].Value
  $y1 = [int]$match.Groups[2].Value
  $x2 = [int]$match.Groups[3].Value
  $y2 = [int]$match.Groups[4].Value
  $x = if ($RightInset -gt 0) {
    [Math]::Max($x2 - $RightInset, $x1 + 1)
  } elseif ($LeftInset -gt 0) {
    [Math]::Min($x1 + $LeftInset, $x2 - 1)
  } else {
    [int](($x1 + $x2) / 2)
  }
  return [pscustomobject]@{
    x = $x
    y = [int](($y1 + $y2) / 2)
  }
}

$homeAdoptionPattern = [Text.Encoding]::UTF8.GetString(
  [Convert]::FromBase64String('VMOsbSBuaMOgIGNobyBHb2xkZW4=')
)
$myRequestsPattern = [Text.Encoding]::UTF8.GetString(
  [Convert]::FromBase64String(
    'WGVtIMSRxqFuIG5o4bqtbiBudcO0aSBj4bunYSB0w7Rp'
  )
)
$titlePattern = [Text.Encoding]::UTF8.GetString(
  [Convert]::FromBase64String(
    'XsSQxqFuIG5o4bqtbiBudcO0aSBj4bunYSB0w7RpJA=='
  )
)
$emptyStatePattern = [Text.Encoding]::UTF8.GetString(
  [Convert]::FromBase64String(
    'XkLhuqFuIGNoxrBhIGPDsyDEkcahbiBuaOG6rW4gbnXDtGlcLg=='
  )
)
$discoveryPattern = [Text.Encoding]::UTF8.GetString(
  [Convert]::FromBase64String(
    'Xktow6FtIHBow6EgYsOpIGPhuqduIG5o4bqtbiBudcO0aSQ='
  )
)
$requestCardPatterns = @(
  [Text.Encoding]::UTF8.GetString(
    [Convert]::FromBase64String('VHLhuqFuZyB0aMOhaSDEkcahbg==')
  ),
  [Text.Encoding]::UTF8.GetString(
    [Convert]::FromBase64String('Tmjhuq9uIHRpbiB24buBIMSRxqFu')
  ),
  [Text.Encoding]::UTF8.GetString(
    [Convert]::FromBase64String('WGVtIGjhu5Mgc8ahIHRow7ogY8awbmc=')
  )
)
$recoveryTitlePattern = [Text.Encoding]::UTF8.GetString(
  [Convert]::FromBase64String(
    'XlTDrG0gbeG7mXQgbmfGsOG7nWkgYuG6oW4='
  )
)
$titleText = [Text.Encoding]::UTF8.GetString(
  [Convert]::FromBase64String(
    'xJDGoW4gbmjhuq1uIG51w7RpIGPhu6dhIHTDtGk='
  )
)
$discoveryText = [Text.Encoding]::UTF8.GetString(
  [Convert]::FromBase64String(
    'S2jDoW0gcGjDoSBiw6kgY+G6p24gbmjhuq1uIG51w7Rp'
  )
)
$loginPattern = [Text.Encoding]::UTF8.GetString(
  [Convert]::FromBase64String('XsSQxINuZyBuaOG6rXAk')
)
$fixtureEmail = 'qa.owner.01@pawmate.test'
$seedScriptPath = Join-Path $Root 'backend\scripts\seed-mobile-e2e-user.cjs'
$seedScript = [System.IO.File]::ReadAllText(
  $seedScriptPath,
  [System.Text.Encoding]::UTF8
)
$passwordMatch = [regex]::Match(
  $seedScript,
  'PAWMATE_E2E_PASSWORD\s*\?\?\s*["'']([^"'']+)["'']'
)
if (!$passwordMatch.Success) {
  throw 'Synthetic Day 72 login input could not be resolved.'
}
$fixturePassword = $passwordMatch.Groups[1].Value

New-Item -ItemType Directory -Force -Path $output | Out-Null
$startedAt = Get-Date
$apkItem = Get-Item -LiteralPath $apk
$apkSha = (Get-FileHash -LiteralPath $apk -Algorithm SHA256).
  Hash.ToLowerInvariant()

$installOutput = @(Invoke-Adb install -r $apk)
Invoke-Adb shell am force-stop $package | Out-Null
Invoke-Adb -Arguments @(
  'shell',
  'am',
  'start',
  '-W',
  '-n',
  "$package/.MainActivity"
) | Out-Null
Start-Sleep -Seconds 4

$homeDocument = Dump-Ui 'day72-device-home.xml' 'day72-device-home.xml'
$adoptionCard = Find-Node $homeDocument $homeAdoptionPattern
if (!$adoptionCard) {
  $loginButton = Find-Node $homeDocument $loginPattern
  if (!$loginButton) {
    throw 'Neither Home nor the synthetic login recovery screen was reachable.'
  }
  $emailField = $homeDocument.SelectNodes('//node') |
    Where-Object {
      $_.class -eq 'android.widget.EditText' -and
      $_.clickable -eq 'true' -and
      $_.password -eq 'false'
    } |
    Select-Object -First 1
  $passwordField = $homeDocument.SelectNodes('//node') |
    Where-Object {
      $_.class -eq 'android.widget.EditText' -and
      $_.clickable -eq 'true' -and
      $_.password -eq 'true'
    } |
    Select-Object -First 1
  if (!$emailField -or !$passwordField) {
    throw 'Synthetic login fields were not reachable.'
  }

  $emailTap = Get-BoundsCenter $emailField.bounds
  Invoke-Adb shell input tap $emailTap.x $emailTap.y | Out-Null
  Invoke-Adb shell input text $fixtureEmail | Out-Null
  Invoke-Adb shell input keyevent 4 | Out-Null
  Start-Sleep -Milliseconds 500

  $loginDocument = Dump-Ui 'day72-device-login-ready.xml' (
    'day72-device-login-ready.xml'
  )
  $passwordField = $loginDocument.SelectNodes('//node') |
    Where-Object {
      $_.class -eq 'android.widget.EditText' -and
      $_.clickable -eq 'true' -and
      $_.password -eq 'true'
    } |
    Select-Object -First 1
  $passwordTap = Get-BoundsCenter $passwordField.bounds
  Invoke-Adb shell input tap $passwordTap.x $passwordTap.y | Out-Null
  Invoke-Adb shell input text $fixturePassword | Out-Null
  Invoke-Adb shell input keyevent 4 | Out-Null
  Start-Sleep -Milliseconds 500

  $loginDocument = Dump-Ui 'day72-device-login-submit.xml' (
    'day72-device-login-submit.xml'
  )
  $loginButton = Find-Node $loginDocument $loginPattern
  if (!$loginButton -or $loginButton.clickable -ne 'true') {
    throw 'Synthetic login submit action was not reachable.'
  }
  $loginTap = Get-BoundsCenter $loginButton.bounds
  Invoke-Adb shell input tap $loginTap.x $loginTap.y | Out-Null
  Start-Sleep -Seconds 5
  $homeDocument = Dump-Ui 'day72-device-home.xml' 'day72-device-home.xml'
  $adoptionCard = Find-Node $homeDocument $homeAdoptionPattern
}
if (!$adoptionCard -or $adoptionCard.'clickable' -ne 'true') {
  throw 'Home adoption card was not reachable after installing the exact APK.'
}
$adoptionTap = Get-BoundsCenter $adoptionCard.bounds
Invoke-Adb shell input tap $adoptionTap.x $adoptionTap.y | Out-Null
Start-Sleep -Seconds 3

$deck = Dump-Ui 'day72-adoption-deck.xml' 'day72-adoption-deck.xml'
$myRequests = Find-Node $deck $myRequestsPattern
if (!$myRequests -or $myRequests.'clickable' -ne 'true') {
  throw 'The My Adoption Requests CTA was not reachable from Adoption.'
}
# The semantic node spans the row while the compact visible CTA is right-aligned.
$myRequestsTap = Get-BoundsCenter $myRequests.bounds -RightInset 180
Invoke-Adb shell input tap $myRequestsTap.x $myRequestsTap.y | Out-Null
Start-Sleep -Seconds 3

$st20 = Dump-Ui 'day72-st20-exact.xml' 'day72-st20-exact.xml'
$title = Find-Node $st20 $titlePattern
$emptyState = Find-Node $st20 $emptyStatePattern
$discoveryCta = Find-Node $st20 $discoveryPattern
$requestCardCount = @(
  $st20.SelectNodes('//node') |
    Where-Object {
      $value = "$($_.text) $($_.'content-desc')"
      $requestCardPatterns | Where-Object { $value -match $_ }
    }
).Count
if (
  !$title -or
  !$emptyState -or
  !$discoveryCta -or
  $discoveryCta.'clickable' -ne 'true' -or
  $requestCardCount -ne 0
) {
  throw 'Exact ST-20 semantics did not match the approved empty-state contract.'
}

Invoke-Adb shell screencap -p /sdcard/day72-st20-exact.png | Out-Null
Invoke-Adb pull /sdcard/day72-st20-exact.png (
  Join-Path $output 'day72-st20-exact.png'
) | Out-Null
$screenshot = Get-Item -LiteralPath (
  Join-Path $output 'day72-st20-exact.png'
)
$signature = [System.IO.File]::ReadAllBytes($screenshot.FullName)[0..7]
$expectedPngSignature = [byte[]](137, 80, 78, 71, 13, 10, 26, 10)
$validPng = (Compare-Object $signature $expectedPngSignature).Count -eq 0
if (!$validPng) {
  throw 'ST-20 screenshot is not a valid PNG.'
}

$recoveryTap = Get-BoundsCenter $discoveryCta.bounds
Invoke-Adb shell input tap $recoveryTap.x $recoveryTap.y | Out-Null
Start-Sleep -Seconds 3
$recovery = Dump-Ui 'day72-st20-recovery.xml' 'day72-st20-recovery.xml'
$recoveryTitle = Find-Node $recovery $recoveryTitlePattern
$recoveryMyRequests = Find-Node $recovery $myRequestsPattern
if (!$recoveryTitle -or !$recoveryMyRequests) {
  throw 'The ST-20 discovery CTA did not recover the Adoption deck.'
}

$appPid = (Invoke-Adb shell pidof $package | Select-Object -Last 1).Trim()
$appLog = if ($appPid) {
  @(Invoke-Adb logcat -d "--pid=$appPid" -t 2000)
} else {
  @()
}
$fatalPatterns = @(
  'FATAL EXCEPTION',
  'Fatal signal',
  'ANR in com.pawmate.pawmate_mobile'
)
$fatalLines = @(
  $appLog |
    Where-Object {
      $line = $_
      $fatalPatterns | Where-Object { $line -match $_ }
    }
)
$deviceApi = (Invoke-Adb shell getprop ro.build.version.sdk |
  Select-Object -Last 1).Trim()
$deviceAbi = (Invoke-Adb shell getprop ro.product.cpu.abi |
  Select-Object -Last 1).Trim()
$wmSize = (Invoke-Adb shell wm size | Select-Object -Last 1).Trim()
$wmDensity = (Invoke-Adb shell wm density | Select-Object -Last 1).Trim()

$result = [ordered]@{
  schemaVersion = 1
  day = 72
  status = if ($fatalLines.Count -eq 0) { 'PASS' } else { 'FAIL' }
  startedAt = $startedAt.ToString('o')
  finishedAt = (Get-Date).ToString('o')
  exactApk = [ordered]@{
    path = 'output-evidence/day72/pawmate-day72-st20-fixed-android-test-debug.apk'
    bytes = $apkItem.Length
    sha256 = $apkSha
    installCommand = 'adb -s emulator-5554 install -r <exact-apk>'
    installExitCode = 0
    installResult = $installOutput[-1]
  }
  device = [ordered]@{
    serial = $Serial
    api = $deviceApi
    abi = $deviceAbi
    size = $wmSize
    density = $wmDensity
    package = $package
    processId = $appPid
  }
  journeys = @(
    [ordered]@{
      id = 'D72-DEVICE-01'
      path = 'Home -> Adoption'
      status = 'PASS'
      proof = 'output-evidence/day72/day72-device-home.xml'
    },
    [ordered]@{
      id = 'D72-DEVICE-02'
      path = 'Adoption -> My Adoption Requests -> ST-20'
      status = 'PASS'
      proof = 'output-evidence/day72/day72-st20-exact.xml'
    },
    [ordered]@{
      id = 'D72-DEVICE-03'
      path = 'ST-20 discovery CTA -> Adoption'
      status = 'PASS'
      proof = 'output-evidence/day72/day72-st20-recovery.xml'
    }
  )
  st20 = [ordered]@{
    title = $titleText
    emptyStatePresent = $true
    exactCta = $discoveryText
    requestCardCount = $requestCardCount
    screenshot = [ordered]@{
      path = 'output-evidence/day72/day72-st20-exact.png'
      bytes = $screenshot.Length
      sha256 = (Get-FileHash -LiteralPath $screenshot.FullName -Algorithm SHA256).
        Hash.ToLowerInvariant()
      validPng = $validPng
    }
  }
  fatalAnrSignatureCount = $fatalLines.Count
  fatalAnrSignatures = $fatalLines
  containsTestDataOnly = $true
  tokenStored = $false
  passwordStored = $false
}
[System.IO.File]::WriteAllText(
  $resultPath,
  "$($result | ConvertTo-Json -Depth 8)$([Environment]::NewLine)",
  [System.Text.UTF8Encoding]::new($false)
)
$result | ConvertTo-Json -Depth 8
if ($result.status -ne 'PASS') {
  exit 1
}
