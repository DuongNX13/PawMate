$HubLandmarks = [ordered]@{
 tools='Công cụ & Tiện ích'; timeline='Timeline, Lịch sử y tế'; vaccine='Tiêm chủng, Sổ tiêm online';
 medication='Uống thuốc, Nhắc nhở uống'; condition='Thể trạng, Theo dõi cân nặng';
 reminder_heading='Lịch nhắc quan trọng'; reminder='Mở lịch nhắc sức khỏe'; knowledge='Hướng dẫn & Kiến thức';
 first_article='CẤP CỨU. Dấu hiệu hạ thân nhiệt và cách xử lý ban đầu';
 prevention_article='PHÒNG NGỪA. Checklist tiêm phòng theo từng giai đoạn';
 nutrition_article='DINH DƯỠNG. Duy trì cân nặng khỏe mạnh cho thú cưng';
 emergency='Trợ giúp khẩn cấp. Tìm phòng khám thú y đang mở gần bạn.'
}
$HubChips = @('Tất cả','Phòng ngừa','Dinh dưỡng','Cấp cứu')
$HubNav = @('Home','Vet','Health','Rescue','Profile')

function HubNodeLabel($node) {
 $label = $node.GetAttribute('content-desc')
 if(-not $label){$label=$node.GetAttribute('text')}
 $label.Normalize([Text.NormalizationForm]::FormC)
}
function HubUnique($nodes,[string]$label,[switch]$firstLine) {
 $found=@($nodes | Where-Object {
  $actual=HubNodeLabel $_
  if($firstLine){$actual=($actual -split '\r?\n',2)[0]}
  $actual -ceq $label
 })
 if($found.Count -gt 1){throw "Ambiguous Health Hub label: $label"}
 if($found.Count -eq 1){return $found[0]}
}
function HubInside($b,$box,[switch]$strictY,[switch]$strictX) {
 $b[0] -ge ($box[0]+[int]$strictX.IsPresent) -and $b[2] -le ($box[2]-[int]$strictX.IsPresent) -and
 $b[1] -ge ($box[1]+[int]$strictY.IsPresent) -and $b[3] -le ($box[3]-[int]$strictY.IsPresent)
}
function HubRead([xml]$tree,[int]$w,[int]$h,[int]$status,[int]$navTop){
 $nodes=@($tree.SelectNodes("/hierarchy//node[@package='$pkg']"))
 $nav=[ordered]@{};$x=0
 foreach($label in $HubNav){
  $n=HubUnique ($nodes | Where-Object {$_.clickable -ceq 'true'}) $label
  if(-not $n){throw "Missing navigation tab: $label"}
  $b=@(Bounds $n)
  if($b[0] -lt $x -or -not (HubInside $b @(0,$status,$w,$navTop)) -or
     ($n.selected -ceq 'true') -ne ($label -ceq 'Health')){throw "Navigation order, inset or active tab mismatch: $label"}
  $nav[$label]=$b;$x=$b[2]
 }
 $topOfTabs=($nav.Values|ForEach-Object {$_[1]}|Measure-Object -Minimum).Minimum
 $title=HubUnique $nodes 'Sức khỏe'
 if(-not $title){throw 'Health Hub title absent'}
 $header=@(Bounds $title)
 $bodyNodes=@($nodes | Where-Object {$_.scrollable -ceq 'true' -and -not $_.SelectSingleNode("ancestor::node[@scrollable='true']")})
 # Before reaching the chip strip, ListView is the outer scrollable. Health Hub has one vertical body.
 if($bodyNodes.Count -ne 1){throw "Expected one outer Health Hub scroll view; got $($bodyNodes.Count)"}
 $body=@(Bounds $bodyNodes[0])
 if(-not (HubInside $body @(0,$header[3],$w,$topOfTabs)) -or $body[3]-$body[1] -lt 250){throw 'Body crosses header or fixed navigation'}
 $desc=@($bodyNodes[0].SelectNodes(".//node[@package='$pkg']"))
 $visible=[ordered]@{};$full=[Collections.Generic.List[string]]::new()
 foreach($key in $HubLandmarks.Keys){
  # Flutter appends descendant text on later lines of semantic card nodes.
  $n=HubUnique $desc $HubLandmarks[$key] -firstLine
  if(-not $n){continue}
  $b=@(Bounds $n)
  if(-not (HubInside $b $body)){throw "Landmark outside scroll bounds: $key"}
  $visible[$key]=$b
  if(HubInside $b $body -strictY){$full.Add($key)}
 }
 $chipNodes=@($desc | Where-Object {$_.clickable -ceq 'true'})
 $anchor=@($chipNodes | Where-Object {(HubNodeLabel $_) -cin $HubChips[1..3]} | Select-Object -First 1)
 if($anchor.Count){
  $band=@(Bounds $anchor[0]);$bandMid=($band[1]+$band[3])/2
  $chipNodes=@($chipNodes | Where-Object {$b=@(Bounds $_);$b[1] -le $bandMid -and $b[3] -ge $bandMid})
 }else{$chipNodes=@()}
 $chips=[ordered]@{};$fullChips=[Collections.Generic.List[string]]::new()
 # Production ListView pads each side by 16dp, and 480dpi yields 3 px/dp.
 $strip=@(($body[0]+48),$body[1],($body[2]-48),$body[3]);$lastRight=$strip[0]
 foreach($label in $HubChips){
  $n=HubUnique $chipNodes $label
  if(-not $n){continue}
  $b=@(Bounds $n)
  if(-not (HubInside $b $strip) -or $b[0] -lt $lastRight){throw "Chip bounds or order mismatch: $label"}
  $chips[$label]=@{bounds=$b;selected=$n.GetAttribute('selected');checked=$n.GetAttribute('checked')}
  $lastRight=$b[2]
  # Equality at the leading edge is valid for the first chip at origin, otherwise the edge may clip it.
  if((HubInside $b $strip -strictY) -and $b[2] -lt $strip[2] -and ($b[0] -gt $strip[0] -or $label -ceq $HubChips[0])){
   $fullChips.Add($label)
  }
 }
 return @{body=$body;header=$header;nav=$nav;visible=$visible;full=@($full);strip=$strip;chips=$chips;full_chips=@($fullChips)}
}
function HubGeometry($first,$next) {
 foreach($key in @('body','header','nav','strip')){
  if((ConvertTo-Json -Compress -Depth 5 -InputObject $first[$key]) -cne (ConvertTo-Json -Compress -Depth 5 -InputObject $next[$key])){
   throw "Fixed Health Hub geometry changed: $key"
  }
 }
}
function HubProgress($first,$next,[ValidateSet('Vertical','Horizontal')]$axis){
 HubGeometry $first $next
 if($axis -eq 'Vertical'){
  foreach($key in $first.visible.Keys){
   if($next.visible.Contains($key) -and ($next.visible[$key][1] -lt $first.visible[$key][1] -or $next.visible[$key][3] -lt $first.visible[$key][3])){return}
  }
  throw 'No proven upward movement of a shared Health Hub landmark'
 }
 foreach($key in @('knowledge','first_article')){
  if(-not $next.visible.Contains($key) -or -not $first.visible.Contains($key) -or
     ($first.visible[$key] -join ',') -cne ($next.visible[$key] -join ',')){throw "Horizontal gesture moved vertical landmark: $key"}
 }
 $moved=$false
 foreach($label in $first.chips.Keys){
  if(-not $next.chips.Contains($label)){continue}
  $a=$first.chips[$label];$b=$next.chips[$label]
  if($a.selected -cne $b.selected -or $a.checked -cne $b.checked -or $a.bounds[1] -ne $b.bounds[1] -or
     $a.bounds[3] -ne $b.bounds[3] -or $b.bounds[0] -gt $a.bounds[0] -or $b.bounds[2] -gt $a.bounds[2]){throw "Unexpected chip selection, vertical movement or reversal: $label"}
  if($b.bounds[0] -lt $a.bounds[0] -or $b.bounds[2] -lt $a.bounds[2]){$moved=$true}
 }
 if(-not $moved){throw 'No proven leftward movement of a shared chip'}
}
function HubHorizontalPoints([string]$display,[int]$width,[int]$height,$strip){
 $left=@([regex]::Matches($display,"type=systemGestures frame=\[0,0\]\[(\d+),$height\] visible=true[^\r\n]*sideHint=LEFT") |
  ForEach-Object {[int]$_.Groups[1].Value} | Sort-Object -Unique)
 $right=@([regex]::Matches($display,"type=systemGestures frame=\[(\d+),0\]\[$width,$height\] visible=true[^\r\n]*sideHint=RIGHT") |
  ForEach-Object {[int]$_.Groups[1].Value} | Sort-Object -Unique)
 if($left.Count -ne 1 -or $right.Count -ne 1){throw 'Unique gesture exclusion bounds required'}
 $leftSafe=[Math]::Max($strip[0]+20,$left[0]+36)
 $rightSafe=[Math]::Min($strip[2]-20,$right[0]-36)
 if($leftSafe -ge $rightSafe -or $rightSafe-$leftSafe -lt [int]($width*0.4)){throw 'Insufficient safe chip swipe width'}
 return @{from=$rightSafe;to=$leftSafe;system_left=$left[0];system_right=$right[0]}
}
function TestHubOracle {
 function Stage($article,$bounds,$check){
  @{body=@(0,200,1080,2200);header=@(100,100,600,150);nav=[ordered]@{Health=@(400,2200,600,2328)};
    strip=@(48,200,1032,2200);visible=[ordered]@{knowledge=@(48,1000,400,1050);first_article=$article};
    chips=[ordered]@{ 'Dinh dưỡng'=@{bounds=$bounds;selected=$check;checked='false'}}}
 }
 function Reject([scriptblock]$test,[string]$reason){
  try{& $test;throw 'FALSE_PASS'}catch{if($_.Exception.Message -notlike "$reason*"){throw}}
 }
 $start=Stage @(48,1400,1000,1800) @(750,1100,970,1190) 'false'
 $left=Stage @(48,1400,1000,1800) @(620,1100,840,1190) 'false'
 $up=Stage @(48,1250,1000,1650) @(750,950,970,1040) 'false'
 HubProgress $start $left Horizontal
 HubProgress $start $up Vertical
 Reject {HubProgress $start $start Vertical} 'No proven upward'
 Reject {HubProgress $start $start Horizontal} 'No proven leftward'
 Reject {HubProgress $start $up Horizontal} 'Horizontal gesture moved'
 Reject {HubProgress $left $start Horizontal} 'Unexpected chip selection'
 $left.chips['Dinh dưỡng'].selected='true'
 Reject {HubProgress $start $left Horizontal} 'Unexpected chip selection'
 $left.nav.Health[1]=2220
 Reject {HubProgress $start $left Horizontal} 'Fixed Health Hub geometry changed: nav'
 if((HubInside @(50,500,1060,710) $start.strip) -or (HubInside @(50,200,1000,710) $start.body -strictY)){
  throw 'Clipped chip or edge-touching content accepted'
 }
 Write-Output 'Hub oracle fixture PASS: both axes; rejects stationary, axis mismatch, reversal, selection, shifting navigation and clipped bounds'
}
