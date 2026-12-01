$StressName='Mochi — bạn nhỏ đáng yêu của gia đình Nguyễn'
$StressTabs=@('Home','Vet','Health','Rescue','Profile')
$StressRows=@($StressName,'Mực','Bông','Nắng','Mây')
$StressLabels=[ordered]@{
 heading='Cứu hộ'; subtitle='Danh sách chó mèo đi lạc quanh bạn';
 report='Báo mất. Gửi thông tin tìm kiếm thú cưng.';
 expand='Mở rộng 5 ca gần nhất'; collapse='Thu gọn danh sách ca gần nhất';
 close='Đóng thông tin ca đã chọn'; detail='Xem chi tiết';
 marker="Chọn ca $StressName, Chưa thấy, khu vực ước tính Q. Tân Bình";
 map='Bản đồ khu vực ước tính, 5 ca cứu hộ';
}

function LabelOf($n){
 $v=$n.GetAttribute('content-desc')
 if(-not $v){$v=$n.GetAttribute('text')}
 $v.Normalize([Text.NormalizationForm]::FormC)
}
function UniqueStress($matches,[string]$key){
 $list=@($matches|Where-Object {$_})
 if($list.Count -gt 1){throw "Stress ambiguous node: $key"}
 if($list.Count -eq 1){$list[0]}
}
function InsideStress($b,$container,[int]$margin=0){
 $b[0] -ge $container[0]+$margin -and $b[1] -ge $container[1]+$margin -and
 $b[2] -le $container[2]-$margin -and $b[3] -le $container[3]-$margin
}
function SelectedStressParent($node){
 if(-not $node -or -not $node.ParentNode -or $node.ParentNode.Name -cne 'node'){return}
 $parent=$node.ParentNode
 $lines=(LabelOf $parent) -split '\r?\n'
 if($lines.Count -ne 4 -or $lines[0] -cne $StressName -or
  $lines[1] -cne 'Poodle lai — lông nâu kem, đeo vòng cổ xanh · 2 tuổi' -or
  $lines[2] -cne 'Khu vực ước tính: Q. Tân Bình' -or $lines[3] -cne 'Chưa thấy'){return}
 return $parent
}
function ReadStressHome([xml]$tree,[int]$w,[int]$h,[int]$status,[int]$systemNav){
 $nodes=@($tree.SelectNodes("/hierarchy//node[@package='$pkg']"))
 $nav=[ordered]@{};$right=0
 foreach($tab in $StressTabs){
  $n=UniqueStress @($nodes|Where-Object {$_.clickable -ceq 'true' -and (LabelOf $_) -ceq $tab}) $tab
  if(-not $n){throw "Stress nav absent: $tab"}
  $b=@(Bounds $n)
  if($b[0] -lt $right -or $b[2]-$b[0] -lt 144 -or $b[3]-$b[1] -lt 144 -or
     -not (InsideStress $b @(0,$status,$w,$systemNav)) -or $systemNav-$b[3] -gt 72 -or
     ($n.selected -ceq 'true') -ne ($tab -ceq 'Rescue')){throw "Stress nav state/target/inset mismatch: $tab"}
  $nav[$tab]=$b;$right=$b[2]
 }
 $tabTop=($nav.Values|ForEach-Object {$_[1]}|Measure-Object -Minimum).Minimum
 $scroll=@($nodes|Where-Object {$_.scrollable -ceq 'true'}|ForEach-Object {@{b=@(Bounds $_)}}|
  Where-Object {$_.b[1] -ge $status -and $_.b[3] -le $tabTop -and $_.b[2]-$_.b[0] -ge $w*0.8 -and $_.b[3]-$_.b[1] -ge $h*0.35})
 if($scroll.Count -ne 1){throw 'Unique native Rescue stress scroll body not proven'}
 $body=$scroll[0].b
 $landmarks=[ordered]@{};$objects=@{}
 $add={param($key,$n)
  if(-not $n){return}
  $b=@(Bounds $n)
  $objects[$key]=$n
  $landmarks[$key]=@{bounds=$b;label=(LabelOf $n);full=(InsideStress $b $body 1);enabled=$n.enabled -ceq 'true';
   clickable=$n.clickable -ceq 'true';selected=$n.selected -ceq 'true'}
 }
 foreach($key in $StressLabels.Keys){
  & $add $key (UniqueStress @($nodes|Where-Object {(LabelOf $_) -ceq $StressLabels[$key]}) $key)
 }
 for($i=0;$i -lt $StressRows.Count;$i++){
  $prefix='Mở '+$StressRows[$i]+', '
  & $add "row$i" (UniqueStress @($nodes|Where-Object {(LabelOf $_).StartsWith($prefix,[StringComparison]::Ordinal)}) $prefix)
 }
 $parentClose=SelectedStressParent $objects.close
 $parentDetail=SelectedStressParent $objects.detail
 if($parentClose -and $parentDetail -and -not [object]::ReferenceEquals($parentClose,$parentDetail)){
  throw 'Selected Close and Details refer to different cards'
 }
 & $add 'selected_card' $(if($parentClose){$parentClose}else{$parentDetail})
 return @{nav=$nav;body=$body;landmarks=$landmarks}
}
function StressFixed($first,$now){
 if(($first.body -join ',') -cne ($now.body -join ',')){throw 'Stress scroll bounds changed'}
 foreach($tab in $StressTabs){if(($first.nav[$tab] -join ',') -cne ($now.nav[$tab] -join ',')){throw "Stress tab moved: $tab"}}
}
function StressOverlap($before,$after){
 foreach($k in $before.landmarks.Keys){
  $a=$before.landmarks[$k];$b=$after.landmarks[$k]
  if($b -and $a.label -ceq $b.label){return $true}
 }
 return $false
}
function StressStationary($before,$after,[string]$key){
 $a=$before.landmarks[$key];$b=$after.landmarks[$key]
 $a.full -and $b.full -and ($a.bounds -join ',') -ceq ($b.bounds -join ',')
}
function TestStressOracle {
 $decoded=[xml]"<hierarchy><node content-desc='$StressName&#10;Poodle lai — lông nâu kem, đeo vòng cổ xanh · 2 tuổi&#10;Khu vực ước tính: Q. Tân Bình&#10;Chưa thấy'><node content-desc='Xem chi tiết'/></node></hierarchy>"
 $parent=SelectedStressParent ($decoded.hierarchy.node.SelectSingleNode('node'))
 if(-not $parent -or (LabelOf $parent) -ceq $StressName){throw 'Merged stress identity fixture failed'}
 $parent.SetAttribute('content-desc',((LabelOf $parent) -creplace '^Mochi','Sai ca'))
 if(SelectedStressParent ($decoded.hierarchy.node.SelectSingleNode('node'))){throw 'Wrong stress name accepted'}
 $a=@{landmarks=@{detail=@{full=$true;bounds=@(10,20,30,40);label='Xem chi tiết'}}}
 $b=@{landmarks=@{detail=@{full=$true;bounds=@(10,21,30,41);label='Xem chi tiết'}}}
 if(-not (StressOverlap $a $b) -or (StressStationary $a $b detail) -or -not (StressStationary $a $a detail)){
  throw 'Overlap/bottom fixtures failed'
 }
 Write-Output 'R62 offline fixture: exact merged-node identity, wrong case rejection, scroll overlap and stationary viewport PASS'
}
