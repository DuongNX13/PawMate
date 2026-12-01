param(
 [Parameter(Mandatory)][ValidatePattern('^closure-[0-9-]+-r[34]$')][string]$RunId,
 [ValidatePattern('^c[0-9]+$')][string]$Attempt=''
)
$ErrorActionPreference='Stop'
$root=(Resolve-Path "$PSScriptRoot/../../..").Path
$run=Join-Path $root "output-evidence/ui-v033-v034-runtime/day-103/android-emulator/$RunId"
$evidenceCase=if($Attempt){"AER-01-$Attempt"}else{'AER-01'}
$out=Join-Path $run $evidenceCase
if(Test-Path $out){throw 'Preserve AER-01 evidence'}
New-Item -ItemType Directory $out|Out-Null
$adb='C:/Users/duongnx/AppData/Local/Android/Sdk/platform-tools/adb.exe';$pkg='com.pawmate.pawmate_mobile'
$apk=Join-Path $root 'output-evidence/ui-v033-v034-runtime/day-103/windows/pawmate-day103-location-picker-debug.apk'
$expected='E69C72EB2AAA7C36C5D32740D32AB041D1FAB40C38E2F0B0C6EA83AA1063C3AD'
$commands=[Collections.Generic.List[object]]::new();$status='BLOCKED';$reason='';$started=(Get-Date).ToString('o')
function RunAdb([string[]]$Arguments){$s=(Get-Date).ToString('o');$v=&$adb -s emulator-5556 @Arguments 2>&1;$c=$LASTEXITCODE;$script:commands.Add([ordered]@{args=$Arguments;started_at=$s;finished_at=(Get-Date).ToString('o');exit_code=$c;stdout=($v-join"`n")});if($c-ne0){throw "ADB failed: $($Arguments-join' ')"};($v-join"`n").Trim()}
try{
 $actual=(Get-FileHash -LiteralPath $apk -Algorithm SHA256).Hash;if($actual-ne$expected){throw 'Immutable APK source hash mismatch'}
 RunAdb @('install','-r',$apk)|Out-Null
 $path=(RunAdb @('shell','pm','path',$pkg))-replace'^package:','';if(-not$path){throw 'Installed package path missing'}
 $installed=(RunAdb @('shell','sha256sum',$path)).Split(' ')[0].ToUpperInvariant();if($installed-ne$expected){throw "Installed APK hash mismatch: $installed"}
 RunAdb @('logcat','-c')|Out-Null;RunAdb @('shell','am','force-stop',$pkg)|Out-Null;RunAdb @('shell','am','start','-n',"$pkg/.MainActivity")|Out-Null;Start-Sleep -Seconds 7
 $appPid=RunAdb @('shell','pidof',$pkg);if($appPid-notmatch'^\d+$'){throw 'Package did not remain running'}
 $activity=RunAdb @('shell','dumpsys','activity','activities');$activity|Set-Content (Join-Path $out 'activity.txt') -Encoding utf8
 $log=RunAdb @('logcat','-d','-v','threadtime');$log|Set-Content (Join-Path $out 'logcat.txt') -Encoding utf8
 if($log-match"FATAL EXCEPTION.*$pkg|ANR in $pkg"){throw 'PawMate fatal/ANR in cold-launch window'}
 & node "$PSScriptRoot/grpc-screenshot.mjs" $run (Join-Path $out 'cold-launch.png') 1> (Join-Path $out 'screenshot.stdout.log') 2> (Join-Path $out 'screenshot.stderr.log');if($LASTEXITCODE-ne0){throw 'gRPC screenshot failed'}
 $status='OBSERVED_REVIEW_REQUIRED'
}catch{$reason=$_.Exception.Message}
finally{$commands|ConvertTo-Json -Depth 6|Set-Content (Join-Path $out 'commands.json') -Encoding utf8;[ordered]@{case_id='AER-01';started_at=$started;finished_at=(Get-Date).ToString('o');status=$status;reason=$reason;source_apk_sha256=$expected;device='emulator-5556'}|ConvertTo-Json|Set-Content (Join-Path $out 'result.json') -Encoding utf8}
if($status-eq'BLOCKED'){$reason;exit 1}
