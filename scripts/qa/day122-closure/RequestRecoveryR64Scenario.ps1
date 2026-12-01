. "$qaDir/RescueStressR62Oracle.ps1"

function R64Exact($tree,[string]$label){
 $nodes=@($tree.SelectNodes("/hierarchy//node[@package='$pkg']")|Where-Object {(LabelOf $_) -ceq $label})
 if($nodes.Count -gt 1){throw "Ambiguous native node: $label"}
 if($nodes.Count -eq 1){return $nodes[0]}
}

function R64Tap($view,[string]$label){
 $n=R64Exact $view.tree $label
 if(-not $n -or $n.GetAttribute('class') -cne 'android.widget.Button' -or
    $n.GetAttribute('clickable') -cne 'true' -or $n.GetAttribute('enabled') -cne 'true'){throw "No enabled button: $label"}
 $b=@(Bounds $n)
 if(-not (InsideStress $b $view.viewport 0) -or $b[2]-$b[0] -lt 144 -or $b[3]-$b[1] -lt 144){
  throw "Target does not fit safe viewport: $label"
 }
 $point=@([int](($b[0]+$b[2])/2),[int](($b[1]+$b[3])/2))
 $null=A @('shell','input','touchscreen','tap',"$($point[0])","$($point[1])")
 return @{stage=$view.stage;label=$label;bounds=$b;point=$point}
}

function R64Seek($view,[scriptblock]$sample,[string]$label,[string]$prefix){
 for($i=0;$i -le 6;$i++){
  $n=R64Exact $view.tree $label
  if($n){
   $b=@(Bounds $n)
   if((InsideStress $b $view.viewport 0) -and $b[2]-$b[0] -ge 144 -and $b[3]-$b[1] -ge 144){return $view}
  }
  if($i -eq 6){break}
  $scroll=@($view.tree.SelectNodes("/hierarchy//node[@package='$pkg' and @class='android.widget.ScrollView' and @scrollable='true']"))
  if($scroll.Count -ne 1){throw "No unique scroll path to: $label"}
  $b=@(Bounds $scroll[0]);$v=$view.viewport
  $left=[Math]::Max($b[0],$v[0]);$right=[Math]::Min($b[2],$v[2])
  $top=[Math]::Max($b[1],$v[1]);$bottom=[Math]::Min($b[3],$v[3])
  if($right-$left -lt 144 -or $bottom-$top -lt 420){throw 'Scroll path outside actionable safe area'}
  $x=[int](($left+$right)/2)
  $from=$top+[int](($bottom-$top)*0.74);$to=$top+[int](($bottom-$top)*0.30)
  $null=A @('shell','input','touchscreen','swipe',"$x","$from","$x","$to",'600')
  $view=&$sample "$prefix-$($i+1)"
 }
 throw "CTA not visible in bounded scroll: $label"
}

function TestR63 {
 $node='<node package="com.pawmate.pawmate_mobile" content-desc="Thử lại" class="android.widget.Button" enabled="true" clickable="true" bounds="[100,1200][800,1344]"/>'
 $valid=[xml]"<hierarchy>$node</hierarchy>"
 if(-not (R64Exact $valid 'Thử lại') -or (R64Exact $valid 'Thử')){throw 'Exact Vietnamese action oracle failed'}
 $duplicate=[xml]"<hierarchy>$node$node</hierarchy>"
 try{$null=R64Exact $duplicate 'Thử lại';throw 'FALSE_PASS'}catch{if($_.Exception.Message -cne 'Ambiguous native node: Thử lại'){throw}}
 $scope=@{tree=$valid;viewport=@(0,97,960,1300)}
 try{$null=R64Tap $scope 'Thử lại';throw 'FALSE_PASS'}catch{if($_.Exception.Message -cne 'Target does not fit safe viewport: Thử lại'){throw}}
 Write-Output 'R64 exact, duplicate and clipped-button fixtures PASS'
}

