param(
  [Parameter(Mandatory)][string]$RunId,
  [ValidateSet('Desktop', 'Android')][string]$Stage = 'Desktop',
  [switch]$ResumeAndroid
)
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $false
$root = (Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path
if ($RunId -notmatch '^closure-\d{8}-\d{6}$') { throw 'Invalid Day106 run ID.' }
$run = (Resolve-Path -LiteralPath (Join-Path $root "output-evidence/ui-v033-v034-runtime/day-106/$RunId")).Path
$baseline = Get-Content -LiteralPath (Join-Path $run 'baseline.json') -Raw -Encoding utf8 | ConvertFrom-Json
$resultsPath = Join-Path $run 'command-results.json'
$commands = [Collections.Generic.List[object]]::new()
if (Test-Path -LiteralPath $resultsPath) {
  foreach ($c in (Get-Content -LiteralPath $resultsPath -Raw -Encoding utf8 | ConvertFrom-Json).commands) { $commands.Add($c) }
}
function Write-Json([string]$File, $Value) {
  [IO.File]::WriteAllText($File, ($Value | ConvertTo-Json -Depth 12) + "`n", [Text.UTF8Encoding]::new($false))
}
function Save-Commands {
  Write-Json $resultsPath @{run_id=$RunId; commands=@($commands.ToArray())}
}
function Run-Command([string]$Id, [string]$Exe, [string[]]$Arguments, [string]$WorkingDir, [string[]]$Patterns = @()) {
  if (@($commands | Where-Object id -eq $Id).Count) { throw "Already attempted $Id; do not overwrite first failure." }
  $out = Join-Path $run "$Id.stdout.log"
  $err = Join-Path $run "$Id.stderr.log"
  $started = (Get-Date).ToUniversalTime().ToString('o')
  Write-Output "DAY106_START $Id"
  Push-Location $WorkingDir
  try { & $Exe @Arguments 1> $out 2> $err; $exitCode = $LASTEXITCODE } finally { Pop-Location }
  $item = [ordered]@{id=$Id; command=@($Exe)+$Arguments; cwd=$WorkingDir; started_at=$started; finished_at=(Get-Date).ToUniversalTime().ToString('o'); exit_code=$exitCode; stdout="output-evidence/ui-v033-v034-runtime/day-106/$RunId/$Id.stdout.log"; stderr="output-evidence/ui-v033-v034-runtime/day-106/$RunId/$Id.stderr.log"; required_patterns=$Patterns}
  $commands.Add($item); Save-Commands
  if ($exitCode -ne 0) { throw "$Id failed with exit $exitCode; first failure saved." }
  $text = [IO.File]::ReadAllText($out) + [IO.File]::ReadAllText($err)
  foreach ($pattern in $Patterns) { if ($text -notmatch $pattern) { throw "$Id missing oracle: $pattern" } }
  Write-Output "DAY106_PASS $Id"
}

$flutter = 'D:/flutter/bin/flutter.bat'
if (-not (Test-Path -LiteralPath $flutter)) { throw 'Frozen whitespace-safe Flutter launcher unavailable.' }
$sdk = 'C:/Users/duongnx/AppData/Local/Android/Sdk'
$adb = Join-Path $sdk 'platform-tools/adb.exe'
$emulator = Join-Path $sdk 'emulator/emulator.exe'
$serial = 'emulator-5556'
$ownedAlias = $false
$previousLocation = Get-Location
try {
  if (Test-Path 'P:/') { throw 'P: already exists; refusing to replace an unrelated mapping.' }
  & subst.exe P: 'D:/My Playground'
  if ($LASTEXITCODE -ne 0 -or -not (Test-Path 'P:/PawMate/mobile/pubspec.yaml')) { throw 'Scoped P: mapping failed.' }
  $ownedAlias = $true
  if ($Stage -eq 'Desktop') {
    $mobileFiles = @(
      'test/features/rescue',
      'test/features/preferences/day61_rescue_comment_privacy_consumer_test.dart',
      'test/visual/day44_rescue_map_golden_test.dart',
      'test/visual/day45_rescue_comment_golden_test.dart',
      'test/visual/day46_rescue_status_discussion_golden_test.dart',
      'test/visual/ui_v031_rescue_case_detail_golden_test.dart',
      'test/visual/ui_v031_rescue_create_golden_test.dart',
      'test/visual/ui_v031_rescue_live_golden_test.dart',
      'test/visual/ui_v031_rescue_staged_golden_test.dart',
      'test/visual/day100_rescue_home_collapse_expand_golden_test.dart',
      'test/visual/day101_selected_marker_golden_test.dart',
      'test/visual/day102_report_review_golden_test.dart',
      'test/visual/day103_location_picker_golden_test.dart'
    )
    # Expanded concurrent output samples only the last active test; it is not a
    # per-suite coverage record. JSON emits every suite and the terminal result.
    Run-Command 'mobile-focused' $flutter (@('test','--no-pub','--reporter','json')+$mobileFiles) 'P:/PawMate/mobile' @('"success":true','day103_location_service_test.dart','day103_location_picker_test.dart','day104_rescue_sync_feature_flag_test.dart','day61_rescue_comment_privacy_consumer_test.dart')
    Run-Command 'mobile-analyze' $flutter @('analyze','--no-pub') 'P:/PawMate/mobile' @('No issues found!')
    $backendFiles = @('tests/rescue.write.service.test.ts','tests/rescue.write.routes.test.ts','tests/rescue.routes.test.ts','tests/rescue.repository.test.ts','tests/rescue.read.service.test.ts','tests/rescue.read.repository.test.ts','tests/rescue.location-privacy.test.ts','tests/rescue.media.storage.test.ts','tests/rescue.media.service.test.ts','tests/rescue-media-sanitizer.test.ts','tests/day38.rescue.contract.test.ts','tests/day103.location-privacy.test.ts')
    Run-Command 'backend-focused' (Get-Command npm.cmd).Source (@('test','--','--runTestsByPath')+$backendFiles) (Join-Path $root 'backend') @('148 passed, 148 total','12 passed, 12 total')
    foreach ($mode in @(
      @{id='off';browse='false';create='false';expected='off'},
      @{id='create-only';browse='false';create='true';expected='off'},
      @{id='browse';browse='true';create='false';expected='browse'},
      @{id='full';browse='true';create='true';expected='full'}
    )) {
      Run-Command "flag-$($mode.id)" $flutter @('test','--no-pub','--reporter','expanded',"--dart-define=PAWMATE_RESCUE_BROWSE_ENABLED=$($mode.browse)","--dart-define=PAWMATE_RESCUE_CREATE_ENABLED=$($mode.create)","--dart-define=DAY104_EXPECTED_FLAG_MODE=$($mode.expected)",'test/features/rescue/day104_rescue_sync_feature_flag_test.dart') 'P:/PawMate/mobile' @('D104-FLAG-01E','\+7: All tests passed!')
    }
  } else {
    $devices = (& $adb devices -l) -join "`n"
    if ($LASTEXITCODE -ne 0 -or (($devices -match [regex]::Escape($serial)) -and -not $ResumeAndroid)) { throw '5556 is occupied or ADB unavailable.' }
    $avdSource = 'C:/Users/duongnx/.android/avd/PawMate_API_35.avd/config.ini'
    $avdIni = 'C:/Users/duongnx/.android/avd/PawMate_API_35.ini'
    if ($ResumeAndroid) {
      if (Test-Path -LiteralPath (Join-Path $run 'environment-correction.json')) {throw 'Environment correction exhausted.'}
      $existingOwner=Get-Content -LiteralPath (Join-Path $run 'device-owner.json') -Raw | ConvertFrom-Json
      $existingProcess=Get-CimInstance Win32_Process -Filter "ProcessId=$($existingOwner.pid)"
      if (-not $existingProcess -or $existingProcess.CommandLine -ne $existingOwner.command_line -or [Math]::Abs(([DateTimeOffset]$existingProcess.CreationDate - [DateTimeOffset]::Parse([string]$existingOwner.start_time)).TotalMilliseconds) -ge 1000) {throw 'Resume ownership mismatch.'}
      foreach ($name in @('device-result','cleanup-validation')) {Copy-Item -LiteralPath (Join-Path $run "$name.json") -Destination (Join-Path $run "$name.first-failure.json") -ErrorAction Stop}
      Copy-Item -LiteralPath (Join-Path $run 'adb.stderr.log') -Destination (Join-Path $run 'adb.first-failure.stderr.log')
      Write-Json (Join-Path $run 'environment-correction.json') @{classification='DATA_OR_ENV_FAILURE';cause='ADB temporarily offline while pulling immutable installed production APK';correction='Wait for stable owned transport and resume once without resetting shared ADB';started_at=(Get-Date).ToUniversalTime().ToString('o')}
    }
    $original = if ($ResumeAndroid) {Get-Content -LiteralPath (Join-Path $run 'original-avd-before.json') -Raw | ConvertFrom-Json} else {@($avdSource,$avdIni) | ForEach-Object { @{path=$_;sha256=(Get-FileHash -LiteralPath $_ -Algorithm SHA256).Hash;bytes=(Get-Item -LiteralPath $_).Length} }}
    $originalAvdDir = Split-Path -Parent $avdSource
    $originalMetadata = if ($ResumeAndroid) {Get-Content -LiteralPath (Join-Path $run 'original-avd-metadata-before.json') -Raw | ConvertFrom-Json -DateKind String} else {@(Get-ChildItem -LiteralPath $originalAvdDir -File -Recurse | Sort-Object FullName | ForEach-Object {
      @{path=$_.FullName;bytes=$_.Length;last_write_utc=$_.LastWriteTimeUtc.ToString('o')}
    })}
    if (-not $ResumeAndroid) {Write-Json (Join-Path $run 'original-avd-metadata-before.json') $originalMetadata; Write-Json (Join-Path $run 'original-avd-before.json') $original}
    $cloneHome = Join-Path $run 'avd-home'
    $cloneName = 'PawMate_D106_API_35'
    $cloneDir = Join-Path $cloneHome "$cloneName.avd"
    if ((Test-Path -LiteralPath (Join-Path $run 'device-owner.json')) -and -not $ResumeAndroid) { throw 'Device already attempted; first attempt is immutable.' }
    if ($ResumeAndroid) {
      $owner=Get-Content -LiteralPath (Join-Path $run 'device-owner.json') -Raw | ConvertFrom-Json -AsHashtable -DateKind String
      $proc=Get-Process -Id $owner.pid
    } else {
    New-Item -ItemType Directory -Path $cloneDir -Force | Out-Null
    $config = [IO.File]::ReadAllText($avdSource)
    $config = [regex]::Replace($config,'(?mi)^\s*(avd\.id|AvdId)\s*=.*$',"avd.id=$cloneName")
    $config = [regex]::Replace($config,'(?mi)^\s*(avd\.name|avd\.ini\.displayname)\s*=.*$',"avd.name=$cloneName")
    [IO.File]::WriteAllText((Join-Path $cloneDir 'config.ini'),$config,[Text.UTF8Encoding]::new($false))
    [IO.File]::WriteAllText((Join-Path $cloneHome "$cloneName.ini"),"avd.ini.encoding=UTF-8`npath=$($cloneDir.Replace('\','/'))`ntarget=android-35`n",[Text.UTF8Encoding]::new($false))
    $hadAvdHome = Test-Path Env:ANDROID_AVD_HOME
    $oldAvdHome = $env:ANDROID_AVD_HOME
    try {
      $env:ANDROID_AVD_HOME = $cloneHome
      $proc = Start-Process -FilePath $emulator -ArgumentList @('-avd',$cloneName,'-port','5556','-no-snapshot-load','-no-snapshot-save','-no-boot-anim','-gpu','swiftshader_indirect','-wipe-data','-no-window') -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $run 'emulator.stdout.log') -RedirectStandardError (Join-Path $run 'emulator.stderr.log')
      Start-Sleep -Milliseconds 300
      $identity = Get-CimInstance Win32_Process -Filter "ProcessId=$($proc.Id)"
      if (-not $identity) { throw 'Owned emulator exited before ownership capture.' }
      $owner = @{pid=$proc.Id;start_time=$identity.CreationDate.ToString('o');command_line=$identity.CommandLine;serial=$serial;clone_path=$cloneHome}
      Write-Json (Join-Path $run 'device-owner.json') $owner
    } finally { if ($hadAvdHome) { $env:ANDROID_AVD_HOME=$oldAvdHome } else { Remove-Item Env:ANDROID_AVD_HOME -ErrorAction SilentlyContinue } }
    }
    $deviceResult = @{status='FAIL';api='';crash_scan=@{status='NOT_RUN'};production_installed_sha256=''}
    $settingsBefore = if ($ResumeAndroid) {Get-Content -LiteralPath (Join-Path $run 'settings-before.json') -Raw | ConvertFrom-Json -AsHashtable} else {$null}
    function Adb([string[]]$Arguments) {
      $value = (& $adb -s $serial @Arguments 2>> (Join-Path $run 'adb.stderr.log')) -join "`n"
      if ($LASTEXITCODE -ne 0) { throw "ADB failed: $($Arguments -join ' ')" }
      return $value.Trim()
    }
    function Snapshot-Settings {
      return [ordered]@{font_scale=Adb @('shell','settings','get','system','font_scale');accessibility_enabled=Adb @('shell','settings','get','secure','accessibility_enabled');enabled_accessibility_services=Adb @('shell','settings','get','secure','enabled_accessibility_services');touch_exploration_enabled=Adb @('shell','settings','get','secure','touch_exploration_enabled');location_enabled=Adb @('shell','cmd','location','is-location-enabled');wifi=Adb @('shell','settings','get','global','wifi_on')}
    }
    function Capture([string]$Name) {
      $null = Adb @('shell','screencap','-p',"/sdcard/d106-$Name.png")
      $null = Adb @('pull',"/sdcard/d106-$Name.png",(Join-Path $run "$Name.png"))
      $null = Adb @('shell','uiautomator','dump',"/sdcard/d106-$Name.xml")
      $null = Adb @('pull',"/sdcard/d106-$Name.xml",(Join-Path $run "$Name.xml"))
    }
    try {
      $deadline = [DateTimeOffset]::UtcNow.AddMinutes(3)
      $boot = ''
      do {
        $boot = ((& $adb -s $serial shell getprop sys.boot_completed 2>$null) -join '').Trim()
        if ($LASTEXITCODE -eq 0 -and $boot -eq '1') { break }
        if ($proc.HasExited) { throw 'Owned emulator exited while booting.' }
        Start-Sleep -Seconds 2
      } while ([DateTimeOffset]::UtcNow -lt $deadline)
      if ($boot -ne '1') { throw 'Boot exceeded 3 minutes.' }
      if ($ResumeAndroid) {
        $stableDeadline=[DateTimeOffset]::UtcNow.AddSeconds(45)
        $stable=0
        do {
          $state=((& $adb -s $serial get-state 2>$null)-join '').Trim()
          if ($LASTEXITCODE -eq 0 -and $state -eq 'device') {$stable++} else {$stable=0}
          if ($stable -ge 10) {break}
          Start-Sleep -Milliseconds 500
        } while ([DateTimeOffset]::UtcNow -lt $stableDeadline)
        if ($stable -lt 10) {throw 'Owned ADB transport did not stabilize in 45 seconds.'}
      }
      $null = Adb @('shell','input','keyevent','82')
      $deviceResult.api = Adb @('shell','getprop','ro.build.version.sdk')
      if ($deviceResult.api -ne '35') { throw 'Wrong Android API.' }
      if (-not $ResumeAndroid) {$settingsBefore = Snapshot-Settings; Write-Json (Join-Path $run 'settings-before.json') $settingsBefore}
      Write-Json (Join-Path $run 'device-baseline.json') @{serial=$serial;api=$deviceResult.api;boot=$boot;fingerprint=Adb @('shell','getprop','ro.build.fingerprint');captured_at=(Get-Date).ToUniversalTime().ToString('o')}
      $null = Adb @('logcat','-c')
      $apk = Join-Path $root $baseline.production_apk.path
      $null = Adb @('install','-r','-t',$apk)
      $installedPath = (Adb @('shell','pm','path','com.pawmate.pawmate_mobile')) -replace '^package:',''
      if ($installedPath -match "`n") { throw 'Unexpected split APK paths.' }
      $null = Adb @('pull',$installedPath,(Join-Path $run 'production-installed.apk'))
      $deviceResult.production_installed_sha256 = (Get-FileHash -LiteralPath (Join-Path $run 'production-installed.apk') -Algorithm SHA256).Hash.ToLowerInvariant()
      if ($deviceResult.production_installed_sha256 -ne $baseline.production_apk.sha256) { throw 'Installed production APK drift.' }
      $null = Adb @('shell','am','force-stop','com.pawmate.pawmate_mobile')
      $launch = Adb @('shell','am','start','-W','-n','com.pawmate.pawmate_mobile/.MainActivity')
      [IO.File]::WriteAllText((Join-Path $run 'production-launch.txt'),$launch)
      if ($launch -notmatch 'Status: ok') { throw 'Production cold launch not successful.' }
      $deadline = [DateTimeOffset]::UtcNow.AddSeconds(20)
      do { $pidText=Adb @('shell','pidof','com.pawmate.pawmate_mobile'); if ($pidText) {break}; Start-Sleep -Milliseconds 500 } while ([DateTimeOffset]::UtcNow -lt $deadline)
      if (-not $pidText) { throw 'Production process absent.' }
      Start-Sleep -Seconds 3
      Capture 'production'
      Run-Command 'android-journey' $flutter @('test','--no-pub','--reporter','expanded','-d',$serial,'integration_test/day105_rescue_readonly_device_test.dart') 'P:/PawMate/mobile' @('exact selected case','\+1: All tests passed!')
      Capture 'journey'
      Run-Command 'android-large-text' $flutter @('test','--no-pub','--reporter','expanded','-d',$serial,'integration_test/ui_a11y_rescue_home_large_text_device_test.dart') 'P:/PawMate/mobile' @('text scale 2','\+1: All tests passed!')
      Capture 'large-text'
      $logcat = Adb @('logcat','-d','-v','threadtime')
      [IO.File]::WriteAllText((Join-Path $run 'device.logcat.txt'),$logcat,[Text.UTF8Encoding]::new($false))
      $fatal = [regex]::Matches($logcat,'(?im)^.*(?:FATAL EXCEPTION|ANR in |MissingPluginException|PlatformException|Unhandled Exception|\[ERROR:flutter/).*$')
      $deviceResult.crash_scan=@{status=if ($fatal.Count -eq 0) {'PASS'} else {'FAIL'};matches=$fatal.Count;lines=@($fatal | ForEach-Object Value)}
      if ($fatal.Count) { throw 'Device fatal/platform-channel scan failed.' }
      $deviceResult.status='PASS'
    } finally {
      Write-Json (Join-Path $run 'device-result.json') $deviceResult
      $cleanup = @{status='FAIL';owner=$owner;settings_restored=$false;serial_stopped=$false;source_avd_unchanged=$false;clone_removed=$false}
      try {
        $current = Get-CimInstance Win32_Process -Filter "ProcessId=$($owner.pid)"
        if (-not $current -or $current.CommandLine -ne $owner.command_line -or [Math]::Abs(([DateTimeOffset]$current.CreationDate - [DateTimeOffset]::Parse($owner.start_time)).TotalMilliseconds) -ge 1000) { throw 'Process ownership mismatch; refusing shutdown.' }
        if ($settingsBefore) {
          foreach ($row in @(@('system','font_scale'),@('secure','accessibility_enabled'),@('secure','enabled_accessibility_services'),@('secure','touch_exploration_enabled'))) {
            $v=$settingsBefore[$row[1]]
            if ($v -eq 'null') {$null=Adb @('shell','settings','delete',$row[0],$row[1])} else {$null=Adb @('shell','settings','put',$row[0],$row[1],$v)}
          }
          $null=Adb @('shell','cmd','location','set-location-enabled',$settingsBefore.location_enabled)
          $null=Adb @('shell','svc','wifi',$(if ($settingsBefore.wifi -eq '1') {'enable'} else {'disable'}))
          $settingsAfter=Snapshot-Settings
          Write-Json (Join-Path $run 'settings-after.json') $settingsAfter
          $cleanup.settings_restored=($settingsBefore | ConvertTo-Json -Compress) -eq ($settingsAfter | ConvertTo-Json -Compress)
        }
        $null=Adb @('emu','kill')
        $deadline=[DateTimeOffset]::UtcNow.AddSeconds(30)
        do {Start-Sleep -Milliseconds 500; $d=(& $adb devices)-join "`n"} while ($d -match [regex]::Escape($serial) -and [DateTimeOffset]::UtcNow -lt $deadline)
        $cleanup.serial_stopped=$d -notmatch [regex]::Escape($serial)
        $remainingOwner=Get-CimInstance Win32_Process -Filter "ProcessId=$($owner.pid)"
        $cleanup.owner_process_stopped=$null -eq $remainingOwner -or $remainingOwner.CommandLine -ne $owner.command_line
        $cleanup.source_avd_unchanged=@($original | Where-Object {(Get-FileHash -LiteralPath $_.path -Algorithm SHA256).Hash -ne $_.sha256}).Count -eq 0
        $afterMetadata = @(Get-ChildItem -LiteralPath $originalAvdDir -File -Recurse | Sort-Object FullName | ForEach-Object {
          @{path=$_.FullName;bytes=$_.Length;last_write_utc=$_.LastWriteTimeUtc.ToString('o')}
        })
        Write-Json (Join-Path $run 'original-avd-metadata-after.json') $afterMetadata
        $cleanup.source_avd_metadata_unchanged=$originalMetadata.Count -eq $afterMetadata.Count -and @($originalMetadata | Where-Object {
          $before=$_; $after=$afterMetadata | Where-Object path -eq $before.path
          -not $after -or $after.bytes -ne $before.bytes -or $after.last_write_utc -ne $before.last_write_utc
        }).Count -eq 0
        $cleanup.source_avd_unchanged=$cleanup.source_avd_unchanged -and $cleanup.source_avd_metadata_unchanged
        $target=[IO.Path]::GetFullPath($cloneHome)
        if ($target -ne [IO.Path]::GetFullPath((Join-Path $run 'avd-home')) -or -not $target.StartsWith($run+[IO.Path]::DirectorySeparatorChar,[StringComparison]::OrdinalIgnoreCase)) {throw 'Clone path escaped run.'}
        if ($cleanup.serial_stopped) {Remove-Item -LiteralPath $target -Recurse -Force}
        $cleanup.clone_removed=-not (Test-Path -LiteralPath $target)
        if ($cleanup.settings_restored -and $cleanup.serial_stopped -and $cleanup.owner_process_stopped -and $cleanup.source_avd_unchanged -and $cleanup.clone_removed) {$cleanup.status='PASS'}
      } finally {Write-Json (Join-Path $run 'cleanup-validation.json') $cleanup}
      if ($cleanup.status -ne 'PASS') {throw 'Day106 cleanup failed.'}
    }
  }
} finally {
  Set-Location $previousLocation
  if ($ownedAlias) { & subst.exe P: /D; if ($LASTEXITCODE -ne 0 -or (Test-Path 'P:/')) {throw 'Owned alias cleanup failed.'} }
  if (Test-Path -LiteralPath (Join-Path $run 'cleanup-validation.json')) {
    $c=Get-Content -LiteralPath (Join-Path $run 'cleanup-validation.json') -Raw | ConvertFrom-Json
    $c | Add-Member -NotePropertyName p_alias_absent -NotePropertyValue (-not (Test-Path 'P:/')) -Force
    if (-not $c.p_alias_absent) {$c.status='FAIL'}
    Write-Json (Join-Path $run 'cleanup-validation.json') $c
  }
}
