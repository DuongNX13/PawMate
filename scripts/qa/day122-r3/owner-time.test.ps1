param([switch]$RestoreDefect)
$ErrorActionPreference='Stop'
$json='{"start_time":"2026-10-20T05:17:19.9062846Z"}'
$owner=$json|ConvertFrom-Json
$live=[DateTime]::Parse('2026-10-20T05:17:19.9062846Z',[Globalization.CultureInfo]::InvariantCulture,[Globalization.DateTimeStyles]::RoundtripKind)
function Matches($actual,$stored){
 if($RestoreDefect){return $actual.ToUniversalTime().ToString('o') -eq $stored}
 $expected=if($stored -is [DateTime]){$stored.ToUniversalTime()}else{[DateTime]::Parse($stored,[Globalization.CultureInfo]::InvariantCulture,[Globalization.DateTimeStyles]::RoundtripKind).ToUniversalTime()}
 return $actual.ToUniversalTime().Ticks -eq $expected.Ticks
}
if(-not(Matches $live $owner.start_time)){throw 'Same exact UTC start time rejected'}
if(Matches ($live.AddTicks(1)) $owner.start_time){throw 'PID reuse with distinct start time accepted'}
if(-not(Matches $live '2026-10-20T05:17:19.9062846Z')){throw 'Roundtrip ISO string rejected'}
Write-Output '3 owner-time assertions PASS; exact UTC tick equality, no precision loss'
