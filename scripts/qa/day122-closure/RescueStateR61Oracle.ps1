$RescueLabels=[ordered]@{
 heading='Cứu hộ'; subtitle='Danh sách chó mèo đi lạc quanh bạn';
 report='Báo mất. Gửi thông tin tìm kiếm thú cưng.';
 expand='Mở rộng 5 ca gần nhất'; collapse='Thu gọn danh sách ca gần nhất';
 marker='Chọn ca LuLu, '; close='Đóng thông tin ca đã chọn';
 detail='Xem chi tiết'; name='LuLu'
}
$RescueNav=@('Home','Vet','Health','Rescue','Profile')

function RescueNodeLabel($node){
 $label=$node.GetAttribute('content-desc')
 if(-not $label){$label=$node.GetAttribute('text')}
 $label.Normalize([Text.NormalizationForm]::FormC)
}
function RescueUnique($nodes,[string]$label,[switch]$marker){
 $found=@($nodes | Where-Object {
  $actual=RescueNodeLabel $_
  if($marker){$actual.StartsWith($label,[StringComparison]::Ordinal)}else{$actual -ceq $label}
 })
 if($found.Count -gt 1){throw "Ambiguous Rescue oracle label: $label"}
 if($found.Count -eq 1){$found[0]}
}
function RescueInside($b,$region,[int]$margin=0){
 $b[0] -ge $region[0]+$margin -and $b[1] -ge $region[1]+$margin -and
 $b[2] -le $region[2]-$margin -and $b[3] -le $region[3]-$margin
}
function RescueRead([xml]$tree,[int]$w,[int]$h,[int]$status,[int]$systemNav){
 $nodes=@($tree.SelectNodes("/hierarchy//node[@package='$pkg']"))
 $nav=[ordered]@{};$right=0
 foreach($label in $RescueNav){
  $n=RescueUnique ($nodes | Where-Object {$_.clickable -ceq 'true'}) $label
  if(-not $n){throw "Rescue nav tab absent: $label"}
  $b=@(Bounds $n)
  if($b[0] -lt $right -or -not (RescueInside $b @(0,$status,$w,$systemNav)) -or
     ($n.selected -ceq 'true') -ne ($label -ceq 'Rescue')){throw "Rescue nav layout or selected state invalid: $label"}
  $nav[$label]=$b;$right=$b[2]
 }
 if($systemNav -ge $h -or $systemNav-$nav['Rescue'][3] -gt 72){throw 'Rescue active tab not at bottom inset'}
 $tabTop=($nav.Values|ForEach-Object {$_[1]}|Measure-Object -Minimum).Minimum
 $scroll=@($nodes|Where-Object {$_.scrollable -ceq 'true'}|ForEach-Object {@{b=@(Bounds $_)}}|
  Where-Object {$_.b[1] -ge $status -and $_.b[3] -le $tabTop -and $_.b[2]-$_.b[0] -ge $w*0.8 -and $_.b[3]-$_.b[1] -ge $h*0.4})
 if($scroll.Count -ne 1){throw 'Unique main scroll viewport not established'}
 $body=$scroll[0].b
 $landmarks=[ordered]@{}
 foreach($key in $RescueLabels.Keys){
  $n=RescueUnique $nodes $RescueLabels[$key] -marker:($key -ceq 'marker')
  if($n){
   $b=@(Bounds $n)
   $landmarks[$key]=@{bounds=$b;full=(RescueInside $b $body 1);label=(RescueNodeLabel $n);
    selected=$n.selected -ceq 'true';enabled=$n.enabled -ceq 'true';clickable=$n.clickable -ceq 'true'}
  }
 }
 return @{body=$body;nav=$nav;landmarks=$landmarks}
}
function RescueAtTop($initial,$current){
 foreach($key in @('heading','subtitle','report')){
  $b=$initial.landmarks[$key];$a=$current.landmarks[$key]
  if(-not $b.full -or -not $a.full -or ($a.bounds -join ',') -cne ($b.bounds -join ',')){return $false}
 }
 return $true
}
function RescueHasState($proof,[string]$family){
 $m=$proof.landmarks
 if($family -ceq 'DT-04'){return ($m.collapse.full -and -not $m.expand.full -and -not $m.marker.selected)}
 if($family -cne 'DT-05'){throw "Unknown state: $family"}
 return ($m.close.full -and $m.detail.full -and $m.detail.enabled -and $m.detail.clickable -and $m.name.full -and
  $m.name.bounds[1] -ge $m.close.bounds[1] -and $m.name.bounds[3] -le $m.close.bounds[3] -and
  $m.detail.bounds[1] -gt $m.close.bounds[3] -and -not $m.collapse.full)
}
function RescueNavStable($initial,$current){
 if(($initial.body -join ',') -cne ($current.body -join ',')){throw 'Rescue body viewport changed'}
 foreach($tab in $RescueNav){
  if(($initial.nav[$tab] -join ',') -cne ($current.nav[$tab] -join ',')){throw "Fixed tab moved: $tab"}
 }
}
function TestRescueOracle {
 $full=@{bounds=@(10,20,30,40);full=$true};$initial=@{landmarks=@{heading=$full;subtitle=$full;report=$full}}
 $shift=@{landmarks=@{heading=@{bounds=@(10,21,30,41);full=$true};subtitle=$full;report=$full}}
 if(-not (RescueAtTop $initial $initial) -or (RescueAtTop $initial $shift)){throw 'True top fixture failed'}
 $expanded=@{landmarks=@{collapse=$full}};$collapsed=@{landmarks=@{expand=$full}}
 if(-not (RescueHasState $expanded 'DT-04') -or (RescueHasState $collapsed 'DT-04')){throw 'Expanded fixture failed'}
 $selected=@{landmarks=@{close=$full;name=$full;detail=@{bounds=@(10,42,30,60);full=$true;enabled=$true;clickable=$true}}}
 if(-not (RescueHasState $selected 'DT-05')){throw 'Selected fixture failed'}
 $selected.landmarks.Remove('name')
 if(RescueHasState $selected 'DT-05'){throw 'Unproven case identity accepted'}
 [xml]$fixture='<hierarchy><node content-desc="Chọn ca LuLu, Chưa thấy"/><node content-desc="Chọn ca LuLu, Bị lạc"/></hierarchy>'
 $rejected=$false
 try{$null=RescueUnique $fixture.hierarchy.node $RescueLabels.marker -marker}catch{$rejected=$true}
 if(-not $rejected){throw 'Ambiguous marker accepted'}
 Write-Output 'R61 fixture: true top identity, expanded/selected state and wrong/ambiguous target rejection PASS'
}
