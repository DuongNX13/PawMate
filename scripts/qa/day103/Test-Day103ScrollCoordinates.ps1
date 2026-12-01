param([switch]$Counterfactual)
$ErrorActionPreference='Stop'
. "$PSScriptRoot/Get-Day103ScrollCoordinates.ps1"
$target=[pscustomobject]@{bounds=@(53,2099,1028,2337);center_y=2218}
$scroll=if($Counterfactual){@{x=378;y=1680;end_x=378;end_y=720;x2=702;y2=1680;end_x2=702;end_y2=720}}else{Get-Day103ScrollCoordinates -Target $target -Width 1080 -Height 2400 -Direction up}
if($scroll.y-lt $target.bounds[1] -or $scroll.y-ge $target.bounds[3]){throw "SCROLL_START_OUTSIDE_CONTENT y=$($scroll.y)"}
if($scroll.end_y-ge $scroll.y -or $scroll.x-lt $target.bounds[0] -or $scroll.x2-ge $target.bounds[2]){throw 'SCROLL_DIRECTION_OR_X_INVALID'}
Write-Output "SCROLL_ANCHOR_GREEN y=$($scroll.y) end_y=$($scroll.end_y)"
