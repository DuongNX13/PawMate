param([ValidateSet('Legacy','Candidate')][string]$Mode='Candidate')
$ErrorActionPreference='Stop'
. "$PSScriptRoot/PermissionOfflineSequence.ps1"
$root="$PSScriptRoot/../../../output-evidence/ui-v033-v034-runtime/day-122/closure-20261111-r43"
$r43=@(Get-ChildItem "$root/offline-sample-*.json" | Sort-Object Name | ForEach-Object {
 (Get-Content -LiteralPath $_.FullName -Raw | ConvertFrom-Json -AsHashtable).sample
})
$nativeOrder=@((Get-Content -LiteralPath "$root/commands.json" -Raw | ConvertFrom-Json) | ForEach-Object {$_.args -join ' '} |
 Where-Object {$_ -cin @('-s emulator-5556 shell svc wifi disable','-s emulator-5556 shell cmd connectivity airplane-mode enable')} |
 Select-Object -First 2)
if(($nativeOrder -join '|') -cne '-s emulator-5556 shell cmd connectivity airplane-mode enable|-s emulator-5556 shell svc wifi disable'){
 throw 'Recorded native order does not match R43'
}
if($r43.Count -ne 10 -or $r43[0].wifi -cne '0' -or @($r43[1..9] | Where-Object {$_.wifi -cne '2' -or $_.network_default -cne 'none'}).Count){
 throw 'R43 fixture does not prove the exact override sequence'
}
$pre1=@{wifi='1';airplane='0';network_default='wlan'}
$pre0=@{wifi='0';airplane='0';network_default='cellular'}
$post0=$r43[0]
function Replay($pre,$post,[int]$deadline=20000) {
 $script:clock=0;$script:airplane=$false;$script:i=0;$script:commands=[Collections.Generic.List[string]]::new()
 $disable={ $script:commands.Add('disable-wifi') }
 $enable={ $script:commands.Add('enable-airplane');$script:airplane=$true;$script:i=0 }
 $read={
   param($remaining)
   if($remaining -le 0){throw 'Reader called after budget'}
   $script:clock+=100
   $states=if($script:airplane){$post}else{$pre}
   $value=$states[[Math]::Min($script:i,$states.Count-1)]
   $script:commands.Add("read-$($value.airplane)/$($value.wifi)");$script:i++
   $value
 }
 if($Mode -ceq 'Legacy'){
   & $enable; & $disable
   if($script:commands[0] -ceq 'enable-airplane' -and $r43[1].wifi -ceq '2'){
     'RED: recorded R43 order enabled airplane before verified Wi-Fi OFF';exit 1
   }
   throw 'Legacy did not reproduce command order'
 }
 $result=Invoke-Day122OfflineSequence $disable $enable $read {$script:clock} {param($ms) $script:clock+=$ms} {} -DeadlineMs $deadline
 return @{result=$result;commands=$script:commands.ToArray()}
}
$passes=Replay @($pre1,$pre0,$pre0) @($post0,$post0)
if(-not $passes.result.accepted -or ($passes.commands -join ',') -cne 'disable-wifi,read-0/1,read-0/0,read-0/0,enable-airplane,read-1/0,read-1/0'){
 throw 'Ordered toggle fixture failed'
}
$persistent=Replay @($pre0,$pre0) $r43
if($persistent.result.accepted -or $persistent.result.stage -cne 'OFFLINE_AFTER_AIRPLANE' -or $persistent.result.consecutive_ready -ne 0 -or
 @($persistent.commands | Where-Object {$_ -ceq 'disable-wifi'}).Count -ne 1){throw 'R43 override sequence must be rejected without extra writes'}
$unstable=Replay @($pre1,$pre0,$pre1) @($post0,$post0)
if($unstable.result.accepted -or $unstable.commands -contains 'enable-airplane'){throw 'Unstable precondition enabled airplane'}
$timedOut=Replay @($pre0,$pre0) @($post0,$post0) 600
if($timedOut.result.accepted -or $timedOut.commands -contains 'enable-airplane'){throw 'Late Wi-Fi read was counted'}
'GREEN: ordered writes; R43 override rejected; unstable and late reads never trigger airplane'
