param(
 [Parameter(Mandatory)][string]$Case,
 [ValidateSet('Capture','Input','Tap','DoubleTap','Gps','Inject','Reset','Bridge')][string]$Action='Capture',
 [string]$Label='', [string[]]$Arguments=@(), [int]$WaitMs=500,
 [string]$RunId='deviation-20260907', [string]$DeviceId='emulator-5556',
 [string]$ExpectedPackage='com.pawmate.pawmate_mobile', [switch]$Light
)
$ErrorActionPreference='Stop'
$root=(Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path
if($RunId -notmatch '^[a-zA-Z0-9_-]+$' -or $DeviceId -notmatch '^emulator-\d+$'){throw 'Invalid run/device'}
$base=Join-Path $root "output-evidence/ui-v033-v034-runtime/day-103/android-emulator/$RunId"
if($Case -notmatch '^[a-zA-Z0-9_-]+$'){throw 'Invalid case path'}
$dir=Join-Path $base $Case
if(Test-Path $dir){throw 'Preserve existing case evidence; use a new step ID'}
New-Item -ItemType Directory -Path $dir | Out-Null
$adb='C:\Users\duongnx\AppData\Local\Android\Sdk\platform-tools\adb.exe'
$serial=$DeviceId;$pkg='com.pawmate.pawmate_mobile';$script:seq=0
function Adb([string[]]$ArgsList){
 $script:seq++;$id='{0:D3}' -f $script:seq;$start=(Get-Date).ToString('o')
 $out=& $adb -s $serial @ArgsList 2> "$dir\$id.stderr.log";$ec=$LASTEXITCODE
 $out | Out-File "$dir\$id.stdout.log" -Encoding utf8
 [ordered]@{command=@('adb','-s',$serial)+$ArgsList;started_at=$start;finished_at=(Get-Date).ToString('o');exit_code=$ec} | ConvertTo-Json -Compress | Add-Content "$dir\commands.jsonl" -Encoding utf8
 if($ec -ne 0){throw "ADB command $id failed $ec"}; return ($out -join "`n")
}
function Xml {
 $script:seq++
 $captureCase="$Case-capture-$script:seq"
 & "$PSScriptRoot/Invoke-Day103Collector.ps1" -RunId $RunId -Case $captureCase -Serial $serial -ExpectedPackage $ExpectedPackage | Out-Null
 return [xml](Get-Content -LiteralPath "$base/$captureCase/device/screen.xml" -Raw)
}
function Tap([string]$Name){
 $ime=Adb @('shell','dumpsys','input_method')
 $ime | Out-File "$dir\input-method-before-tap.txt" -Encoding utf8
 if($ime -match 'mInputShown=true'){throw 'IME is showing: hide it using an observed system control before semantic Tap'}
 for($attempt=0;$attempt -lt 3;$attempt++){
  $x=Xml;$nodes=@($x.SelectNodes('/hierarchy/node/descendant-or-self::node') | Where-Object {$_.package -eq $ExpectedPackage -and ($_.'content-desc' -eq $Name -or $_.text -eq $Name -or $_.'resource-id' -eq $Name)})
  $x.Save("$dir\locator-$attempt.xml")
  if($nodes.Count -gt 0){break}
 }
 if($nodes.Count -ne 1){$x.Save("$dir\locator-failure.xml");throw "Locator '$Name' matches $($nodes.Count)"}
 if($nodes[0].enabled -ne 'true'){throw "Control '$Name' is disabled; no tap sent"}
 $n=[regex]::Matches($nodes[0].bounds,'\d+') | ForEach-Object {[int]$_.Value}
 Adb @('shell','input','tap',"$([int](($n[0]+$n[2])/2))","$([int](($n[1]+$n[3])/2))") | Out-Null
}
switch($Action){
 'Input' {Adb $Arguments | Out-Null}
 'Tap' {Tap $Label}
 'DoubleTap' {
  throw 'Deprecated: use evidence-backed Bridge gesture; never hard-code doubletap'
 }
 'Bridge' {
  throw 'Gesture injection is retired. TalkBack acceptance requires human native-emulator gestures.'
 }
 'Reset' {
  Adb @('shell','am','force-stop',$pkg) | Out-Null
  Adb @('shell','pm','clear',$pkg) | Out-Null
  Adb @('logcat','-c') | Out-Null
  Adb @('shell','am','start','-n',"$pkg/.MainActivity") | Out-Null
 }
 'Gps' {Tap 'Dùng khu vực hiện tại'}
}
if($Action -in @('Gps','Inject')){
 for($i=0;$i -lt 14;$i++) {Adb @('emu','geo','fix','106.7009','10.7769') | Out-Null;Start-Sleep -Milliseconds 400}
}
if($WaitMs -lt 0 -or $WaitMs -gt 10000){throw 'Wait outside bound'}
Start-Sleep -Milliseconds $WaitMs
$xml=Xml;$xml.Save("$dir\screen.xml")
Adb @('shell','screencap','-p','/sdcard/d103-step.png') | Out-Null
Adb @('pull','/sdcard/d103-step.png',"$dir\screen.png") | Out-Null
if(-not $Light){
foreach($svc in @('location','accessibility','window')){Adb @('shell','dumpsys',$svc) | Out-File "$dir\$svc.txt" -Encoding utf8}
Adb @('shell','dumpsys','package',$pkg) | Out-File "$dir\package.txt" -Encoding utf8
}
Adb @('logcat','-d','-v','threadtime') | Out-File "$dir\logcat.txt" -Encoding utf8
$settings=[ordered]@{}
foreach($key in @('accessibility_enabled','enabled_accessibility_services','touch_exploration_enabled')){$settings[$key]=Adb @('shell','settings','get','secure',$key)}
$settings['font_scale']=Adb @('shell','settings','get','system','font_scale')
$settings | ConvertTo-Json | Out-File "$dir\settings.json" -Encoding utf8
$nodes=@($xml.SelectNodes('//node') | Where-Object {$_.'content-desc' -or $_.text -or $_.class -eq 'android.widget.EditText'} | ForEach-Object {[ordered]@{label=$_.'content-desc';text=$_.text;id=$_.'resource-id';class=$_.class;enabled=$_.enabled;focused=$_.focused;accessibility_focused=$_.'accessibility-focused';live_region=$_.'live-region';state_description=$_.'state-description';actions=$_.actions;bounds=$_.bounds}})
$nodes | ConvertTo-Json -Depth 4 | Out-File "$dir\nodes.json" -Encoding utf8
$nodes | ConvertTo-Json -Depth 4
