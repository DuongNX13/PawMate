param([string]$DeviceId='emulator-5554')
$ErrorActionPreference='Stop';$root=(Resolve-Path(Join-Path $PSScriptRoot '../../..')).Path;$e=Join-Path $root 'output-evidence/ui-v033-v034-runtime/day-97/android';New-Item -ItemType Directory -Force -Path $e|Out-Null
if(@(& cmd /c subst|Where-Object{$_-match'^P:\:'}).Count){throw 'P: already mapped.'};$mapped=$false;$journeys=@();$started=Get-Date
try{& cmd /c subst P: 'D:\My Playground';if($LASTEXITCODE-ne 0){throw 'subst failed'};$mapped=$true
  foreach($row in @(
    @{id='vet-map-location';target='integration_test/day23_vet_finder_device_test.dart'},
    @{id='vet-detail-text2';target='integration_test/ui_a11y_vet_detail_large_text_device_test.dart'},
    @{id='health-add-text2';target='integration_test/ui_a11y_add_health_large_text_device_test.dart'},
    @{id='reminder-text2';target='integration_test/day14_reminder_large_text_device_test.dart'},
    @{id='notification-text2';target='integration_test/day15_notification_large_text_device_test.dart'}
  )){$out=Join-Path $e "$($row.id).stdout.log";$err=Join-Path $e "$($row.id).stderr.log";$p=Start-Process 'P:\tools\flutter\bin\flutter.bat' -ArgumentList @('test','--no-pub','-d',$DeviceId,$row.target) -WorkingDirectory 'P:\PawMate\mobile' -RedirectStandardOutput $out -RedirectStandardError $err -NoNewWindow -Wait -PassThru;$journeys+=[ordered]@{id=$row.id;target=$row.target;exit_code=$p.ExitCode;status=if($p.ExitCode-eq 0){'PASS'}else{'FAIL'};stdout_sha256=(Get-FileHash $out -Algorithm SHA256).Hash.ToLowerInvariant()};if($p.ExitCode-ne 0){break}}
}finally{if($mapped){& cmd /c subst P: /D|Out-Null}}
$left=@(& cmd /c subst|Where-Object{$_-match'^P:\:'});$adb="$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe";$o=[ordered]@{schema_version=1;day=97;started_at=$started.ToString('o');finished_at=(Get-Date).ToString('o');status=if($journeys.Count -eq 5 -and @($journeys|Where-Object status -ne 'PASS').Count -eq 0 -and $left.Count -eq 0){'PASS'}else{'FAIL'};device=[ordered]@{id=$DeviceId;api=((&$adb -s $DeviceId shell getprop ro.build.version.sdk)-join'').Trim()};journeys=$journeys;subst_rollback_pass=$left.Count -eq 0}
[IO.File]::WriteAllText((Join-Path $e 'day97-android-journeys.json'),"$($o|ConvertTo-Json -Depth 7)`n",[Text.UTF8Encoding]::new($false));$o|ConvertTo-Json -Depth 7;if($o.status-ne'PASS'){exit 1}
