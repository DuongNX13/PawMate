param(
 [Parameter(Mandatory)][string]$RunId,
 [Parameter(Mandatory)][string]$Case,
 [Parameter(Mandatory)][string]$Apk,
 [Parameter(Mandatory)][string]$ExpectedSha256,
 [string]$DeviceId='emulator-5556'
)
$ErrorActionPreference='Stop'
if($RunId -notmatch '^[\w-]+$' -or $Case -notmatch '^[\w-]+$'){throw 'Invalid ID'}
$source=(Resolve-Path -LiteralPath $Apk).Path
$hash=(Get-FileHash -LiteralPath $source -Algorithm SHA256).Hash
if($hash -ne $ExpectedSha256){throw 'Source hash mismatch; no install'}
$root=(Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path
$base=Join-Path $root "output-evidence/ui-v033-v034-runtime/day-103/android-emulator/$RunId"
$dir=Join-Path $base $Case
if(Test-Path -LiteralPath $dir){throw 'Preserve existing artifact evidence'}
New-Item -ItemType Directory -Path $dir|Out-Null
$adb='C:\Users\duongnx\AppData\Local\Android\Sdk\platform-tools\adb.exe'
$script:seq=0
function Invoke-Adb([string[]]$ArgsList){
 $script:seq++;$id='{0:D3}' -f $script:seq;$start=(Get-Date).ToString('o')
 $output=& $adb -s $DeviceId @ArgsList 2> "$dir/$id.stderr.log";$code=$LASTEXITCODE
 $output|Out-File "$dir/$id.stdout.log" -Encoding utf8
 [ordered]@{command=@('adb','-s',$DeviceId)+$ArgsList;started_at=$start;finished_at=(Get-Date).ToString('o');exit_code=$code}|ConvertTo-Json -Compress|Add-Content "$dir/commands.jsonl" -Encoding utf8
 if($code -ne 0){throw "ADB $id failed: $code"};return ($output -join "`n")
}
Invoke-Adb @('install','-r',$source)|Out-Null
$packagePath=Invoke-Adb @('shell','pm','path','com.pawmate.pawmate_mobile')
if($packagePath -notmatch '^package:(/data/app/[^\r\n]+/base.apk)$'){throw 'Unexpected installed package path'}
Invoke-Adb @('pull',$Matches[1],"$dir/installed-base.apk")|Out-Null
$installed=(Get-FileHash "$dir/installed-base.apk" -Algorithm SHA256).Hash
if($installed -ne $hash){throw 'Installed APK differs from source'}
Invoke-Adb @('shell','am','force-stop','com.pawmate.pawmate_mobile')|Out-Null
Invoke-Adb @('logcat','-c')|Out-Null
Invoke-Adb @('shell','am','start','-W','-n','com.pawmate.pawmate_mobile/.MainActivity')|Out-Null
& (Join-Path $PSScriptRoot 'Invoke-Day103DeviceStep.ps1') -RunId $RunId -Case "$Case-observed" -DeviceId $DeviceId -Action Capture|Out-Null
[ordered]@{source=$source;source_sha256=$hash;installed_sha256=$installed;hash_match=$true;captured_at=(Get-Date).ToString('o');device=$DeviceId;verdict='REVIEW_REQUIRED';note='Install/cold-start/capture is not acceptance PASS; review stable screen and diagnostics'}|ConvertTo-Json|Out-File "$dir/provenance.json" -Encoding utf8
Get-Content "$dir/provenance.json"
