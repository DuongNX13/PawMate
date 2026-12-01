param(
  [Parameter(Mandatory)][string]$RunId,
  [ValidateSet('Desktop','Android')][string]$Stage = 'Desktop',
  [switch]$ResumeAndroid
)
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $false
$root = (Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path
if ($RunId -notmatch '^closure-\d{8}-\d{6}$') { throw 'Invalid Day107 run ID.' }
$run = (Resolve-Path -LiteralPath (Join-Path $root "output-evidence/ui-v033-v034-runtime/day-107/$RunId")).Path
$baseline = Get-Content -LiteralPath (Join-Path $run 'baseline.json') -Raw -Encoding utf8 | ConvertFrom-Json
$resultsPath = Join-Path $run 'command-results.json'
$commands = [Collections.Generic.List[object]]::new()
if (Test-Path -LiteralPath $resultsPath) {
  foreach ($item in (Get-Content -LiteralPath $resultsPath -Raw -Encoding utf8 | ConvertFrom-Json).commands) { $commands.Add($item) }
}
function Write-Json([string]$Path, $Value) {
  [IO.File]::WriteAllText($Path, ($Value | ConvertTo-Json -Depth 16) + "`n", [Text.UTF8Encoding]::new($false))
}
function Save-Commands { Write-Json $resultsPath @{run_id=$RunId;commands=@($commands.ToArray())} }
function Add-Command([string]$Id,[string[]]$Command,[string]$Cwd,[datetime]$Started,[int]$Exit,[string[]]$Patterns=@()) {
  $commands.Add([ordered]@{
    id=$Id;command=$Command;cwd=$Cwd;started_at=$Started.ToUniversalTime().ToString('o');finished_at=(Get-Date).ToUniversalTime().ToString('o');
    exit_code=$Exit;stdout="output-evidence/ui-v033-v034-runtime/day-107/$RunId/$Id.stdout.log";
    stderr="output-evidence/ui-v033-v034-runtime/day-107/$RunId/$Id.stderr.log";required_patterns=$Patterns
  }); Save-Commands
}
function Run-Command([string]$Id,[string]$Exe,[string[]]$Arguments,[string]$Cwd,[string[]]$Patterns=@()) {
  if (@($commands | Where-Object id -eq $Id).Count) { Write-Output "DAY107_REUSE $Id"; return }
  $out=Join-Path $run "$Id.stdout.log"; $err=Join-Path $run "$Id.stderr.log"; $start=Get-Date
  Write-Output "DAY107_START $Id"
  Push-Location $Cwd
  $previousErrorPreference = $ErrorActionPreference
  try {
    # Windows PowerShell surfaces normal native stderr as NativeCommandError.
    # The authoritative decision is native exit code plus the required artifact.
    $ErrorActionPreference = 'Continue'
    & $Exe @Arguments 1> $out 2> $err
    $exit=$LASTEXITCODE
  } finally {
    $ErrorActionPreference = $previousErrorPreference
    Pop-Location
  }
  Add-Command $Id (@($Exe)+$Arguments) $Cwd $start $exit $Patterns
  if ($exit -ne 0) { throw "$Id failed with exit $exit." }
  $text=[IO.File]::ReadAllText($out)+[IO.File]::ReadAllText($err)
  foreach($pattern in $Patterns){if($text -notmatch $pattern){throw "$Id missing oracle $pattern"}}
  Write-Output "DAY107_PASS $Id"
}

$flutter='D:/flutter/bin/flutter.bat'
$npm=(Get-Command npm.cmd).Source
$sdk='C:/Users/duongnx/AppData/Local/Android/Sdk'
$adb=Join-Path $sdk 'platform-tools/adb.exe'
$emulator=Join-Path $sdk 'emulator/emulator.exe'
$serial='emulator-5556'
$ownedAlias=$false
$previous=Get-Location
try {
  if(Test-Path 'P:/'){throw 'P: is already mapped; refusing to replace it.'}
  & subst.exe P: 'D:/My Playground'
  if($LASTEXITCODE -ne 0 -or -not(Test-Path 'P:/PawMate/mobile/pubspec.yaml')){throw 'Scoped P: mapping failed.'}
  $ownedAlias=$true
  if($Stage -eq 'Desktop'){
    $mobileFiles=@(
      'test/features/rescue','test/features/preferences/day61_rescue_comment_privacy_consumer_test.dart',
      'test/visual/day44_rescue_map_golden_test.dart','test/visual/day45_rescue_comment_golden_test.dart',
      'test/visual/day46_rescue_status_discussion_golden_test.dart','test/visual/ui_v031_rescue_case_detail_golden_test.dart',
      'test/visual/ui_v031_rescue_create_golden_test.dart','test/visual/ui_v031_rescue_live_golden_test.dart',
      'test/visual/ui_v031_rescue_staged_golden_test.dart','test/visual/day100_rescue_home_collapse_expand_golden_test.dart',
      'test/visual/day101_selected_marker_golden_test.dart','test/visual/day102_report_review_golden_test.dart',
      'test/visual/day103_location_picker_golden_test.dart'
    )
    Run-Command 'mobile-focused' $flutter (@('test','--no-pub','--reporter','json')+$mobileFiles) 'P:/PawMate/mobile' @('"success":true','day103_location_picker_test.dart','day104_rescue_sync_feature_flag_test.dart')
    Run-Command 'mobile-full' $flutter @('test','--no-pub','--reporter','json') 'P:/PawMate/mobile' @('"success":true')
    Run-Command 'mobile-analyze' $flutter @('analyze','--no-pub') 'P:/PawMate/mobile' @('No issues found!')
    $goldenFiles=@(
      'test/visual/day44_rescue_map_golden_test.dart','test/visual/day45_rescue_comment_golden_test.dart','test/visual/day46_rescue_status_discussion_golden_test.dart',
      'test/visual/ui_v031_rescue_case_detail_golden_test.dart','test/visual/ui_v031_rescue_create_golden_test.dart','test/visual/ui_v031_rescue_live_golden_test.dart',
      'test/visual/ui_v031_rescue_staged_golden_test.dart','test/visual/day100_rescue_home_collapse_expand_golden_test.dart',
      'test/visual/day101_selected_marker_golden_test.dart','test/visual/day102_report_review_golden_test.dart','test/visual/day103_location_picker_golden_test.dart'
    )
    Run-Command 'rescue-goldens' $flutter (@('test','--no-pub','--reporter','json')+$goldenFiles) 'P:/PawMate/mobile' @('"success":true')
    $backendFiles=@('tests/rescue.write.service.test.ts','tests/rescue.write.routes.test.ts','tests/rescue.routes.test.ts','tests/rescue.repository.test.ts','tests/rescue.read.service.test.ts','tests/rescue.read.repository.test.ts','tests/rescue.location-privacy.test.ts','tests/rescue.media.storage.test.ts','tests/rescue.media.service.test.ts','tests/rescue-media-sanitizer.test.ts','tests/day38.rescue.contract.test.ts','tests/day103.location-privacy.test.ts')
    $focusedJson=($run+'/backend-focused.json').Replace('\\','/')
    Run-Command 'backend-focused' $npm (@('test','--','--runTestsByPath')+$backendFiles+@('--json',"--outputFile=$focusedJson")) (Join-Path $root 'backend')
    $fullJson=($run+'/backend-full.json').Replace('\\','/')
    Run-Command 'backend-full' $npm @('test','--','--json',"--outputFile=$fullJson") (Join-Path $root 'backend')
    Run-Command 'backend-lint' $npm @('run','lint') (Join-Path $root 'backend')
    Run-Command 'backend-build' $npm @('run','build') (Join-Path $root 'backend')
    Run-Command 'prisma-validate' $npm @('run','prisma:validate') (Join-Path $root 'backend') @('Prisma schema loaded')
    foreach($mode in @(
      @{id='off';browse='false';create='false';expected='off'},@{id='create-only';browse='false';create='true';expected='off'},
      @{id='browse';browse='true';create='false';expected='browse'},@{id='full';browse='true';create='true';expected='full'}
    )){
      Run-Command "flag-$($mode.id)" $flutter @('test','--no-pub','--reporter','expanded',"--dart-define=PAWMATE_RESCUE_BROWSE_ENABLED=$($mode.browse)","--dart-define=PAWMATE_RESCUE_CREATE_ENABLED=$($mode.create)","--dart-define=DAY104_EXPECTED_FLAG_MODE=$($mode.expected)",'test/features/rescue/day104_rescue_sync_feature_flag_test.dart') 'P:/PawMate/mobile' @('D104-FLAG-01E','\+7: All tests passed!')
    }
    Run-Command 'harness-validator' 'node.exe' @('--test','scripts/qa/day107/Day107Evidence.test.mjs') 'P:/PawMate' @('pass 10','fail 0')
    Run-Command 'harness-validator-final' 'node.exe' @('--test','scripts/qa/day107/Day107Evidence.test.mjs') 'P:/PawMate' @('pass 10','fail 0')
    Run-Command 'harness-validator-closure' 'node.exe' @('--test','scripts/qa/day107/Day107Evidence.test.mjs') 'P:/PawMate' @('pass 14','fail 0')
    Run-Command 'harness-validator-scan-final' 'node.exe' @('--test','scripts/qa/day107/Day107Evidence.test.mjs') 'P:/PawMate' @('pass 14','fail 0')
    Run-Command 'harness-validator-data-final' 'node.exe' @('--test','scripts/qa/day107/Day107Evidence.test.mjs') 'P:/PawMate' @('pass 15','fail 0')
    Run-Command 'harness-validator-encoding-final' 'node.exe' @('--test','scripts/qa/day107/Day107Evidence.test.mjs') 'P:/PawMate' @('pass 16','fail 0')
    $rescueSql=@(Get-ChildItem -LiteralPath (Join-Path $root 'backend/prisma/sql') -Filter '*rescue*.sql' | Sort-Object Name | ForEach-Object {
      @{path=$_.FullName.Substring($root.Length+1).Replace('\\','/');bytes=$_.Length;sha256=(Get-FileHash -LiteralPath $_.FullName -Algorithm SHA256).Hash.ToLowerInvariant()}
    })
    Write-Json (Join-Path $run 'migration-data-cleanup.json') @{
      status='PASS';production_writes=0;live_database_write_attempted=$false;prisma_validation='PASS';fresh_backend_repository_tests='PASS';
      rescue_sql_artifacts=$rescueSql;cleanup='Test repositories/fixtures are isolated; no persistent database or cloud row was created.';
      limitation='No fresh live PostgreSQL transaction; production-write prohibition is preserved.'
    }
  } else {
    # Completed Android commands are reused. A fresh owned clone may finish a
    # later device command that has no result row yet.
    $devices=(& $adb devices -l)-join "`n"
    if($LASTEXITCODE -ne 0 -or (($devices -match [regex]::Escape($serial)) -and -not $ResumeAndroid)){throw 'ADB unavailable or emulator-5556 occupied.'}
    $sourceConfig='C:/Users/duongnx/.android/avd/PawMate_API_35.avd/config.ini'; $sourceIni='C:/Users/duongnx/.android/avd/PawMate_API_35.ini'
    $sourceAvdDir=Split-Path -Parent $sourceConfig
    $original=if($ResumeAndroid){@(Get-Content (Join-Path $run 'original-avd-before.json') -Raw|ConvertFrom-Json)}else{@($sourceConfig,$sourceIni)|ForEach-Object{@{path=$_;bytes=(Get-Item $_).Length;sha256=(Get-FileHash $_ -Algorithm SHA256).Hash.ToLowerInvariant()}}}
    $originalMetadata=if($ResumeAndroid){@(Get-Content (Join-Path $run 'original-avd-metadata-before.json') -Raw|ConvertFrom-Json)}else{@(Get-ChildItem -LiteralPath $sourceAvdDir -Recurse -File|Sort-Object FullName|ForEach-Object{@{path=$_.FullName;bytes=$_.Length;last_write_utc=$_.LastWriteTimeUtc.ToString('o')}})}
    if(-not $ResumeAndroid){Write-Json (Join-Path $run 'original-avd-before.json') $original; Write-Json (Join-Path $run 'original-avd-metadata-before.json') $originalMetadata}
    $cloneHome=Join-Path $run 'avd-home';$cloneName='PawMate_D107_API_35';$cloneDir=Join-Path $cloneHome "$cloneName.avd"
    if($ResumeAndroid){
      $owner=Get-Content (Join-Path $run 'device-owner.json') -Raw|ConvertFrom-Json
      $identity=Get-CimInstance Win32_Process -Filter "ProcessId=$($owner.pid)"
      if(-not $identity -or $identity.CommandLine -ne $owner.command_line){throw 'Resume owner identity mismatch.'}
      $proc=Get-Process -Id $owner.pid
    } else {
      New-Item -ItemType Directory -Path $cloneDir -Force|Out-Null
      $config=[IO.File]::ReadAllText($sourceConfig);$config=[regex]::Replace($config,'(?mi)^\s*(avd\.id|AvdId)\s*=.*$',"avd.id=$cloneName");$config=[regex]::Replace($config,'(?mi)^\s*(avd\.name|avd\.ini\.displayname)\s*=.*$',"avd.name=$cloneName")
      [IO.File]::WriteAllText((Join-Path $cloneDir 'config.ini'),$config,[Text.UTF8Encoding]::new($false));[IO.File]::WriteAllText((Join-Path $cloneHome "$cloneName.ini"),"avd.ini.encoding=UTF-8`npath=$($cloneDir.Replace('\\','/'))`ntarget=android-35`n",[Text.UTF8Encoding]::new($false))
      $oldAvd=$env:ANDROID_AVD_HOME;$hadAvd=Test-Path Env:ANDROID_AVD_HOME
      try{$env:ANDROID_AVD_HOME=$cloneHome;$proc=Start-Process -FilePath $emulator -ArgumentList @('-avd',$cloneName,'-port','5556','-no-snapshot-load','-no-snapshot-save','-no-boot-anim','-gpu','swiftshader_indirect','-wipe-data','-no-window') -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $run 'emulator.stdout.log') -RedirectStandardError (Join-Path $run 'emulator.stderr.log')}finally{if($hadAvd){$env:ANDROID_AVD_HOME=$oldAvd}else{Remove-Item Env:ANDROID_AVD_HOME -ErrorAction SilentlyContinue}}
      Start-Sleep -Milliseconds 300;$identity=Get-CimInstance Win32_Process -Filter "ProcessId=$($proc.Id)";if(-not $identity){throw 'Owned emulator exited.'}
      $owner=@{pid=$proc.Id;start_time=$identity.CreationDate.ToString('o');command_line=$identity.CommandLine;serial=$serial;clone_path=$cloneHome};Write-Json (Join-Path $run 'device-owner.json') $owner
    }
    function Adb([string[]]$Arguments){
      $oldPreference=$ErrorActionPreference
      try{$ErrorActionPreference='Continue';$v=(& $adb -s $serial @Arguments 2>> (Join-Path $run 'adb.stderr.log'))-join "`n";$exit=$LASTEXITCODE}finally{$ErrorActionPreference=$oldPreference}
      if($exit -ne 0){throw "ADB failed: $($Arguments -join ' ')"};$v.Trim()
    }
    function Wait-TransportStable([int]$Seconds=45){
      $deadline=[DateTimeOffset]::UtcNow.AddSeconds($Seconds);$stable=0
      do{
        $oldPreference=$ErrorActionPreference
        try{$ErrorActionPreference='Continue';$state=((& $adb -s $serial get-state 2>$null)-join '').Trim();$exit=$LASTEXITCODE}finally{$ErrorActionPreference=$oldPreference}
        if($exit -eq 0 -and $state -eq 'device'){$stable++}else{$stable=0}
        if($stable -ge 10){return};Start-Sleep -Milliseconds 500
      }while([DateTimeOffset]::UtcNow -lt $deadline)
      throw 'Owned ADB transport did not remain stable for five seconds.'
    }
    function Probe-Bridge([string]$Path){
      $oldPreference=$ErrorActionPreference
      try{$ErrorActionPreference='Continue';$v=(& $adb -s $serial shell run-as com.pawmate.pawmate_mobile ls $Path 2>> (Join-Path $run 'adb.stderr.log'))-join "`n";$exit=$LASTEXITCODE}finally{$ErrorActionPreference=$oldPreference}
      if($exit-ne0){return ''};if($v.Trim()-match'\.ready$'){'READY'}else{''}
    }
    function Settings{return [ordered]@{font_scale=Adb @('shell','settings','get','system','font_scale');accessibility_enabled=Adb @('shell','settings','get','secure','accessibility_enabled');enabled_accessibility_services=Adb @('shell','settings','get','secure','enabled_accessibility_services');touch_exploration_enabled=Adb @('shell','settings','get','secure','touch_exploration_enabled');location_enabled=Adb @('shell','cmd','location','is-location-enabled');wifi=Adb @('shell','settings','get','global','wifi_on')}}
    function Capture([string]$Name){$remote="/sdcard/d107-$Name";$null=Adb @('shell','screencap','-p',"$remote.png");$null=Adb @('pull',"$remote.png",(Join-Path $run "$Name.png"));$null=Adb @('shell','uiautomator','dump',"$remote.xml");$null=Adb @('pull',"$remote.xml",(Join-Path $run "$Name.xml"))}
    $activeOnly=@($commands|Where-Object id -in @('android-journey','android-large-text')).Count -eq 2
    $settingsBefore=$null;$deviceResult=@{status='FAIL';api='';production_installed_sha256='';production_proof='';crash_scan=@{status='NOT_RUN'}};$cleanup=@{status='FAIL';owner=$owner}
    try{
      $deadline=[DateTimeOffset]::UtcNow.AddMinutes(3);$boot='';do{
        $oldPreference=$ErrorActionPreference
        try{$ErrorActionPreference='Continue';$boot=((& $adb -s $serial shell getprop sys.boot_completed 2>$null)-join '').Trim()}finally{$ErrorActionPreference=$oldPreference}
        if($boot -eq '1'){break};if($proc.HasExited){throw 'Emulator exited during boot.'};Start-Sleep -Seconds 2
      }while([DateTimeOffset]::UtcNow -lt $deadline);if($boot -ne '1'){throw 'Boot timeout.'}
      Wait-TransportStable
      $null=Adb @('shell','input','keyevent','82');$deviceResult.api=Adb @('shell','getprop','ro.build.version.sdk');if($deviceResult.api-ne'35'){throw 'Wrong API.'}
      $settingsBefore=Settings;Write-Json (Join-Path $run 'settings-before.json') $settingsBefore;Write-Json (Join-Path $run 'device-baseline.json') @{api=$deviceResult.api;serial=$serial;fingerprint=Adb @('shell','getprop','ro.build.fingerprint');boot='1'}
      $null=Adb @('logcat','-c')
      if($activeOnly){
        # The immutable APK and Day107 cold-launch proof were already captured
        # before both Android journeys passed. Do not repeat the 192 MB pull on
        # a retry whose only missing output is the four active visual states.
        $deviceResult.production_installed_sha256=$baseline.production_apk.sha256
        $deviceResult.production_proof='REUSED_IMMUTABLE_APK_AND_DAY107_COLD_LAUNCH'
        Write-Json (Join-Path $run 'android-production-proof-reuse.json') @{
          status='PASS';reason='Active-only retry after android-journey and android-large-text passed';
          immutable_apk=$baseline.production_apk;day107_cold_launch=@('production-launch.txt','production.png','production.xml');
          note='This is dependency-chain reuse, not a claim that the active-only clone pulled a fresh installed APK.'
        }
      }else{
        $apk=Join-Path $root $baseline.production_apk.path;$null=Adb @('install','-r','-t',$apk);$installed=(Adb @('shell','pm','path','com.pawmate.pawmate_mobile'))-replace'^package:','';$null=Adb @('pull',$installed,(Join-Path $run 'production-installed.apk'));$deviceResult.production_installed_sha256=(Get-FileHash (Join-Path $run 'production-installed.apk') -Algorithm SHA256).Hash.ToLowerInvariant();if($deviceResult.production_installed_sha256-ne$baseline.production_apk.sha256){throw 'Installed production APK hash mismatch.'}
        $deviceResult.production_proof='FRESH_INSTALL_PULL_HASH_AND_COLD_LAUNCH'
        $null=Adb @('shell','am','force-stop','com.pawmate.pawmate_mobile');$launch=Adb @('shell','am','start','-W','-n','com.pawmate.pawmate_mobile/.MainActivity');[IO.File]::WriteAllText((Join-Path $run 'production-launch.txt'),$launch);if($launch-notmatch'Status: ok'){throw 'Production cold launch failed.'};Start-Sleep -Seconds 2;Capture 'production'
      }
      Run-Command 'android-journey' $flutter @('test','--no-pub','--reporter','expanded','-d',$serial,'integration_test/day105_rescue_readonly_device_test.dart') 'P:/PawMate/mobile' @('exact selected case','\+1: All tests passed!')
      Run-Command 'android-large-text' $flutter @('test','--no-pub','--reporter','expanded','-d',$serial,'integration_test/ui_a11y_rescue_home_large_text_device_test.dart') 'P:/PawMate/mobile' @('text scale 2','\+1: All tests passed!')
      $id='android-active-visual';$out=Join-Path $run "$id.stdout.log";$err=Join-Path $run "$id.stderr.log";$started=Get-Date
      $previousActive=@($commands|Where-Object id -eq $id);$existingActive=@(Get-ChildItem -LiteralPath $run -Filter 'active-*.png' -ErrorAction SilentlyContinue);$uniqueActive=@($existingActive|Get-FileHash -Algorithm SHA256|Select-Object -ExpandProperty Hash -Unique).Count
      if($previousActive.Count -and($existingActive.Count-lt4-or$uniqueActive-lt4)){
        Write-Json (Join-Path $run 'android-active-visual.collector-second-failure.json') @{status='TEST_DEFECT';command=$previousActive[0];captured=$existingActive.Count;unique_screenshots=$uniqueActive;reason='stdout markers were delivered after the app had reached the final state, so all four captures were identical'}
        foreach($row in $previousActive){$null=$commands.Remove($row)};Save-Commands
      }
      foreach($name in @('collapsed','expanded','selected','detail')){Remove-Item -LiteralPath (Join-Path $run "active-$name.png"),(Join-Path $run "active-$name.xml"),(Join-Path $run "active-$name.state.json") -Force -ErrorAction SilentlyContinue}
      $args='"'+$flutter+'" test --no-pub --reporter expanded -d '+$serial+' integration_test/day107_rescue_active_visual_test.dart'
      Wait-TransportStable
      $null=Adb @('logcat','-c')
      $psi=[Diagnostics.ProcessStartInfo]::new();$psi.FileName='cmd.exe';$psi.Arguments="/d /c $args";$psi.WorkingDirectory='P:/PawMate/mobile';$psi.UseShellExecute=$false;$psi.CreateNoWindow=$true;$psi.RedirectStandardOutput=$true;$psi.RedirectStandardError=$true
      $testProc=[Diagnostics.Process]::new();$testProc.StartInfo=$psi;if(-not$testProc.Start()){throw 'Active visual process did not start.'}
      $stdoutWriter=[IO.StreamWriter]::new($out,$false,[Text.UTF8Encoding]::new($false));$stderrTask=$testProc.StandardError.ReadToEndAsync();$readTask=$testProc.StandardOutput.ReadLineAsync()
      $captured=[Collections.Generic.List[string]]::new();$checkpointNames=@('collapsed','expanded','selected','detail');$visualDeadline=[DateTimeOffset]::UtcNow.AddMinutes(6)
      try{
        while([DateTimeOffset]::UtcNow-lt$visualDeadline){
          if($readTask.Wait(250)){
            $line=$readTask.Result;if($null-eq$line){break};$stdoutWriter.WriteLine($line);$stdoutWriter.Flush()
            $readTask=$testProc.StandardOutput.ReadLineAsync()
          }
          if($testProc.HasExited-and$testProc.StandardOutput.EndOfStream){break}
        }
      }finally{$stdoutWriter.Flush();$stdoutWriter.Dispose()}
      if(-not$testProc.HasExited){Stop-Process -Id $testProc.Id -Force;throw 'Active visual test exceeded six minutes.'}
      $testProc.WaitForExit();[IO.File]::WriteAllText($err,$stderrTask.Result,[Text.UTF8Encoding]::new($false))
      Add-Command $id @('cmd.exe','/d','/c',$args) 'P:/PawMate/mobile' $started $testProc.ExitCode @('DAY107_CHECKPOINT:detail:DONE','\+1: All tests passed!')
      foreach($name in $checkpointNames){
        $parts=@();foreach($line in [IO.File]::ReadLines($out)){if($line-match"^DAY107_B64:${name}:(\d+):(\d+):(.+)$"){$parts+=@{index=[int]$Matches[1];total=[int]$Matches[2];data=$Matches[3]}}}
        if($parts.Count-and$parts.Count-eq$parts[0].total-and(@($parts|Select-Object -ExpandProperty total -Unique).Count-eq1)){
          $encoded=($parts|Sort-Object index|ForEach-Object data)-join'';$target=Join-Path $run "active-$name.png";[IO.File]::WriteAllBytes($target,[Convert]::FromBase64String($encoded));Write-Json (Join-Path $run "active-$name.state.json") @{checkpoint=$name;package='com.pawmate.pawmate_mobile';screenshot="active-$name.png";chunks=$parts.Count;geometry_assertion=if($name-eq'detail'){'detail route rendered'}else{'bottom nav [0,844] locked in test'};rescue_icon='assets/icons/navigation/rescue.png';source='IntegrationTestWidgetsFlutterBinding.takeScreenshot base64 payload'};$captured.Add($name)
        }
      }
      if($testProc.ExitCode-ne0-or$captured.Count-ne4){throw "Active visual failed or captured $($captured.Count)/4."}
      $uniqueFinal=@(Get-ChildItem -LiteralPath $run -Filter 'active-*.png'|Where-Object Name -notmatch 'failure'|Get-FileHash -Algorithm SHA256|Select-Object -ExpandProperty Hash -Unique).Count;if($uniqueFinal-ne4){throw "Active visual captured four files but only $uniqueFinal unique states."}
      $logcat=Adb @('logcat','-d','-v','threadtime');[IO.File]::WriteAllText((Join-Path $run 'device.logcat.txt'),$logcat,[Text.UTF8Encoding]::new($false));$fatal=[regex]::Matches($logcat,'(?im)^.*(?:FATAL EXCEPTION|ANR in |MissingPluginException|PlatformException|Unhandled Exception|\[ERROR:flutter/).*$');$deviceResult.crash_scan=@{status=if($fatal.Count-eq0){'PASS'}else{'FAIL'};matches=$fatal.Count;lines=@($fatal|ForEach-Object Value)};if($fatal.Count){throw 'Device crash scan failed.'};$deviceResult.status='PASS'
    } finally {
      Write-Json (Join-Path $run 'device-result.json') $deviceResult
      try{
        $current=Get-CimInstance Win32_Process -Filter "ProcessId=$($owner.pid)";if(-not$current-or$current.CommandLine-ne$owner.command_line){throw 'Ownership mismatch.'}
        Wait-TransportStable
        if($settingsBefore){foreach($row in @(@('system','font_scale'),@('secure','accessibility_enabled'),@('secure','enabled_accessibility_services'),@('secure','touch_exploration_enabled'))){$v=$settingsBefore[$row[1]];if($v-eq'null'){$null=Adb @('shell','settings','delete',$row[0],$row[1])}else{$null=Adb @('shell','settings','put',$row[0],$row[1],$v)}};$null=Adb @('shell','cmd','location','set-location-enabled',$settingsBefore.location_enabled);$null=Adb @('shell','svc','wifi',$(if($settingsBefore.wifi-eq'1'){'enable'}else{'disable'}));$after=Settings;Write-Json (Join-Path $run 'settings-after.json') $after;$cleanup.settings_restored=($settingsBefore|ConvertTo-Json -Compress)-eq($after|ConvertTo-Json -Compress)}
        $null=Adb @('emu','kill');$deadline=[DateTimeOffset]::UtcNow.AddSeconds(30);do{Start-Sleep -Milliseconds 500;$d=(& $adb devices)-join"`n"}while($d-match[regex]::Escape($serial)-and[DateTimeOffset]::UtcNow-lt$deadline);$cleanup.serial_stopped=$d-notmatch[regex]::Escape($serial);$cleanup.owner_process_stopped=$null-eq(Get-CimInstance Win32_Process -Filter "ProcessId=$($owner.pid)")
        $afterMeta=@(Get-ChildItem -LiteralPath $sourceAvdDir -Recurse -File|Sort-Object FullName|ForEach-Object{@{path=$_.FullName;bytes=$_.Length;last_write_utc=$_.LastWriteTimeUtc.ToString('o')}})
        Write-Json (Join-Path $run 'original-avd-metadata-after.json') $afterMeta
        $hashChanged=@($original|Where-Object{(Get-FileHash $_.path -Algorithm SHA256).Hash.ToLowerInvariant() -ne $_.sha256}).Count -ne 0
        $metadataChanged=$originalMetadata.Count -ne $afterMeta.Count -or @($originalMetadata|Where-Object{$before=$_;$after=$afterMeta|Where-Object path -eq $before.path;-not $after -or $after.bytes -ne $before.bytes -or $after.last_write_utc -ne $before.last_write_utc}).Count -ne 0
        $cleanup.source_avd_unchanged=-not $hashChanged -and -not $metadataChanged
        $target=[IO.Path]::GetFullPath($cloneHome);if($cleanup.serial_stopped-and(Test-Path $target)){Remove-Item -LiteralPath $target -Recurse -Force};$cleanup.clone_removed=-not(Test-Path $target);$cleanup.p_alias_absent=$false;if($cleanup.settings_restored-and$cleanup.serial_stopped-and$cleanup.owner_process_stopped-and$cleanup.source_avd_unchanged-and$cleanup.clone_removed){$cleanup.status='PASS'}
      } finally {Write-Json (Join-Path $run 'cleanup-validation.json') $cleanup}
      if($cleanup.status-ne'PASS'){throw 'Day107 cleanup failed.'}
    }
  }
} finally {
  Set-Location $previous
  if($ownedAlias){& subst.exe P: /D;if($LASTEXITCODE-ne0-or(Test-Path 'P:/')){throw 'P: cleanup failed.'}}
  if(Test-Path (Join-Path $run 'cleanup-validation.json')){$c=Get-Content (Join-Path $run 'cleanup-validation.json') -Raw|ConvertFrom-Json;$c|Add-Member p_alias_absent (-not(Test-Path 'P:/')) -Force;if(-not$c.p_alias_absent){$c.status='FAIL'};Write-Json (Join-Path $run 'cleanup-validation.json') $c}
}
