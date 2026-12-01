param([Parameter(Mandatory)][switch]$FreshClone)
$ErrorActionPreference = 'Stop'
if ($PSVersionTable.PSEdition -ne 'Desktop' -or $PSVersionTable.PSVersion -lt [Version]'5.1') {
  throw 'Use Windows PowerShell 5.1: the bootstrap receipt compares timestamp strings'
}
. "$PSScriptRoot/DeviceBootstrap.ps1"
. "$PSScriptRoot/PermissionNetworkReadiness.ps1"
. "$PSScriptRoot/PermissionOfflineSequence.ps1"

$root = [IO.Path]::GetFullPath("$PSScriptRoot/../../..")
$dayRoot = "$root/output-evidence/ui-v033-v034-runtime/day-122"
$previous = "$dayRoot/closure-20261119-pet-edit-native-c2"
$build = "$dayRoot/closure-20261119-pet-edit-ime-probe"
$out = "$build-c1"
$sdk = 'C:/Users/duongnx/AppData/Local/Android/Sdk'
$config = 'C:/Users/duongnx/.android/avd/PawMate_API_35.avd/config.ini'
$configHash = Get-Day122ConfigHash $config
$clone = 'D:/mp/PawMate/_scratch/d122-pet-edit-ime-probe-c1-avd'
$data = "$clone/PawMate_API_35.avd"
$adb = "$sdk/platform-tools/adb.exe"
$serial = 'emulator-5556'
$package = 'com.pawmate.pawmate_mobile'
$flags = @('-avd','PawMate_API_35','-port','5556','-read-only','-no-snapshot-load',
  '-no-snapshot-save','-gpu','swiftshader_indirect','-no-audio','-crash-report-mode','never','-no-window','-datadir',$data)
function A([string]$command) { (Invoke-Day122BootstrapAdb $adb "-s $serial $command").Trim() }
function Save([string]$name, $value) { Write-Day122BootstrapJson "$out/$name.json" $value }
function Readback {
  [ordered]@{
    size = A 'shell wm size'; density = A 'shell wm density'
    font = A 'shell settings get system font_scale'
    accessibility = A 'shell settings get secure accessibility_enabled'
    services = A 'shell settings get secure enabled_accessibility_services'
    exploration = A 'shell settings get secure touch_exploration_enabled'
    wifi = A 'shell settings get global wifi_on'
    airplane = A 'shell settings get global airplane_mode_on'
  }
}
function RestoreSetting([string]$namespace, [string]$key, [string]$value) {
  if ($value -ceq 'null') { $null = A "shell settings delete $namespace $key" }
  elseif ($value -match '^\d+(?:\.\d+)?$') { $null = A "shell settings put $namespace $key $value" }
  else { throw "Unexpected saved value for $key" }
}

$apkReceipt = [IO.File]::ReadAllText("$build/apk.json") | ConvertFrom-Json
if ((Get-Day122ConfigHash "$build/instrumented.apk") -cne $apkReceipt.apk.sha256) { throw 'Build hash mismatch' }
$prior = [IO.File]::ReadAllText("$previous/device-result.json") | ConvertFrom-Json
$marker = [IO.File]::ReadAllText("$dayRoot/closure-20261119-pet-edit-marker-probe-c1/device-result.json") | ConvertFrom-Json
$first = [IO.File]::ReadAllText("$build/device-result.json") | ConvertFrom-Json
if (-not $FreshClone -or -not $prior.cleanup_pass -or
    -not $marker.cleanup_pass -or $marker.probe_exit -ne 0 -or -not $first.cleanup_pass -or
    (Get-Day122ConfigHash "$previous/runtime-result.json") -cne '4c5dbea7da60b7ae6f47327d9a0d361e204cc6e863cdb4581a1514fa4f6156cd' -or
    $apkReceipt.target.path -cne 'mobile/integration_test/day122_pet_edit_ime_probe_test.dart' -or
    (Test-Path -LiteralPath $clone) -or (Test-Path -LiteralPath $out)) {
  throw 'Expected terminal C2 and a fresh bounded IME probe'
}
if ((Invoke-Day122BootstrapAdb $adb 'devices -l') -match '(?m)^emulator-5556\s' -or
    (Get-NetTCPConnection -LocalPort 5556,5557 -State Listen -ErrorAction SilentlyContinue)) {
  throw 'No authority over an occupied serial or port'
}

