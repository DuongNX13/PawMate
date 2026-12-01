param([ValidateSet('Smoke','Collect')][string]$Phase)
$ErrorActionPreference='Stop'
$root='D:/My Playground/PawMate'
$out="$root/output-evidence/ui-v033-v034-runtime/day-122/run-20261020-r1"
$adb='C:/Users/duongnx/AppData/Local/Android/Sdk/platform-tools/adb.exe'
$utf8=[Text.UTF8Encoding]::new($false)
function Save($name,$value){
 $file="$out/$name"
 if(Test-Path -LiteralPath $file){throw "Immutable evidence exists: $name"}
 [IO.File]::WriteAllText($file,($value|ConvertTo-Json -Depth 12),$utf8)
}
function Run($name,[string[]]$arguments,[int]$timeout=20000){
 $stdout="$out/final-$name.stdout.log";$stderr="$out/final-$name.stderr.log"
 if((Test-Path -LiteralPath $stdout)-or(Test-Path -LiteralPath $stderr)){throw 'Receipt exists'}
 $p=[Diagnostics.Process]::new();$p.StartInfo.FileName=$adb
 $p.StartInfo.Arguments=(@('-s','emulator-5556')+$arguments)-join ' '
 $p.StartInfo.UseShellExecute=$false;$p.StartInfo.CreateNoWindow=$true
 $p.StartInfo.RedirectStandardOutput=$true;$p.StartInfo.RedirectStandardError=$true
 $start=Get-Date
 if(-not $p.Start()){throw 'ADB start failed'}
 $ownedStart=$p.StartTime
 $o=$p.StandardOutput.ReadToEndAsync();$e=$p.StandardError.ReadToEndAsync()
 if(-not $p.WaitForExit($timeout)){
  if(-not $p.HasExited -and $p.StartTime-eq $ownedStart){$p.Kill();$p.WaitForExit()}
  throw "Bounded timeout: $name"
 }
 $p.WaitForExit()
 $text=$o.GetAwaiter().GetResult()
 [IO.File]::WriteAllText($stdout,$text,$utf8)
 [IO.File]::WriteAllText($stderr,$e.GetAwaiter().GetResult(),$utf8)
 Save "final-$name.result.json" @{command=@($adb,'-s','emulator-5556')+$arguments;start=$start.ToString('o');end=(Get-Date).ToString('o');exit_code=$p.ExitCode}
 if($p.ExitCode-ne 0){throw "ADB failure: $name"}
 return $text
}
if($Phase-eq 'Smoke'){
 $baseline=Get-Content "$out/baseline.json" -Raw|ConvertFrom-Json
 $apk="$root/$($baseline.immutable_apk.path)"
 if((Get-FileHash -LiteralPath $apk -Algorithm SHA256).Hash.ToLower()-ne $baseline.immutable_apk.sha256){throw 'Immutable APK drift'}
 $installed=Run 'install' @('install','-r',('"'+$apk+'"')) 120000
 if($installed-notmatch 'Success'){throw 'Install not confirmed'}
 $remote=(Run 'package-path' @('shell','pm','path','com.pawmate.pawmate_mobile')).Trim()-replace '^package:',''
 if($remote-notmatch '^/data/app/.+/base.apk$'){throw 'Unexpected installed path'}
 $hash=Run 'installed-hash' @('shell','sha256sum',$remote)
 if($hash-notmatch $baseline.immutable_apk.sha256){throw 'Installed APK differs'}
 $null=Run 'force-stop' @('shell','am','force-stop','com.pawmate.pawmate_mobile')
 $launch=Run 'launch' @('shell','am','start','-W','-n','com.pawmate.pawmate_mobile/.MainActivity') 30000
 $null=Run 'ui-dump' @('shell','uiautomator','dump','/sdcard/day122-final-ui.xml') 15000
 $null=Run 'ui-pull' @('pull','/sdcard/day122-final-ui.xml',('"'+"$out/final-production-ui.xml"+'"'))
 $null=Run 'screen' @('shell','screencap','-p','/sdcard/day122-final-production.png')
 $null=Run 'screen-pull' @('pull','/sdcard/day122-final-production.png',('"'+"$out/final-production-native.png"+'"'))
 $before=Run 'activity-before-back' @('shell','dumpsys','activity','activities')
 $null=Run 'system-back' @('shell','input','keyevent','KEYCODE_BACK')
 $after=Run 'activity-after-back' @('shell','dumpsys','activity','activities')
 Save 'final-production-smoke.json' @{installed_hash_matches=$true;launch=$launch;ui_review='REQUIRED';system_back='DISPATCHED_OUTCOME_REVIEW_REQUIRED';scope='Production cold launch and OS Back only; not authenticated business navigation or TalkBack';at=(Get-Date).ToString('o')}
}
if($Phase-eq 'Collect'){
 $null=Run 'logcat' @('logcat','-d','-v','threadtime')
 $null=Run 'accessibility' @('shell','dumpsys','accessibility')
 $null=Run 'package' @('shell','dumpsys','package','com.pawmate.pawmate_mobile')
 $null=Run 'location' @('shell','dumpsys','location')
 # Only exact files created by this lane. No recursive removal or package data clear.
 $owned=@('/sdcard/day122-production.png','/sdcard/day122-oracle-hang.png','/sdcard/day122-final-ui.xml','/sdcard/day122-final-production.png','/data/local/tmp/day122-owned-hero.png')
 foreach($p in $owned){if($p-notmatch '^/(sdcard/day122-[a-z.-]+|data/local/tmp/day122-owned-hero\.png)$'){throw 'Unowned cleanup path'}}
 $null=Run 'remove-owned-temporaries' (@('shell','rm','-f')+$owned)
 $remaining=Run 'temporary-readback' @('shell','ls','/data/local/tmp')
 if($remaining-match 'day122-owned-hero'){throw 'Owned fixture remains'}
 Save 'device-temporary-cleanup.json' @{removed=$owned;shared_paths_untouched=$true;decision='PASS';at=(Get-Date).ToString('o')}
}
