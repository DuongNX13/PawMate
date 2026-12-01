# Day 122 C3: isolated emulator and genuine TalkBack. Original run files are not changed.
param([ValidateSet('Check','Home')][string]$Mode='Check',[ValidateSet(0,1,2,3,4,5)][int]$Correction=5)
$ErrorActionPreference='Stop'
$dir=$PSScriptRoot;$entry=$PSCommandPath
$repo=(Resolve-Path -LiteralPath "$dir/../../..").Path
$base="$repo/output-evidence/ui-v033-v034-runtime/day-122"
$runner="$dir/c3-q3-home.mjs"
$run=if($Correction){"c3-q3-home-20261120-c$Correction"}else{'c3-q3-home-20261120'}
$template="$dir/Invoke-BackR54.ps1"
if((Get-FileHash -LiteralPath $template).Hash -cne 'B8E2ECCC002BD7D22EE86F765B880E868889776F685FDD9183279AF4617E3114'){throw 'Pinned lifecycle drift'}
$null=Get-Command node,ffmpeg,ffprobe -CommandType Application
$hostProof=& node $runner --check $run
if($LASTEXITCODE -ne 0){throw 'C3 host proof rejected'}
if(($hostProof|ConvertFrom-Json).status -cne 'HOST_PINS_VERIFIED_HOME_ONLY'){throw 'C3 host proof missing'}
$code=[IO.File]::ReadAllText($template).Replace("`r`n","`n")
function Edit([string]$before,[string]$after){
 $first=$script:code.IndexOf($before,[StringComparison]::Ordinal)
 if($first -lt 0 -or $script:code.IndexOf($before,$first+$before.Length,[StringComparison]::Ordinal) -ge 0){throw "Pinned boundary drift: $before"}
 $script:code=$script:code.Replace($before,$after)
}
function Section([string]$from,[string]$to,[string]$newText){
 $a=$script:code.IndexOf($from,[StringComparison]::Ordinal)
 if($a -lt 0){throw "Pinned lifecycle section missing: $from"}
 $b=$script:code.IndexOf($to,$a,[StringComparison]::Ordinal)
 if($b -le $a){throw "Pinned lifecycle section missing: $to"}
 $script:code=$script:code.Substring(0,$a)+$newText+"`n"+$script:code.Substring($b)
}
$code=$code.Replace('$PSScriptRoot','$dir').Replace('$PSCommandPath','$entry')
Edit 'closure-20261118-r49' $(if($Correction -eq 5){'c3-q3-witness-build-20261120-c5'}elseif($Correction -ge 3){'c3-q3-witness-build-20261120-c1'}else{'closure-20261110-r26'})
Edit 'closure-20261118-r54' $run
Edit 'd122-r54-avd' "d122-$run-avd"
Edit 'D122-VIS-001 P1-11 Write Review native Back only; no state submitted' 'C3 Home/Pet Detail/Back only; Q3 device-level emulator console; offline fixture'
Edit 'R53 exact multiline clinic identity and premature Wi-Fi readback; verify fixture identity and two consecutive exact restores' 'Home isolated capture after QA C1; no retry within a run'
Section 'if((Get-Day122ConfigHash $apk)' 'function ClinicIdentity' @'
$knownGate=@{path='docs/management/gates/D122-EXIT-20261020.json';sha256='580b1e3b4a26f91f699f9e1f960883ea751ae44c9a318d12bc0329116571a776'}
if(-not $build.gate){$build | Add-Member -NotePropertyName gate -NotePropertyValue $knownGate}
if($build.gate.path -cne $knownGate.path -or $build.gate.sha256 -cne $knownGate.sha256){throw 'C3 gate identity drift'}
if((Get-Day122ConfigHash $apk) -cne $build.apk.sha256 -or (Get-Item -LiteralPath $apk).Length -ne $build.apk.bytes -or
 (Get-Day122ConfigHash "$repo/$($build.gate.path)") -cne $build.gate.sha256){throw 'C3 APK or immutable gate drift'}
'@
Edit @'
  packages=@('pm','list','packages',$pkg);accessibility=@('settings','get','secure','accessibility_enabled')
'@ @'
  packages=@('pm','list','packages',$pkg);accessibility=@('settings','get','secure','accessibility_enabled')
  touch=@('settings','get','secure','touch_exploration_enabled');services=@('settings','get','secure','enabled_accessibility_services')
