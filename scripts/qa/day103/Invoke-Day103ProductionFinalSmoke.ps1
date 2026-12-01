param([Parameter(Mandatory)][string]$RunId)
$ErrorActionPreference='Stop'
$root=(Resolve-Path "$PSScriptRoot/../../..").Path
$run=Join-Path $root "output-evidence/ui-v033-v034-runtime/day-103/android-emulator/$RunId"
$out=Join-Path $run 'production-final-smoke'
if(Test-Path $out){throw 'Preserve production smoke evidence'}
New-Item -ItemType Directory $out|Out-Null
$adb='C:/Users/duongnx/AppData/Local/Android/Sdk/platform-tools/adb.exe';$pkg='com.pawmate.pawmate_mobile'
$apk=Join-Path $run 'production-final.apk';$builds=Get-Content (Join-Path $run 'final-builds.json') -Raw|ConvertFrom-Json
$commands=[Collections.Generic.List[object]]::new();$started=(Get-Date).ToString('o');$status='BLOCKED';$reason=''
function Adb([string[]]$a){$s=(Get-Date).ToString('o');$v=&$adb -s emulator-5556 @a 2>&1;$c=$LASTEXITCODE;$script:commands.Add([ordered]@{args=$a;started_at=$s;finished_at=(Get-Date).ToString('o');exit_code=$c;stdout=($v-join"`n")});if($c-ne0){throw "ADB failed: $($a-join' ')"};($v-join"`n").Trim()}
try{
 $hash=(Get-FileHash $apk).Hash;if($hash-ne$builds.production_apk_sha256){throw 'Production APK source hash mismatch'}
 Adb @('install','-r','-t',$apk)|Out-Null
 $path=(Adb @('shell','pm','path',$pkg))-replace'^package:','';$installed=(Adb @('shell','sha256sum',$path)).Split(' ')[0].ToUpperInvariant()
 if($installed-ne$builds.production_apk_sha256){throw 'Installed production APK hash mismatch'}
 Adb @('logcat','-c')|Out-Null;Adb @('shell','am','force-stop',$pkg)|Out-Null;Adb @('shell','am','start','-n',"$pkg/.MainActivity")|Out-Null;Start-Sleep -Seconds 7
 if((Adb @('shell','pidof',$pkg))-notmatch'^\d+$'){throw 'Production package did not remain running'}
 $log=Adb @('logcat','-d','-b','all','-v','threadtime');$log|Set-Content (Join-Path $out 'logcat.txt') -Encoding utf8
 if($log-match"FATAL EXCEPTION.*$pkg|ANR in $pkg|PlatformException|E/flutter"){throw 'Fatal/ANR/Flutter platform error in production smoke'}
 Adb @('shell','dumpsys','activity','activities')|Set-Content (Join-Path $out 'activity.txt') -Encoding utf8
 & node "$PSScriptRoot/grpc-screenshot.mjs" $run (Join-Path $out 'screen.png') 1> (Join-Path $out 'screen.stdout.log') 2> (Join-Path $out 'screen.stderr.log');if($LASTEXITCODE-ne0){throw 'Production screenshot failed'}
 $availability=Get-Content (Join-Path $root 'mobile/lib/app/router/app_feature_availability.dart') -Raw
 if($availability-notmatch"(?s)PAWMATE_RESCUE_BROWSE_ENABLED'.{0,160}defaultValue:\s*false"-or$availability-notmatch"(?s)PAWMATE_RESCUE_CREATE_ENABLED'.{0,160}defaultValue:\s*false"){throw 'Production default feature flags not both false'}
 $status='PASS'
}catch{$reason=$_.Exception.Message}
finally{$commands|ConvertTo-Json -Depth 6|Set-Content (Join-Path $out 'commands.json') -Encoding utf8;[ordered]@{status=$status;reason=$reason;started_at=$started;finished_at=(Get-Date).ToString('o');source_apk_sha256=$builds.production_apk_sha256;installed_apk_sha256=if($installed){$installed}else{''};rescue_browse_default=$false;rescue_create_default=$false;device='emulator-5556'}|ConvertTo-Json|Set-Content (Join-Path $out 'result.json') -Encoding utf8}
if($status-ne'PASS'){throw $reason}
Write-Output 'PRODUCTION_FINAL_SMOKE_PASS'
