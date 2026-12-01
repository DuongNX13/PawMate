# Day 122 P2-08: limited to observing a pinned discussion fixture.
$DiscussionSequence=@(0,1,10,11,2,3,4,5,6,7,8,9)
$DiscussionBody='Mình vừa thấy một bé khá giống Mochi ở ngõ 12 Lạc Long Quân. Bé chạy rất nhanh nên mình chỉ kịp chụp mờ mờ như này thôi. Cảm ơn mọi người đã quan tâm và giúp đỡ!'
function ExactDiscussionLabel([System.Xml.XmlNode]$root,[string]$label) {
 $root.SelectNodes('.//node') | Where-Object {
  if($_.package -cne $pkg){return $false}
  $label -cin @($_.GetAttribute('content-desc').Normalize() -split '\r?\n') -or
    $_.GetAttribute('text').Normalize() -ceq $label
 }
}
function SingleDiscussionTarget($hits,[string]$label) {
 $matches=@($hits)
 if($matches.Count -ne 1){throw "Expected one $label; got $($matches.Count)"}
 $matches[0]
}
function InsideDiscussionBox($bounds,$box,[switch]$strictY) {
 if($bounds[0] -lt $box[0] -or $bounds[2] -gt $box[2]){return $false}
 if($strictY){return $bounds[1] -gt $box[1] -and $bounds[3] -lt $box[3]}
 return $bounds[1] -ge $box[1] -and $bounds[3] -le $box[3]
}
function ReadDiscussion([xml]$tree,[int]$width,[int]$height,[int]$statusBottom,[int]$navTop) {
 $root=$tree.DocumentElement
 $title=SingleDiscussionTarget @(ExactDiscussionLabel $root 'Thảo luận ca tìm') 'discussion title'
 $heading=@(Bounds $title)
 $scroll=SingleDiscussionTarget @($tree.SelectNodes("/hierarchy//node[@package='$pkg'][@class='android.widget.ScrollView'][@scrollable='true']")) 'discussion ScrollView'
 $body=@(Bounds $scroll)
 $inside=@(0,$statusBottom,$width,$navTop)
 if($navTop -ge $height -or $body[1] -le $heading[3] -or -not (InsideDiscussionBox $body $inside)){
  throw 'Native list viewport invalid'
 }
 $fixed=[ordered]@{title=$heading}
 $blankField=SingleDiscussionTarget @($tree.SelectNodes("/hierarchy//node[@package='$pkg'][@class='android.widget.EditText'][@clickable='true']")) 'actionable comment composer field'
 $wrapper=$blankField.ParentNode
 # UIAutomator omits the hint/label of this paired EditText on API35.
 # Require the exact parent/child geometry and verify the placeholder in PNG.
 if($wrapper.package -cne $pkg -or $wrapper.class -cne 'android.widget.EditText' -or
   $wrapper.clickable -cne 'false' -or $wrapper.bounds -cne $blankField.bounds){
  throw 'Composer field is not tied to its native wrapper'
 }
 if($blankField.focused -cne 'false' -or $blankField.enabled -cne 'true' -or
   $blankField.GetAttribute('text').Normalize() -cnotin @('','Viết bình luận…')){throw 'Composer no longer observably blank and unfocused'}
 $fixed.field=@(Bounds $blankField)
 foreach($spec in @(@('image','Đính kèm ảnh'),@('video','Đính kèm video'),@('send','Gửi bình luận'))){
  $node=SingleDiscussionTarget @(ExactDiscussionLabel $root $spec[1]) $spec[0]
  if($spec[0] -eq 'send'){
   if($node.enabled -cne 'false' -or $node.clickable -cne 'false'){throw 'Send must stay disabled'}
  }elseif($node.enabled -cne 'true' -or $node.clickable -cne 'true'){throw 'Attachment control unavailable'}
  $fixed[$spec[0]]=@(Bounds $node)
 }
 foreach($key in 'field','image','video','send'){
  if(-not (InsideDiscussionBox $fixed[$key] @(0,$body[3],$width,$navTop))){
   throw "Fixed composer $key outside the region above navigation"
  }
 }
 if(@($tree.SelectNodes('/hierarchy//node')|Where-Object {$_.package -match 'inputmethod|keyboard|latin'}).Count){
  throw 'IME package visible; no native proof of an untouched composer'
 }
 $visible=[ordered]@{};$full=[ordered]@{};$slotList=[Collections.Generic.List[int]]::new()
 foreach($id in $DiscussionSequence){
  $name=if($id -eq 0){'Chủ tin (Bạn)'}else{"Người hỗ trợ $id"}
  $nodes=@(ExactDiscussionLabel $scroll "$name, $DiscussionBody")
  if($nodes.Count -eq 0){continue}
  if($nodes.Count -ne 1){throw "Duplicate fixture comment $id"}
  $comment=$nodes[0];$b=@(Bounds $comment)
  if(-not (InsideDiscussionBox $b $body)){throw "Comment $id exceeds native scroll window"}
  $visible["$id"]=$b
  $slotList.Add([Array]::IndexOf($DiscussionSequence,$id))
  if(-not (InsideDiscussionBox $b $body -strictY)){continue}
  $menu=@(ExactDiscussionLabel $comment 'Tùy chọn bình luận');$reply=@(ExactDiscussionLabel $comment 'Trả lời')
  if($menu.Count -ne 1 -or $reply.Count -ne 1){throw "Full comment $id has missing or ambiguous menu/reply"}
  if(@($menu[0],$reply[0]|Where-Object {$_.clickable -cne 'true' -or $_.enabled -cne 'true'}).Count){
   throw "Full comment $id has an unavailable menu/reply"
  }
  $m=@(Bounds $menu[0]);$r=@(Bounds $reply[0])
  if(-not (InsideDiscussionBox $m $b) -or -not (InsideDiscussionBox $r $b) -or $m[3] -gt $r[1]){
   throw "Comment $id action bounds clipped or overlapping"
  }
  $full["$id"]=@{card=$b;menu=$m;reply=$r}
 }
 if($slotList.Count -eq 0){throw 'No pinned fixture comment visible'}
 for($i=1;$i -lt $slotList.Count;$i++){
  $left="$($DiscussionSequence[$slotList[$i-1]])";$right="$($DiscussionSequence[$slotList[$i]])"
  if($slotList[$i]-$slotList[$i-1] -ne 1 -or $visible[$left][3] -gt $visible[$right][1]){
   throw 'Visible comments skipped or out of order'
  }
 }
 @{body=$body;fixed=$fixed;visible=$visible;full=$full;first=$slotList[0];last=$slotList[-1]}
}
function AssertDiscussionProgress($previous,$next){
 if((ConvertTo-Json -InputObject $previous.fixed -Depth 6 -Compress) -cne
    (ConvertTo-Json -InputObject $next.fixed -Depth 6 -Compress) -or
    ($previous.body -join ',') -cne ($next.body -join ',')){throw 'Pinned composer or viewport moved'}
 if($next.first -lt $previous.first -or $next.last -lt $previous.last -or
    $next.first -gt $previous.last){throw 'Gap or reverse movement in the comment sequence'}
 $shared=@($next.visible.Keys | Where-Object {$previous.visible.Contains($_)})
 if(-not @($shared | Where-Object {$next.visible[$_][1] -lt $previous.visible[$_][1] -or
                                     $next.visible[$_][3] -lt $previous.visible[$_][3]}).Count){
  throw 'No proven upward motion of a shared item'
 }
}