$owner = $null; $baseline = $null; $restored = $null; $failure = $null; $changed = $false
$cleanup = $null; $restoreFailure = $null; $driverExit = $null
$null = [IO.Directory]::CreateDirectory($out)
try {
  $null = [IO.Directory]::CreateDirectory($data)
  [IO.File]::Copy($config, "$data/config.ini", $false)
  if ((Get-Day122ConfigHash "$data/config.ini") -cne $configHash -or
      @(Get-ChildItem -LiteralPath $data -Force).Count -ne 1) { throw 'Clone is not config-only' }
  [IO.File]::WriteAllLines("$clone/PawMate_API_35.ini", @('avd.ini.encoding=UTF-8',"path=$data",'target=android-35'))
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
  if (-not $ready) { throw 'Emulator boot deadline' }
  $api = A 'shell getprop ro.build.version.sdk'
  $name = (A 'emu avd name') -replace '\s+', ' '
  if ($api -cne '35' -or $name -cne 'PawMate_API_35 OK') { throw 'AVD identity mismatch' }
  $plan = [IO.File]::ReadAllText("$out/bootstrap-intent.json") | ConvertFrom-Json
  $null = Get-Day122BootstrapIdentity (Get-Process -Id $owner.pid -ErrorAction Stop) $plan
  $packages = A "shell pm list packages $package"
  if ($packages) { throw 'AVD already contains PawMate; do not replace or clear it' }
  $baseline = Readback
  if ($baseline.services -notin @('null','') -or $baseline.exploration -notin @('null','0')) {
    throw 'Accessibility is already in use; no settings were changed'
  }
  if ($baseline.wifi -notin @('0','1') -or $baseline.airplane -cne '0') { throw 'Radio baseline not safe to restore' }
  Save 'settings-before' $baseline
  Save 'boot-ready' @{serial=$serial; api=$api; avd=$name; elapsed_ms=$clock.ElapsedMilliseconds}
  $changed = $true
  $radio = [Diagnostics.Stopwatch]::StartNew()
  $radioSamples = [Collections.Generic.List[object]]::new()
  $parameters = @{
    DisableWifi = { $null = A 'shell svc wifi disable' }
    EnableAirplane = { $null = A 'shell cmd connectivity airplane-mode enable' }
    ReadState = { param($ms) Get-Day122OfflineReadiness (A 'shell dumpsys connectivity') (A 'shell settings get global airplane_mode_on') (A 'shell settings get global wifi_on') }
    ReadElapsedMs = { $radio.ElapsedMilliseconds }
    Pause = { param($ms) Start-Sleep -Milliseconds $ms }
    Record = { param($stage,$index,$entry) $radioSamples.Add(@{stage=$stage;index=$index;entry=$entry}) }
  }
  $offline = Invoke-Day122OfflineSequence @parameters
  $offline.samples = $radioSamples.ToArray()
  Save 'offline' $offline
  if (-not $offline.accepted) { throw 'Offline state unverified; no QA installation' }
  $null = A 'shell wm size 960x1704'
  $null = A 'shell wm density 480'
  $null = A 'shell settings put system font_scale 2.0'
  if ($baseline.accessibility -ne '0') { $null = A 'shell settings put secure accessibility_enabled 0' }
  $active = Readback
  Save 'settings-active' $active
  if ($active.size -notmatch 'Override size: 960x1704' -or $active.density -notmatch 'Override density: 480' -or
      $active.font -cne '2.0' -or $active.accessibility -cne '0') { throw 'Test metrics not effective' }
  & node "$PSScriptRoot/pet-edit-native.mjs" --fresh-clone
  $driverExit = $LASTEXITCODE
  if ($driverExit -ne 0) { throw "Pet Edit runtime exit $driverExit" }
} catch {
  $failure = $_.Exception.Message
  Write-Warning $failure
} finally {
  if ($owner) {
    try {
      if ($changed) {
        $priorSize = [regex]::Match($baseline.size, 'Override size: (\d+x\d+)')
        $priorDensity = [regex]::Match($baseline.density, 'Override density: (\d+)')
        $size = if ($priorSize.Success) { $priorSize.Groups[1].Value } else { 'reset' }
        $density = if ($priorDensity.Success) { $priorDensity.Groups[1].Value } else { 'reset' }
        $null = A "shell wm size $size"
        $null = A "shell wm density $density"
        RestoreSetting 'system' 'font_scale' $baseline.font
        RestoreSetting 'secure' 'accessibility_enabled' $baseline.accessibility
        $null = A 'shell cmd connectivity airplane-mode disable'
        $action = if ($baseline.wifi -eq '1') { 'enable' } else { 'disable' }
        $null = A "shell svc wifi $action"
        $restoreClock = [Diagnostics.Stopwatch]::StartNew()
        do {
          $restored = Readback
          if (($baseline | ConvertTo-Json -Compress) -ceq ($restored | ConvertTo-Json -Compress)) { break }
          Start-Sleep -Milliseconds 350
        } while ($restoreClock.ElapsedMilliseconds -lt 12000)
        if (($baseline | ConvertTo-Json -Compress) -cne ($restored | ConvertTo-Json -Compress)) { throw 'Settings readback differs from original state' }
        if (A "shell pm list packages $package") { $null = A "uninstall $package" }
        if (A "shell pm list packages $package") { throw 'QA package remains installed' }
      }
    } catch { $restoreFailure = $_.Exception.Message }
    try {
      $plan = [IO.File]::ReadAllText("$out/bootstrap-intent.json") | ConvertFrom-Json
      $cleanup = Stop-Day122BootstrapEmulator -Process (Get-Process -Id $owner.pid -ErrorAction Stop) -Plan $plan -Adb $adb
      $cleanup.settings_changed = [bool]$changed
    } catch { $cleanup = @{decision='INCOMPLETE';message=$_.Exception.Message} }
  }
  $originalUnchanged = (Get-Day122ConfigHash $config) -ceq $configHash
  $done = $cleanup -and $cleanup.decision -ceq 'PASS' -and -not $restoreFailure -and $originalUnchanged
  Save 'device-result' @{failure=$failure; driver_exit=$driverExit; before=$baseline; restored=$restored;
    restore_failure=$restoreFailure; cleanup=$cleanup; cleanup_pass=[bool]$done;
    original_config_unchanged=$originalUnchanged; clone=$clone; talkback=$false}
}
if ($failure -or -not $done) { exit 1 }
