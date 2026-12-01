param(
 [Parameter(Mandatory)][ValidatePattern('^closure-[0-9-]+-r[34]$')][string]$RunId,
 [Parameter(Mandatory)][ValidatePattern('^[a-zA-Z0-9_-]+$')][string]$Case,
 [switch]$GrantLocation
)
$ErrorActionPreference='Stop'
$root=(Resolve-Path "$PSScriptRoot/../../..").Path
$run="$root/output-evidence/ui-v033-v034-runtime/day-103/android-emulator/$RunId"
$out="$run/$Case-setup"
if(Test-Path $out){throw 'Preserve first setup evidence'}
$owner=Get-Content "$run/device-owner.json" -Raw -Encoding utf8|ConvertFrom-Json -DateKind String
$budget=Get-Content "$run/input-budget.json" -Raw -Encoding utf8|ConvertFrom-Json -DateKind String
if($owner.serial-ne 'emulator-5556' -or [DateTimeOffset]::UtcNow-ge [DateTimeOffset]::Parse($budget.deadline)){throw 'Wrong owner or expired budget'}
$p=Get-CimInstance Win32_Process -Filter "ProcessId=$($owner.pid)"
if(-not $p -or $p.CommandLine-ne $owner.command_line -or $p.CreationDate.ToString('o')-ne $owner.process_start_time){throw 'Owned emulator process changed'}
New-Item -ItemType Directory -Path $out|Out-Null
$adb='C:/Users/duongnx/AppData/Local/Android/Sdk/platform-tools/adb.exe'
$seq=0
function Device([string[]]$Arguments){
 $script:seq++
 $id='{0:D2}' -f $script:seq
 $start=(Get-Date).ToString('o')
 $value=& $adb -s emulator-5556 @Arguments 2> "$out/$id.stderr.log"
 $code=$LASTEXITCODE
 $value|Set-Content "$out/$id.stdout.log" -Encoding utf8
 @{command=@('adb','-s','emulator-5556')+$Arguments;started_at=$start;finished_at=(Get-Date).ToString('o');exit_code=$code}|ConvertTo-Json -Compress|Add-Content "$out/commands.jsonl" -Encoding utf8
 if($code-ne 0){throw "ADB setup step $id exit $code"}
 ($value-join "`n").Trim()
}
$pkg='com.pawmate.pawmate_mobile'
Device @('shell','pm','clear',$pkg)|Out-Null
Device @('shell','pm','grant','com.google.android.marvin.talkback','android.permission.POST_NOTIFICATIONS')|Out-Null
if($GrantLocation){
 foreach($perm in @('android.permission.ACCESS_FINE_LOCATION','android.permission.ACCESS_COARSE_LOCATION')){Device @('shell','pm','grant',$pkg,$perm)|Out-Null}
}
Device @('shell','settings','put','system','font_scale','2.0')|Out-Null
Device @('shell','settings','put','secure','enabled_accessibility_services','com.google.android.marvin.talkback/com.google.android.marvin.talkback.TalkBackService')|Out-Null
Device @('shell','settings','put','secure','accessibility_enabled','1')|Out-Null
Device @('shell','settings','put','secure','touch_exploration_enabled','1')|Out-Null
Device @('shell','am','start','-n',"$pkg/.MainActivity")|Out-Null
$clock=[Diagnostics.Stopwatch]::StartNew()
do{
 $services=Device @('shell','dumpsys','accessibility')
 $touch=Device @('shell','settings','get','secure','touch_exploration_enabled')
 if($touch-eq '1' -and $services-match 'Bound services:\{Service\[label=TalkBack[,\]]'){break}
 Start-Sleep -Milliseconds 250
}while($clock.Elapsed.TotalSeconds-lt 30)
if($touch-ne '1' -or $services-notmatch 'Bound services:\{Service\[label=TalkBack[,\]]'){throw 'TalkBack service not bound'}
$settings=@{font_scale=Device @('shell','settings','get','system','font_scale');touch_exploration_enabled=$touch;enabled_accessibility_services=Device @('shell','settings','get','secure','enabled_accessibility_services');accessibility_enabled=Device @('shell','settings','get','secure','accessibility_enabled')}
if($settings.font_scale-ne '2.0' -or $settings.accessibility_enabled-ne '1'){throw 'TalkBack/font precondition not applied'}
@{run_id=$RunId;case=$Case;serial=$owner.serial;settings=$settings;grant_location=[bool]$GrantLocation;status='PASS';finished_at=(Get-Date).ToString('o')}|ConvertTo-Json -Depth 4|Set-Content "$out/precondition.json" -Encoding utf8
Write-Output 'TALKBACK_PRECONDITION_PASS_NOT_CASE_ACCEPTANCE'
