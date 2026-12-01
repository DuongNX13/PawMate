$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest

$FlutterArgs = @($args)
$Preflight = $FlutterArgs.Count -eq 1 -and $FlutterArgs[0] -eq '-Preflight'
if (!$Preflight -and $FlutterArgs -contains '-Preflight') {
  throw '-Preflight must be used without Flutter arguments.'
}
$AndroidPubGet = $FlutterArgs.Count -ge 1 -and $FlutterArgs[0] -eq 'android-pub-get'
if ($AndroidPubGet) {
  $FlutterArgs = @('pub', 'get') + @($FlutterArgs | Select-Object -Skip 1)
}

function Test-FlutterLauncher {
  param([Parameter(Mandatory = $true)][string]$Path)

  if ([string]::IsNullOrWhiteSpace($Path) -or $Path -match '\s') {
    return $false
  }

  if (!(Test-Path -LiteralPath $Path -PathType Leaf)) {
    return $false
  }

  $flutterRoot = Split-Path -Parent (Split-Path -Parent $Path)
  $dart = Join-Path $flutterRoot 'bin\cache\dart-sdk\bin\dart.exe'
  return Test-Path -LiteralPath $dart -PathType Leaf
}

$explicitLauncher = $env:PAWMATE_FLUTTER_BIN
if ($explicitLauncher) {
  if (!(Test-FlutterLauncher -Path $explicitLauncher)) {
    throw 'PAWMATE_FLUTTER_BIN must point to a Flutter launcher and its full path must not contain whitespace.'
  }
  $selectedLauncher = $explicitLauncher
} else {
  $driveRoot = Split-Path -Qualifier (Resolve-Path (Join-Path $PSScriptRoot '..\..'))
  $resolvedCommand = Get-Command flutter.bat, flutter -ErrorAction SilentlyContinue |
    Select-Object -First 1 -ExpandProperty Source
  $candidates = @(
    $resolvedCommand
    (Join-Path $driveRoot 'flutter\bin\flutter.bat')
    (Join-Path $driveRoot 'mp\tools\flutter\bin\flutter.bat')
  ) | Where-Object { $_ } | Select-Object -Unique

  $selectedLauncher = $candidates |
    Where-Object { Test-FlutterLauncher -Path $_ } |
    Select-Object -First 1

  if (!$selectedLauncher) {
    $resolvedHint = if ($resolvedCommand) { $resolvedCommand } else { '<not found>' }
    throw "No whitespace-safe Flutter launcher was found. Current launcher: $resolvedHint. Set PAWMATE_FLUTTER_BIN to a no-space alias before running PawMate gates."
  }
}

$flutterRoot = Split-Path -Parent (Split-Path -Parent $selectedLauncher)
$dartPath = Join-Path $flutterRoot 'bin\cache\dart-sdk\bin\dart.exe'
Write-Output "PAWMATE_FLUTTER_LAUNCHER=$selectedLauncher"
Write-Output "PAWMATE_FLUTTER_DART=$dartPath"
Write-Output 'PAWMATE_FLUTTER_PATH_SAFE=true'

if ($Preflight) {
  exit 0
}

if (!$FlutterArgs -or $FlutterArgs.Count -eq 0) {
  throw 'Provide Flutter arguments, use android-pub-get, or use -Preflight.'
}

if ($AndroidPubGet) {
  $hadWindowsOverride = Test-Path Env:FLUTTER_WINDOWS
  $previousWindowsOverride = $env:FLUTTER_WINDOWS
  $hadLinuxOverride = Test-Path Env:FLUTTER_LINUX
  $previousLinuxOverride = $env:FLUTTER_LINUX
  try {
    $env:FLUTTER_WINDOWS = 'false'
    $env:FLUTTER_LINUX = 'false'
    Write-Output 'PAWMATE_FLUTTER_WINDOWS_DESKTOP=false (process-only)'
    Write-Output 'PAWMATE_FLUTTER_LINUX_DESKTOP=false (process-only)'
    & $selectedLauncher @FlutterArgs
    $flutterExitCode = $LASTEXITCODE
  } finally {
    if ($hadWindowsOverride) {
      $env:FLUTTER_WINDOWS = $previousWindowsOverride
    } else {
      Remove-Item Env:FLUTTER_WINDOWS -ErrorAction SilentlyContinue
    }
    if ($hadLinuxOverride) {
      $env:FLUTTER_LINUX = $previousLinuxOverride
    } else {
      Remove-Item Env:FLUTTER_LINUX -ErrorAction SilentlyContinue
    }
  }
  exit $flutterExitCode
}

$hadNativeErrorPreference = Test-Path Variable:PSNativeCommandUseErrorActionPreference
$previousNativeErrorPreference = if ($hadNativeErrorPreference) {
  $PSNativeCommandUseErrorActionPreference
} else {
  $null
}
try {
  # Flutter reports ordinary tool failures on stderr. Keep those as raw output
  # and propagate its exit code instead of converting stderr into a terminating
  # PowerShell exception that prevents callers from writing failure evidence.
  $PSNativeCommandUseErrorActionPreference = $false
  & $selectedLauncher @FlutterArgs
  $flutterExitCode = $LASTEXITCODE
} finally {
  if ($hadNativeErrorPreference) {
    $PSNativeCommandUseErrorActionPreference = $previousNativeErrorPreference
  } else {
    Remove-Variable PSNativeCommandUseErrorActionPreference `
      -ErrorAction SilentlyContinue
  }
}
exit $flutterExitCode
