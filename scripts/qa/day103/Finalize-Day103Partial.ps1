param([Parameter(Mandatory)][ValidatePattern('^closure-[0-9-]+-r3$')][string]$RunId)
$ErrorActionPreference='Stop'
$root=(Resolve-Path "$PSScriptRoot/../../..").Path
$run=Join-Path $root "output-evidence/ui-v033-v034-runtime/day-103/android-emulator/$RunId"
if(-not(Test-Path $run)){throw 'Run missing'}
if(Test-Path "$run/partial-manifest.json"){throw 'Preserve first finalization'}
$budget=Get-Content "$run/input-budget.json" -Raw|ConvertFrom-Json -DateKind String
if([DateTimeOffset]::UtcNow-le[DateTimeOffset]::Parse($budget.deadline)){throw 'This finalizer is for an expired partial run only'}
$build=Get-Content "$run/final-builds.json" -Raw|ConvertFrom-Json
$immutable='e69c72eb2aaa7c36c5d32740d32ab041d1fab40c38e2f0b0c6ea83aa1063c3ad'
$ids=@('AER-01','AER-02','AER-03a','AER-03b','AER-04','AER-05','AER-06','AER-07','AER-08','AER-TB-01','AER-TB-02','AER-TB-03','AER-TB-04','AER-TB-05','AER-TB-06')
New-Item -ItemType Directory "$run/case-contexts" -Force|Out-Null
function Artifact([string]$Kind,[string]$Relative){
 $path=Join-Path $run $Relative;if(-not(Test-Path $path)){throw "Artifact missing: $Relative"}
 [ordered]@{kind=$Kind;path=$Relative.Replace('\','/');bytes=(Get-Item $path).Length;sha256=(Get-FileHash $path).Hash.ToLowerInvariant()}
}
$cases=@()
foreach($id in $ids){
 $role=if($id-eq'AER-01'){'immutable'}else{'qa'}
 $apk=if($role-eq'immutable'){$immutable}else{$build.qa_apk_sha256.ToLowerInvariant()}
 $verdict='NOT_RUN';$actual='Not started because the picker IME canary missed the mandatory minute-50 gate.';$exit=-1;$started=$budget.deadline;$finished=$budget.deadline;$evidence=@()
 if($id-eq'AER-TB-02'){
  $verdict='BLOCKED';$actual='14/14 focus stops met machine oracles; visual review and independent journey acceptance were not completed.';$exit=1;$started=$budget.started_at;$finished=(Get-Content "$run/picker-focus-14-canary-c2/result.json" -Raw|ConvertFrom-Json).finished_at
  $evidence=@(Artifact video 'picker-focus-14-canary-c2-video/video.mkv';Artifact focus_events 'picker-focus-14-canary-c2-observer/device/screen.xml.events.jsonl';Artifact before_tree 'picker-focus-14-canary-c2/picker-focus-14-canary-c2-action-1.before.xml';Artifact after_tree 'picker-focus-14-canary-c2/picker-focus-14-canary-c2-action-14.after.xml';Artifact action_trace 'picker-focus-14-canary-c2/action-trace.json')
 }
 if($id-eq'AER-TB-03'){
  $verdict='BLOCKED';$actual='Confirm disabled was observed inside the shared canary, but no independent TB-03 journey was executed.';$exit=1;$started=$budget.started_at;$finished=(Get-Content "$run/picker-focus-14-canary-c2/result.json" -Raw|ConvertFrom-Json).finished_at
 }
 if($id-eq'AER-TB-05'){
  $verdict='BLOCKED';$actual='Gboard direct-touch entered 1 on the first key touch; the following double-tap made the field value 11. IME canary failed before matrix start.';$exit=1;$started=$budget.started_at;$finished=(Get-Content "$run/picker-ime-one-char-canary-c4/result.json" -Raw|ConvertFrom-Json).finished_at
  $evidence=@(Artifact video 'picker-ime-one-char-canary-c4-video/video.mkv';Artifact focus_events 'picker-ime-one-char-canary-c4-observer/device/screen.xml.events.jsonl';Artifact before_tree 'picker-ime-one-char-canary-c4/picker-ime-one-char-canary-c4-action-1.before.xml';Artifact after_tree 'picker-ime-one-char-canary-c4/picker-ime-one-char-canary-c4-action-9.after.xml';Artifact action_trace 'picker-ime-one-char-canary-c4/action-trace.json';Artifact diagnostic 'picker-ime-one-char-canary-c4/result.json')
 }
 $case=[ordered]@{id=$id;run_id=$RunId;serial='emulator-5556';api=35;build_role=$role;source_sha256=$build.source_sha256.ToLowerInvariant();apk_sha256=$apk;precondition='Fresh declared case state required; not inherited from another acceptance case.';command=if($verdict-eq'NOT_RUN'){'NOT_RUN'}else{'Invoke-Day103GestureCanary.ps1 with frozen native driver'};expected='Oracle defined in the approved 120-minute Day103 plan.';actual=$actual;reviewer='Codex GPT-5';started_at=$started;finished_at=$finished;verdict=$verdict;exit_code=$exit;collector_exit_code=if($verdict-eq'BLOCKED'){0}else{-1};service_bound_before=if($verdict-eq'BLOCKED'){$true}else{$false};service_bound_after=if($verdict-eq'BLOCKED'){$true}else{$false};touch_exploration=if($verdict-eq'BLOCKED'){$true}else{$false};input_method=if($id-like'AER-TB-*'){'automated_native_gesture'}else{'adb_setup_or_system_ui'};driver_sha256=$build.driver_sha256.ToLowerInvariant();video_review='NOT_COMPLETED';action_review=if($id-eq'AER-TB-05'){'FAIL'}else{'NOT_COMPLETED'};evidence=$evidence}
 $ctx=[ordered]@{run_id=$RunId;case_id=$id;serial=$case.serial;api=$case.api;build_role=$case.build_role;source_sha256=$case.source_sha256;apk_sha256=$case.apk_sha256;command=$case.command;started_at=$case.started_at;finished_at=$case.finished_at;exit_code=$case.exit_code}
 $ctxPath="case-contexts/$id.json";$ctx|ConvertTo-Json|Set-Content (Join-Path $run $ctxPath) -Encoding utf8
 $case.evidence+=Artifact case_context $ctxPath
 $cases+=,[pscustomobject]$case
}
$manifest=[ordered]@{schema='pawmate.day103.android.partial.v1';run_id=$RunId;serial='emulator-5556';api=35;deadline=$budget.deadline;status='BLOCKED';driver_sha256=$build.driver_sha256.ToLowerInvariant();builds=@{qa=@{source_sha256=$build.source_sha256.ToLowerInvariant();apk_sha256=$build.qa_apk_sha256.ToLowerInvariant()};immutable=@{apk_sha256=$immutable}};cases=$cases;summary=@{total=15;pass=0;blocked=3;not_run=12;day104='NOT_STARTED'}}
$manifest|ConvertTo-Json -Depth 12|Set-Content "$run/partial-manifest.json" -Encoding utf8

$cleanup=Get-Content "$run/final-device-cleanup.json" -Raw|ConvertFrom-Json
$adb='C:/Users/duongnx/AppData/Local/Android/Sdk/platform-tools/adb.exe';$devices=(&$adb devices -l)-join "`n"
$owned=Get-CimInstance Win32_Process -Filter "ProcessId=$($cleanup.owner.pid)" -ErrorAction SilentlyContinue
$reconciled=[ordered]@{device_online_at_validation=$cleanup.device_online_at_validation;settings_restored=$cleanup.settings_restored;network_restored=$cleanup.network_restored;permissions_restored=$cleanup.permissions_restored;collector_removed=$cleanup.collector_removed;serial_stopped=($devices-notmatch'emulator-5556');original_avd_unchanged=$cleanup.original_avd_unchanged;protected_unchanged=$cleanup.protected_unchanged;p_alias_absent=(-not (Test-Path 'P:/'));settings_null_policy=$cleanup.settings_null_policy;owner=@{pid=$cleanup.owner.pid;start_time=$cleanup.owner.start_time;command_line=$cleanup.owner.command_line;serial=$cleanup.owner.serial;clone_path=$cleanup.owner.clone_path};prior_readback="$RunId/final-device-cleanup.json";current_owner_process_absent=($null-eq$owned);reconciled_at=(Get-Date).ToString('o')}
$reconciled.status=if($reconciled.serial_stopped-and$reconciled.current_owner_process_absent-and$reconciled.settings_restored-and$reconciled.network_restored-and$reconciled.permissions_restored-and$reconciled.collector_removed-and$reconciled.original_avd_unchanged-and$reconciled.protected_unchanged-and$reconciled.p_alias_absent){'PASS'}else{'FAIL'}
$reconciled|ConvertTo-Json -Depth 6|Set-Content "$run/cleanup-reconciliation.json" -Encoding utf8
Write-Output 'PARTIAL_MANIFEST_WRITTEN_NOT_ACCEPTANCE_PASS'