'@
Section ' $installRequested=$true' '} catch {$runFailure=' @'
 TimeLeft
 if($before.services -notin @('','null') -or $before.touch -notin @('','null','0')){throw 'C3 requires a clean accessibility baseline'}
 $null=A @('shell','wm','size','1080x2400');$null=A @('shell','wm','density','480')
 $sz=A @('shell','wm','size');$dp=A @('shell','wm','density')
 if($sz -notmatch '(?m)^(Physical|Override) size: 1080x2400$' -or $dp -notmatch '(?m)^(Physical|Override) density: 480$'){throw 'C3 display readback mismatch'}
 Save 'setup' @{serial=$serial;api=35;size=$sz;density=$dp;network='VERIFIED_OFFLINE';at=[DateTimeOffset]::UtcNow.ToString('o')}
 $plan=Get-Content "$out/bootstrap-intent.json" -Raw -Encoding utf8|ConvertFrom-Json
 $process=Get-Process -Id $owner.pid -ErrorAction Stop
 $live=Get-Day122BootstrapIdentity $process $plan
 if($live.start_time -cne $owner.start_time -or $live.command_line -cne $owner.command_line){throw 'C3 bootstrap owner drift'}
 [IO.File]::Copy("$prior/apk.json","$out/apk.json",$false)
 Save 'native-authority' @{run="closure-$run";journey='TB-HOME-PET';serial=$serial;input_method='Q3_EMULATOR_CONSOLE';readiness_only=$false;
   start=[DateTimeOffset]::UtcNow.ToString('o');deadline=$deadline.ToString('o');max_boots=1}
 $installRequested=$true
 & node $runner --run $run
 if($LASTEXITCODE -ne 0){throw "C3 Home exited $LASTEXITCODE"}
 $proof=Get-Content -LiteralPath "$out/native/machine-oracles.json" -Raw -Encoding utf8|ConvertFrom-Json
 if($proof.input_method -cne 'Q3_EMULATOR_CONSOLE' -or $proof.talkback_acceptance -ne $false -or
    $proof.decision -cne 'MACHINE_ORACLES_MET_VISUAL_REVIEW_REQUIRED'){throw 'Missing C3 machine proof'}
 $cases.Add(@{native_touch='DEVICE_VERIFIED';android_back='ACCESSIBLE_CONTROL_VERIFIED';first_failure=$null})
'@
Edit '    $null=A @(''shell'',''wm'',''size'',''reset'');$null=A @(''shell'',''wm'',''density'',''reset'')' @'
    foreach($setting in @(@('system','font_scale',$before.font),@('secure','accessibility_enabled',$before.accessibility),
      @('secure','enabled_accessibility_services',$before.services),@('secure','touch_exploration_enabled',$before.touch))){
      if($setting[2] -ceq 'null'){$null=A @('shell','settings','delete',$setting[0],$setting[1])}
      else{$null=A @('shell','settings','put',$setting[0],$setting[1],$setting[2])}
    }
    $null=A @('shell','wm','size','reset');$null=A @('shell','wm','density','reset')