function Case([string]$unused,[int]$w,[int]$h,[string]$family){
 $id="ANDROID-REQUEST-RECOVERY-$family"
 $clock=[Diagnostics.Stopwatch]::StartNew();$started=$false
 $row=@{id=$id;family=$family;physical=@($w,$h);dp=@(LogicalViewport $w $h);font='2.0';apk_sha256=$build.apk.sha256;status='NOT_CAPTURED'}
 $stages=[Collections.Generic.List[string]]::new();$actions=[Collections.Generic.List[object]]::new()
 try{
  TimeLeft
  Raw "$id-clock-start.txt" (A @('shell','date','+%s.%N'))
  $null=A @('shell','log','-p','i','-t','D122_R64',"BEGIN:${id}");$started=$true
  $null=A @('shell','am','force-stop',$pkg)
  $launch=A @('shell','am','start','-W','-n',"$pkg/.MainActivity");Raw "$id-am-start.txt" $launch
  if(-not (LaunchStatus $launch) -or (A @('shell','settings','get','system','font_scale')) -cne '2.0'){throw 'Native launch or system font invalid'}
  $appPid=A @('shell','pidof',$pkg)
  if($appPid -cnotmatch '^\d+$'){throw 'Application PID not unique'}
  $row.app_pid=[int]$appPid
  $sample={param($stage)
   $name="$id-$stage"
   $window=A @('shell','dumpsys','window','displays')
   if($window -cnotmatch "mCurrentFocus=[^\r\n]*$([regex]::Escape($pkg))/[^\r\n]*MainActivity"){throw "Wrong foreground at $stage"}
   $tree=Capture $name -png
   Raw "$name-window.txt" $window
   $viewport=@(0,(StatusBottom $window $w),$w,(NavTop $window $w $h))
   Save "$name-metrics" @{viewport=$viewport}
   $stages.Add($stage)
   return @{stage=$stage;tree=$tree;viewport=$viewport}
  }
  $menu=&$sample 'menu'
  $entry=if($family -ceq 'Empty'){'QA Empty'}else{'QA Error'}
  $actions.Add((R64Tap $menu $entry))
  $screen=&$sample 'initial'
  $state=if($family -ceq 'Empty'){
    'Bạn chưa có đơn nhận nuôi. Khám phá các bé đang tìm mái ấm và gửi yêu cầu khi bạn đã sẵn sàng.'
  }else{'Chưa tải được đơn nhận nuôi. PawMate chưa thể tải danh sách. Vui lòng thử lại sau.'}
  if(-not (R64Exact $screen.tree $state) -or -not (R64Exact $screen.tree 'Đơn nhận nuôi của tôi')){
   throw 'Unexpected collection state or title'
  }
  $label=switch($family){'Empty'{'Khám phá bé cần nhận nuôi'}'Retry'{'Thử lại'}'Discovery'{'Khám phá các bé'}}
  $ready=R64Seek $screen $sample $label 'seek'
  $actions.Add((R64Tap $ready $label))
  $result=&$sample 'destination'
  if($family -ceq 'Retry'){
   $cards=@($result.tree.SelectNodes("/hierarchy//node[@package='$pkg']")|Where-Object {
    ((LabelOf $_) -split "\r?\n",2)[0] -ceq 'Đơn nhận nuôi Mochi, Đang xem xét'
   })
   if($cards.Count -ne 1 -or -not (R64Exact $result.tree '1 đơn đang được theo dõi') -or (R64Exact $result.tree $state)){
    throw 'Retry did not replace error with the expected fixture'
   }
   $outcome='error replaced by one canonical request'
  }else{
   if(-not (R64Exact $result.tree 'QA destination /adoption') -or (R64Exact $result.tree $state)){throw 'Discovery route not reached'}
   $outcome='actual CTA navigates to QA marker for /adoption'
  }
  if((A @('shell','pidof',$pkg)) -cne $appPid -or (A @('shell','settings','get','system','font_scale')) -cne '2.0'){
   throw 'App PID or OS font scale changed'
  }
  $row.proof=@{state=$state;action_at=$ready.stage;outcome=$outcome}
  $row.status='NATIVE_STRESS_CAPTURED_REVIEW_REQUIRED'
 }catch{$row.first_failure=$_.Exception.Message;$row.stack=$_.ScriptStackTrace}
 finally{
  try{if($started){$null=A @('shell','log','-p','i','-t','D122_R64',"END:${id}");Raw "$id-clock-end.txt" (A @('shell','date','+%s.%N'))}}catch{
   $row.status='NOT_CAPTURED';if(-not $row.first_failure){$row.first_failure=$_.Exception.Message}
  }
  $row.stages=@($stages);$row.actions=@($actions);$row.duration_ms=$clock.ElapsedMilliseconds;Save $id $row;$cases.Add($row)
 }
 Write-Output "$id $($row.status) $($row.first_failure)"
}
