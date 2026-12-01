function Get-Day103ScrollCoordinates {
 param(
  [Parameter(Mandatory)]$Target,
  [Parameter(Mandatory)][int]$Width,
  [Parameter(Mandatory)][int]$Height,
  [Parameter(Mandatory)][ValidateSet('up','down')][string]$Direction
 )
 $bounds=@($Target.bounds)
 if($bounds.Count-ne 4 -or $Width-le 0 -or $Height-le 0 -or ($bounds[2]-$bounds[0])-lt 200){throw 'SCROLL_ANCHOR_INVALID'}
 $distance=[int][math]::Round($Height*0.45)
 $center=[int]$Target.center_y
 if($Direction-eq 'up'){
  # Start in the upper quarter of the semantic anchor, away from Android's
  # bottom gesture exclusion area.
  $anchorY=[int][math]::Round($bounds[1]+(($bounds[3]-$bounds[1])*0.25))
  $startY=[int][math]::Min($Height-250,[math]::Max($distance+150,$anchorY))
  $endY=$startY-$distance
 }else{
  $startY=[int][math]::Max(150,[math]::Min($Height-$distance-150,$center))
  $endY=$startY+$distance
 }
 if($startY-lt $bounds[1] -or $startY-ge $bounds[3]){throw 'SCROLL_ANCHOR_OUTSIDE_TARGET'}
 $x=[int][math]::Round($bounds[0]+($bounds[2]-$bounds[0])*0.33)
 $x2=[int][math]::Round($bounds[0]+($bounds[2]-$bounds[0])*0.67)
 @{x=$x;y=$startY;end_x=$x;end_y=$endY;x2=$x2;y2=$startY;end_x2=$x2;end_y2=$endY}
}