'@
Edit '$complete -ne 2' '$complete -ne 1'
$built=[ScriptBlock]::Create($code)
if($Mode -eq 'Check'){
 Write-Output 'C3 composed lifecycle, tools and exact Home-only input pins verified; no mobile action dispatched'
 return
}
if($Correction -eq 5){
 $previous="$base/c3-q3-home-20261120-c4"
 if((Get-FileHash -LiteralPath "$previous/terminal.json").Hash -cne 'FE7672815349D62F3D80E0A90CFD1696C11364AF521FB5C8C2CE5BE673E3A71C' -or
    (Get-FileHash -LiteralPath "$previous/native/runtime-result.json").Hash -cne '8A437E393D6A030EBAA92073C15389E21D7EF5704089EDD02F112BBDCD886218' -or
    (Get-FileHash -LiteralPath "$previous/native/adb-commands.jsonl").Hash -cne 'E75886E2E3691F71C705EC2A3D678BFB8F930D4AA10118B073304AA20475B686'){
  throw 'Q4/Q5 c5 requires the exact first transport failure and clean c4 custody'
 }
 Edit 'Home isolated capture after QA C1; no retry within a run' 'Q4 bounded read-only retries, early app snapshot, independent release; Q5 candidate requires review'
 $built=[ScriptBlock]::Create($code)
}elseif($Correction -eq 4){
 $previous="$base/c3-q3-home-20261120-c3"
 if((Get-FileHash -LiteralPath "$previous/terminal.json").Hash -cne 'B75FE2099F1BC504C2FBBBEA8B61820943CAA3D6CC5DE5C2209A84B78B7E9C08' -or
    (Get-FileHash -LiteralPath "$previous/native/runtime-result.json").Hash -cne 'D4A75A4E3776731451CFE47D115083189599A7463CC39C932D6D367598F1F96B' -or
    (Get-FileHash -LiteralPath "$previous/native/collector-failure/screen.xml.events.jsonl").Hash -cne 'FF78EC5B96686B7340C3457D1BC55879EC70F3714F69A3869D84CEB0B1156A72'){
  throw 'Wait correction rejected: exact collector timeline absent'
 }
 $t=Get-Content -LiteralPath "$previous/terminal.json" -Raw -Encoding utf8|ConvertFrom-Json
 $v=Get-Content -LiteralPath "$previous/native/runtime-result.json" -Raw -Encoding utf8|ConvertFrom-Json
 $closure=(Get-Content -LiteralPath "$previous/native/collector-failure/screen.xml.events.jsonl" -Encoding utf8 -Tail 1)|ConvertFrom-Json
 if(-not $t.cleanup.settings_restored -or $t.cleanup.owned_stop.decision -cne 'PASS' -or
    $v.failure -cnotmatch 'Collector terminal missing' -or $v.actions -ne 4 -or
    $closure.stage -cne 'FINISHED' -or $closure.exit_code -ne 0 -or -not $closure.cleanup_complete){throw 'Incorrect bounded wait diagnosis'}
 Edit 'Home isolated capture after QA C1; no retry within a run' 'One correction for premature terminal wait; use recorder/collector deadline with fixed observer reserve'
 $built=[ScriptBlock]::Create($code)
}elseif($Correction -eq 3){
 $previous="$base/c3-q3-home-20261120-c2"
 if((Get-FileHash -LiteralPath "$previous/terminal.json").Hash -cne 'C0179343F0F3ED8A168BBA2111CBD92566BCEB2E9752D5B452C4F51B1AC1803A' -or
    (Get-FileHash -LiteralPath "$previous/native/runtime-result.json").Hash -cne 'F48733F9921B624EA211B1A294299720DBA4EDA86A6FC888B9E57867BAEB09E0'){
  throw 'Engine action witness correction rejected: exact previous evidence required'
 }
 $t=Get-Content -LiteralPath "$previous/terminal.json" -Raw -Encoding utf8|ConvertFrom-Json
 $v=Get-Content -LiteralPath "$previous/native/runtime-result.json" -Raw -Encoding utf8|ConvertFrom-Json
 if(-not $t.cleanup.settings_restored -or $t.cleanup.owned_stop.decision -cne 'PASS' -or
    $v.failure -cnotmatch 'Exactly one device-window accessibility click required' -or $v.actions -ne 2){throw 'Incorrect initial oracle failure or cleanup'}
 Edit 'Home isolated capture after QA C1; no retry within a run' 'One correction for Flutter click observation: engine telemetry plus native input, Android focus, app routes and video'
 $built=[ScriptBlock]::Create($code)
}elseif($Correction){
 $initial="$base/c3-q3-home-20261120"
 if((Get-FileHash -LiteralPath "$initial/terminal.json").Hash -cne 'E64F4A60321CA1165411D67EEFDA806DBCB5A03AAC8EB85143686B6AF323DA7F' -or
    (Get-FileHash -LiteralPath "$initial/runner-source.mjs").Hash -cne '6DC576DCE2414B7756349BBBA65CB851B013986FB34456CE3F6F16D56A22EA58' -or
    (Test-Path -LiteralPath "$initial/native")){throw 'Correction rejected: original pre-device failure not pinned'}
 $original=Get-Content -LiteralPath "$initial/terminal.json" -Raw -Encoding utf8|ConvertFrom-Json
 if($original.run_error.error -cne 'C3 Home exited 13' -or $original.cleanup.owned_stop.decision -cne 'PASS' -or
    -not $original.cleanup.settings_restored){throw 'Correction rejected: run or rollback mismatch'}
 if($Correction -eq 2){
  $priorRun="$base/c3-q3-home-20261120-c1"
  if((Get-FileHash -LiteralPath "$priorRun/terminal.json").Hash -cne 'EA09120B0DFFC9DBF54C45C0DE556534227638FFF3518D2794727322FC6253DF' -or
    (Get-FileHash -LiteralPath "$priorRun/native/drive.stdout.log").Hash -cne '953A9ABD8461F5EA46DC7F6FD675DCC65AA6ADA6BE69A71C7983DBCB4BC0A80F' -or
    (Get-FileHash -LiteralPath "$priorRun/native/runtime-result.json").Hash -cne '81854623ED94D3D0401261BF7826DD5192ECF49E0CB26A4730E5C8D33F36FE49'){
    throw 'Launch-schema correction rejected: first failure receipt does not match'
  }
  $priorTerminal=Get-Content -LiteralPath "$priorRun/terminal.json" -Raw -Encoding utf8|ConvertFrom-Json
  $native=Get-Content -LiteralPath "$priorRun/native/runtime-result.json" -Raw -Encoding utf8|ConvertFrom-Json
  if($priorTerminal.cleanup.owned_stop.decision -cne 'PASS' -or -not $priorTerminal.cleanup.settings_restored -or
    $native.actions -ne 0 -or $native.collector_finished){throw 'Launch-schema correction rejected: prior execution or cleanup mismatch'}
  Edit 'Home isolated capture after QA C1; no retry within a run' 'One correction for APK launch schema: use required closure- run ID, no gestures were sent in preceding run'
 }else{
  throw 'The exit-13 correction run is already sealed; never re-dispatch it'
 }
 $built=[ScriptBlock]::Create($code)
}
& $built -Mode Device
exit $LASTEXITCODE
