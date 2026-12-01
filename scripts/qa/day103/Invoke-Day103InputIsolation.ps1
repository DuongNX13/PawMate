param([switch]$Restore)
$ErrorActionPreference='Stop'
$adb='C:/Users/duongnx/AppData/Local/Android/Sdk/platform-tools/adb.exe'
$dir='D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-103/android-emulator/closure-20260907-152224-r3/input-isolation'
if(-not $Restore){
 if(Test-Path $dir){throw 'Preserve first diagnostic; do not repeat'}
 New-Item -ItemType Directory -Path $dir | Out-Null
}
function Adb([string[]]$Arguments){
 $stamp=[guid]::NewGuid().ToString('N')
 $result=& $adb -s emulator-5556 @Arguments 2> "$dir/$stamp.stderr.txt"
 $code=$LASTEXITCODE
 $result | Set-Content "$dir/$stamp.stdout.txt" -Encoding utf8
 @{command=$Arguments;exit_code=$code;timestamp=(Get-Date).ToString('o');artifact=$stamp} | ConvertTo-Json -Compress | Add-Content "$dir/commands.jsonl" -Encoding utf8
 if($code-ne 0){throw "ADB failed: $code"}
 return ($result -join "`n").Trim()
}
if($Restore){
 $state=Get-Content "$dir/settings-before.json" -Raw | ConvertFrom-Json
 foreach($p in $state.PSObject.Properties){
  if($p.Value-eq 'null'){Adb @('shell','settings','delete','secure',$p.Name)|Out-Null}
  else{Adb @('shell','settings','put','secure',$p.Name,[string]$p.Value)|Out-Null}
 }
}else{
 $state=[ordered]@{}
 foreach($key in @('enabled_accessibility_services','accessibility_enabled','touch_exploration_enabled')){
  $state[$key]=Adb @('shell','settings','get','secure',$key)
 }
 $state|ConvertTo-Json|Set-Content "$dir/settings-before.json" -Encoding utf8
 Adb @('shell','dumpsys','input')|Set-Content "$dir/input-before.txt" -Encoding utf8
 Adb @('shell','dumpsys','accessibility')|Set-Content "$dir/accessibility-before.txt" -Encoding utf8
 $remaining=($state.enabled_accessibility_services -split ':' | Where-Object {$_ -notmatch '^com.google.android.marvin.talkback/' -and $_ -ne 'null'}) -join ':'
 Adb @('shell','settings','put','secure','enabled_accessibility_services',("'"+$remaining+"'"))|Out-Null
}
Adb @('shell','dumpsys','accessibility')|Set-Content "$dir/accessibility-after-$Restore.txt" -Encoding utf8
Write-Output 'DIAGNOSTIC_ONLY: human input verification required; not acceptance evidence'
