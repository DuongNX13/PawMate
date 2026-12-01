param(
  [ValidateSet('Capture','Tap','Reset','GpsSetup','Scroll','Text','Back','Restore','FinalizeBlocked')][string]$Action='Capture',
  [string]$Case='inspection',
  [string]$Label='',
  [string]$DeviceId='emulator-5556'
)
$ErrorActionPreference='Stop'
$root=(Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path
$e=Join-Path $root 'output-evidence/ui-v033-v034-runtime/day-103/android-emulator'
$adb='C:\Users\duongnx\AppData\Local\Android\Sdk\platform-tools\adb.exe'
$pkg='com.pawmate.pawmate_mobile'
$dir=Join-Path $e $Case
New-Item -ItemType Directory -Force -Path $dir|Out-Null
$started=Get-Date
if($Action-eq 'FinalizeBlocked') {
  $protected=Get-Content -Raw (Join-Path $root 'output-evidence/ui-v033-v034-runtime/day-103/windows/protected-before.json')|ConvertFrom-Json
  $mismatch=@($protected|Where-Object{(Get-FileHash $_.Path).Hash-ne $_.Hash})
  $devices=(& $adb devices -l)-join "`n"
  $mapping=(& cmd /c subst)-join "`n"
  $artifacts=@(Get-ChildItem $e -File -Recurse|Where-Object{$_.Name-notin @('manifest.json','validation.json')}|ForEach-Object{[ordered]@{path=$_.FullName.Substring($root.Length+1).Replace('\','/');bytes=$_.Length;sha256=(Get-FileHash $_.FullName -Algorithm SHA256).Hash.ToLowerInvariant()}})
  $result=[ordered]@{
    gate_id='D103-ANDROID-REVALIDATION-20260904';decision='BLOCKED';completed_at=(Get-Date).ToString('o')
    reason='AER-02 GPS fixture not delivered by Android location providers after one synchronized injection correction; product timeout observed, root cause unproven.'
    git_head=((& git -C $root rev-parse HEAD)-join'').Trim()
    protected_checked=$protected.Count;protected_mismatch=$mismatch.Count
    emulator_stopped=($devices-notmatch 'emulator-5556');p_mapping_absent=($mapping-notmatch 'P:')
    original_gate_sha256=(Get-FileHash (Join-Path $root 'docs/management/gates/D103-EXIT-20260904.json')).Hash.ToLowerInvariant()
    baseline_limitations=@('No comprehensive pre-lane dirty source fingerprint was captured. Seven protected files compare with Day103 Windows baseline only.','Initial preflight timestamp was not captured; recorded as unavailable.','Original pre-lane installed app data was not backed up; QA app data cleared and immutable Day103 APK restored.')
    cases=@([ordered]@{id='AER-01';status='PARTIAL';note='Install and launch successful; original APK hash verified again on restored device. Initial screenshot alone not full stable-render proof.'},[ordered]@{id='AER-02';status='BLOCKED';note='Two attempts including one correction; system provider retains old location.'})
    not_run=@('AER-03','AER-04','AER-05','AER-06','AER-07','AER-08','AER-TB-01','AER-TB-02','AER-TB-03','AER-TB-04','AER-TB-05','AER-TB-06')
    talkback=[ordered]@{installed=$true;version='15.0.0.639625893';journeys_executed=$false}
    next_day_status='Day104 and Day105 NOT_STARTED pending this lane closure'
  }
  [IO.File]::WriteAllText((Join-Path $e 'validation.json'),($result|ConvertTo-Json -Depth 8),[Text.UTF8Encoding]::new($false))
  [IO.File]::WriteAllText((Join-Path $e 'manifest.json'),(@{generated_at=(Get-Date).ToString('o');scope='Local raw evidence; not uploaded';redaction_status='NOT_CERTIFIED_FOR_UPLOAD';artifacts=$artifacts}|ConvertTo-Json -Depth 8),[Text.UTF8Encoding]::new($false))
  $result|ConvertTo-Json -Depth 8
  exit 2
}
function Adb([string[]]$Arguments) {
  $out=& $adb -s $DeviceId @Arguments 2> (Join-Path $dir 'command.stderr.log')
  $ec=$LASTEXITCODE
  $out | Out-File (Join-Path $dir 'commands.stdout.log') -Append -Encoding utf8
  if($ec-ne 0){throw "ADB exit $ec : $($Arguments -join ' ')"}
  return ($out -join "`n")
}
function Dump {
  Adb @('shell','uiautomator','dump','/sdcard/d103.xml')|Out-Null
  return [xml](Adb @('shell','cat','/sdcard/d103.xml'))
}
switch($Action){
  'Tap' {
    $xml=Dump
    $nodes=@($xml.SelectNodes('//node')|Where-Object { $_.'content-desc' -eq $Label -or $_.text -eq $Label -or $_.'resource-id' -eq $Label })
    if($nodes.Count-ne 1){throw "Expected one node for '$Label', found $($nodes.Count)"}
    $b=[regex]::Matches($nodes[0].bounds,'\d+')|ForEach-Object{[int]$_.Value}
    Adb @('shell','input','tap',"$([int](($b[0]+$b[2])/2))","$([int](($b[1]+$b[3])/2))")|Out-Null
  }
  'Reset' {
    Adb @('shell','pm','clear',$pkg)|Out-Null
    Adb @('shell','logcat','-c')|Out-Null
    Adb @('shell','am','start','-n',"$pkg/.MainActivity")|Out-Null
  }
  'GpsSetup' {
    Adb @('shell','cmd','location','set-location-enabled','true')|Out-Null
    Adb @('shell','pm','grant',$pkg,'android.permission.ACCESS_COARSE_LOCATION')|Out-Null
    Adb @('shell','pm','grant',$pkg,'android.permission.ACCESS_FINE_LOCATION')|Out-Null
    Adb @('emu','geo','fix','106.7009','10.7769')|Out-Null
  }
  'Scroll' {Adb @('shell','input','swipe','950','2000','950','900','450')|Out-Null}
  'Text' {Adb @('shell','input','text',$Label)|Out-Null}
  'Back' {Adb @('shell','input','keyevent','4')|Out-Null}
  'Restore' {
    Adb @('shell','settings','put','secure','accessibility_enabled','0')|Out-Null
    Adb @('shell','settings','delete','secure','enabled_accessibility_services')|Out-Null
    Adb @('shell','settings','put','secure','touch_exploration_enabled','0')|Out-Null
    Adb @('shell','settings','put','system','font_scale','1.0')|Out-Null
    Adb @('shell','cmd','location','set-location-enabled','true')|Out-Null
  }
}
if($Action-ne 'Capture'){Start-Sleep -Milliseconds 800}
$xml=Dump
[IO.File]::WriteAllText((Join-Path $dir 'screen.xml'),$xml.OuterXml,[Text.UTF8Encoding]::new($false))
Adb @('shell','screencap','-p','/sdcard/d103.png')|Out-Null
Adb @('pull','/sdcard/d103.png',(Join-Path $dir 'screen.png'))|Out-Null
foreach($service in 'location','accessibility'){
  $out=Adb @('shell','dumpsys',$service)
  [IO.File]::WriteAllText((Join-Path $dir "$service.txt"),$out,[Text.UTF8Encoding]::new($false))
}
$package=Adb @('shell','dumpsys','package',$pkg)
[IO.File]::WriteAllText((Join-Path $dir 'package.txt'),$package,[Text.UTF8Encoding]::new($false))
$log=Adb @('logcat','-d','-v','threadtime','-t','1500')
[IO.File]::WriteAllText((Join-Path $dir 'logcat.txt'),$log,[Text.UTF8Encoding]::new($false))
$nodes=@($xml.SelectNodes('//node')|Where-Object{$_.'content-desc' -or $_.text}|ForEach-Object{[ordered]@{label=$_.'content-desc';text=$_.text;id=$_.'resource-id';class=$_.class;enabled=$_.enabled;focused=$_.focused;bounds=$_.bounds}})
$record=[ordered]@{case=$Case;action=$Action;label=$Label;serial=$DeviceId;started_at=$started.ToString('o');finished_at=(Get-Date).ToString('o');command_exit_code=0;verdict='OBSERVED_NOT_YET_REVIEWED';nodes=$nodes}
[IO.File]::WriteAllText((Join-Path $dir 'observation.json'),($record|ConvertTo-Json -Depth 8),[Text.UTF8Encoding]::new($false))
$nodes|ConvertTo-Json -Depth 4
