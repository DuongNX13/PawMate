param([Parameter(Mandatory)][switch]$FreshClone)
$ErrorActionPreference = 'Stop'
if ($PSVersionTable.PSEdition -ne 'Desktop' -or $PSVersionTable.PSVersion -lt [Version]'5.1') {
  throw 'Use Windows PowerShell 5.1: the bootstrap receipt compares timestamp strings'
}
. "$PSScriptRoot/DeviceBootstrap.ps1"

$root = [IO.Path]::GetFullPath("$PSScriptRoot/../../..")
$run = 'closure-20261119-pet-edit-marker-probe-c1'
$out = "$root/output-evidence/ui-v033-v034-runtime/day-122/$run"
$sdk = 'C:/Users/duongnx/AppData/Local/Android/Sdk'
$config = 'C:/Users/duongnx/.android/avd/PawMate_API_35.avd/config.ini'
$configHash = Get-Day122ConfigHash $config
$clone = 'D:/mp/PawMate/_scratch/d122-pet-edit-marker-probe-c1-avd'
$data = "$clone/PawMate_API_35.avd"
$adb = "$sdk/platform-tools/adb.exe"
$serial = 'emulator-5556'
function A([string]$command) { (Invoke-Day122BootstrapAdb $adb "-s $serial $command").Trim() }

if (-not $FreshClone -or (Test-Path -LiteralPath $out) -or (Test-Path -LiteralPath $clone)) {
  throw 'Expected a fresh marker diagnostic clone and evidence root'
}
if ((Invoke-Day122BootstrapAdb $adb 'devices -l') -match '(?m)^emulator-5556\s' -or
    (Get-NetTCPConnection -LocalPort 5556,5557 -State Listen -ErrorAction SilentlyContinue)) {
  throw 'No authority over an occupied serial or port'
}
$null = [IO.Directory]::CreateDirectory($out)
$owner = $null; $cleanup = $null; $failure = $null; $probeExit = $null
try {
  $null = [IO.Directory]::CreateDirectory($data)
  [IO.File]::Copy($config, "$data/config.ini", $false)
  if ((Get-Day122ConfigHash "$data/config.ini") -cne $configHash -or
      @(Get-ChildItem -LiteralPath $data -Force).Count -ne 1) { throw 'Clone is not config-only' }
  [IO.File]::WriteAllLines("$clone/PawMate_API_35.ini", @('avd.ini.encoding=UTF-8',"path=$data",'target=android-35'))
  $flags = @('-avd','PawMate_API_35','-port','5556','-read-only','-no-snapshot-load',
    '-no-snapshot-save','-gpu','swiftshader_indirect','-no-audio','-crash-report-mode','never','-no-window','-datadir',$data)
  $oldHome = $env:ANDROID_AVD_HOME
  try {
    $env:ANDROID_AVD_HOME = $clone
    $owner = Start-Day122OwnedProcess -EvidenceRoot $out -Executable "$sdk/emulator/emulator.exe" -Arguments $flags -Config "$data/config.ini" -Serial $serial -Rollback {
      param($process,$plan) Stop-Day122BootstrapEmulator -Process $process -Plan $plan -Adb $adb
    }
  } finally { $env:ANDROID_AVD_HOME = $oldHome }
  $clock = [Diagnostics.Stopwatch]::StartNew()
  $ready = $false
  while ($clock.Elapsed.TotalSeconds -lt 120) {
    $devices = Invoke-Day122BootstrapAdb $adb 'devices -l'
    if ($devices -match '(?m)^emulator-5556\s+device\s' -and (A 'shell getprop sys.boot_completed') -ceq '1') {
      $ready = $true; break
    }
    if (-not (Get-Process -Id $owner.pid -ErrorAction SilentlyContinue)) { throw 'Emulator exited' }
    Start-Sleep -Milliseconds 800
  }
  if (-not $ready -or (A 'shell getprop ro.build.version.sdk') -cne '35' -or
      ((A 'emu avd name') -replace '\s+', ' ') -cne 'PawMate_API_35 OK') { throw 'AVD not ready or identity mismatch' }
  $plan = [IO.File]::ReadAllText("$out/bootstrap-intent.json") | ConvertFrom-Json
  $null = Get-Day122BootstrapIdentity (Get-Process -Id $owner.pid -ErrorAction Stop) $plan
  & node "$PSScriptRoot/pet-edit-marker-probe.mjs" $out $adb $serial
  $probeExit = $LASTEXITCODE
  if ($probeExit -ne 0) { throw "Marker diagnostic exit $probeExit" }
} catch {
  $failure = $_.Exception.Message
  Write-Warning $failure
} finally {
  if ($owner) {
    try {
      $plan = [IO.File]::ReadAllText("$out/bootstrap-intent.json") | ConvertFrom-Json
      $cleanup = Stop-Day122BootstrapEmulator -Process (Get-Process -Id $owner.pid -ErrorAction Stop) -Plan $plan -Adb $adb
    } catch { $cleanup = @{decision='INCOMPLETE';message=$_.Exception.Message} }
  }
  $unchanged = (Get-Day122ConfigHash $config) -ceq $configHash
  Write-Day122BootstrapJson "$out/device-result.json" @{failure=$failure;probe_exit=$probeExit;
    cleanup=$cleanup;cleanup_pass=[bool]($cleanup -and $cleanup.decision -ceq 'PASS' -and $unchanged);
    original_config_unchanged=$unchanged;clone=$clone;settings_changed=$false;apk_installed=$false}
}
if ($failure -or -not $unchanged -or $cleanup.decision -cne 'PASS') { exit 1 }
