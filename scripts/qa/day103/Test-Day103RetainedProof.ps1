$ErrorActionPreference='Stop'
$dir='D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-103/android-emulator/closure-20260907-152224-r3'
$command=Get-Content "$dir/expected-root-negative/command.json" -Raw|ConvertFrom-Json
$events=@(Get-Content "$dir/expected-root-negative/device/screen.xml.events.jsonl"|ForEach-Object {$_|ConvertFrom-Json})
$connect=$events|Where-Object stage -eq CONNECTING
$notReady=$events|Where-Object stage -eq ROOT_NOT_READY
$finish=$events|Where-Object stage -eq FINISHED
$probe=& ffprobe -v error -select_streams v:0 -show_entries stream=duration,nb_frames,width,height -of json "$dir/hybrid-touch-correction-on/video.mp4" 2> "$dir/video-validation.stderr.txt"
$probeExit=$LASTEXITCODE
$probe|Set-Content "$dir/video-validation.ffprobe.json" -Encoding utf8
$stream=($probe -join "`n"|ConvertFrom-Json).streams[0]
$tests=Get-Content "$dir/acceptance-tests.result.json" -Raw|ConvertFrom-Json
$checks=[ordered]@{
 negative_exit_2=($command.exit_code-eq 2-and -not $command.timed_out)
 negative_deadline=($notReady.device_uptime_ms-$connect.device_uptime_ms-ge 5000-and $notReady.device_uptime_ms-$connect.device_uptime_ms-le 5500)
 negative_records_actual_package=($notReady.active_root.package-eq 'com.pawmate.pawmate_mobile')
 negative_finished_controlled=($finish.exit_code-eq 2)
 negative_no_false_ready=(@($events|Where-Object stage -eq READY).Count-eq 0)
 video_decodable=($probeExit-eq 0-and [int]$stream.nb_frames-gt 0)
 video_full_observation=([double]$stream.duration-ge 180)
 validator_suite_exit_zero=($tests.exit_code-eq 0)
}
$status=if(@($checks.Values|Where-Object {-not $_}).Count){'FAIL'}else{'PASS'}
@{status=$status;scope='Retained harness proof only; NOT Day103 acceptance';checks=$checks;timestamp=(Get-Date).ToString('o')}|ConvertTo-Json -Depth 5|Set-Content "$dir/retained-harness-validation.json" -Encoding utf8
$checks|ConvertTo-Json
if($status-ne 'PASS'){exit 1}
