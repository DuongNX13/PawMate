. "$qaDir/RescueStressR62Oracle.ps1" # LabelOf and strict bounds helper only.

function FindR63($tree,[string]$label,[string]$class='') {
 $items=@($tree.SelectNodes("/hierarchy//node[@package='$pkg']")|Where-Object {
  (LabelOf $_) -ceq $label -and (-not $class -or $_.GetAttribute('class') -ceq $class)
 })
 if($items.Count -gt 1){throw "Ambiguous control: $label"}
 if($items.Count -eq 1){return $items[0]}
}
function ReadR63Ime([string]$dump,[int]$w,[int]$h) {
 $controller=($dump -split 'WindowInsetsStateController',2)[1]
 if(-not $controller){throw 'Display InsetsState is missing'}
 $section=($controller -split 'InsetsSourceProviders:',2)[0]
 $m=@([regex]::Matches($section,'(?m)InsetsSource id=\S+ type=ime frame=\[(-?\d+),(-?\d+)\]\[(-?\d+),(-?\d+)\](?: visibleFrame=\[-?\d+,-?\d+\]\[-?\d+,-?\d+\])? visible=(true|false)'))
 if($m.Count -ne 1){throw 'Require unique real IME source'}
 if($m[0].Groups[5].Value -ceq 'false'){return @{visible=$false;top=$h}}
 $b=@(1..4|ForEach-Object {[int]$m[0].Groups[$_].Value})
 if($b[0] -lt 0 -or $b[2] -gt $w -or $b[1] -le 0 -or $b[1] -ge $b[3] -or $b[3] -gt $h){throw 'Invalid visible IME frame'}
 return @{visible=$true;top=$b[1];bounds=$b}
}
function TapR63($node,$container) {
 if(-not $node -or $node.GetAttribute('enabled') -cne 'true'){throw 'Missing or disabled native target'}
 $b=@(Bounds $node)
 if(-not (InsideStress $b $container 0) -or $b[2]-$b[0] -lt 120 -or $b[3]-$b[1] -lt 120){throw 'Native target not sufficiently visible'}
 $point=@([int](($b[0]+$b[2])/2),[int](($b[1]+$b[3])/2))
 $null=A @('shell','input','touchscreen','tap',"$($point[0])","$($point[1])")
 return @{label=LabelOf $node;bounds=$b;point=$point}
}
function SwipeR63($body,[bool]$reverse=$false) {
 $x=$body[0]+[int](($body[2]-$body[0])*0.55);$span=$body[3]-$body[1]
 $from=$body[1]+[int]($span*0.78);$to=$body[1]+[int]($span*0.28)
 if($reverse){$from,$to=$to,$from}
 $null=A @('shell','input','touchscreen','swipe',"$x","$from","$x","$to",'650')
}
function R63Body($capture) {
 $matches=@($capture.tree.SelectNodes("/hierarchy//node[@package='$pkg' and @scrollable='true']")|ForEach-Object {,@(Bounds $_)}|Where-Object {
  (InsideStress $_ $capture.viewport 0) -and $_[2]-$_[0] -ge $capture.viewport[2]*0.8 -and $_[3]-$_[1] -ge 420
 })
 if($matches.Count -ne 1){throw 'Unique scrollable body not established'}
 return $matches[0]
}
function R63FindOrScroll($capture,[scriptblock]$sample,[string]$label,[string]$prefix,[int]$limit=12,[string]$class='') {
 for($i=0;$i -le $limit;$i++){
  $node=FindR63 $capture.tree $label $class
  $body=@(R63Body $capture)
  if($node){
   $b=@(Bounds $node)
   if((InsideStress $b $body 1) -and $b[3]-$b[1] -ge 120){return @{view=$capture;node=$node}}
  }
  if($i -eq $limit){break}
  SwipeR63 $body
  $capture=& $sample "$prefix-$($i+1)"
 }
 throw "Full target not seen in bounded scroll: $label"
}
function R63Nav($capture,$active) {
 $nav=[ordered]@{};$right=0
 foreach($tab in $StressTabs){
  $n=FindR63 $capture.tree $tab
  if(-not $n -or $n.GetAttribute('clickable') -cne 'true' -or
    ($n.GetAttribute('selected') -ceq 'true') -ne ($tab -ceq $active)){throw "Wrong nav state: $tab"}
  $b=@(Bounds $n)
  if($b[0] -lt $right -or $b[2]-$b[0] -lt 144 -or $b[3]-$b[1] -lt 144 -or $capture.viewport[3]-$b[3] -gt 72 -or
   -not (InsideStress $b $capture.viewport 0)){throw "Wrong fixed nav bounds: $tab"}
  $nav[$tab]=$b;$right=$b[2]
 }
 return $nav
}
function R63Requests($tree) {
 $requests=[ordered]@{}
 $status=@('Đang xem xét','Đã chấp thuận','Đã gửi','Không phù hợp','Đã hủy')
 foreach($n in $tree.SelectNodes("/hierarchy//node[@package='$pkg' and @content-desc!='']")){
  $label=LabelOf $n
  if($label -cmatch '^Đơn nhận nuôi Mochi — bạn nhỏ đáng yêu của gia đình Nguyễn — đơn (\d{1,2}), ([^\r\n]+)$'){
   $index=[int]$Matches[1]
   if($index -lt 1 -or $index -gt 12 -or $requests.Contains("$index")){throw 'Duplicate or out-of-scope request identity'}
   if($Matches[2] -cne $status[($index-1)%5]){throw "Status fixture drift for request $index : $($Matches[2])"}
   $requests["$index"]=@{bounds=@(Bounds $n);label=$label}
  }
 }
 return $requests
}
function RunR63Requests($initial,[scriptblock]$sample){
 $view=$initial;$body=@(R63Body $view)
 if(-not (FindR63 $view.tree 'Đơn nhận nuôi của tôi')){throw 'MyRequests header not established'}
 $seen=[ordered]@{};$old=R63Requests $view.tree
 if(-not $old.Contains('1')){throw 'First request absent at start'}
 foreach($k in $old.Keys){$seen[$k]=$view.step}
 $settled=$false
 for($i=1;$i -le 55;$i++){
  SwipeR63 $body
  $view=& $sample "request-scroll-$i"
  $now=R63Requests $view.tree
  $shared=@($old.Keys|Where-Object {$now.Contains($_)})
  if(-not $shared.Count){throw "No common request across adjacent viewports: $i"}
  foreach($k in $now.Keys){if(-not $seen.Contains($k)){$seen[$k]=$view.step}}
  if($seen.Count -eq 12 -and $now.Contains('12') -and $old.Contains('12') -and
    ($now['12'].bounds -join ',') -ceq ($old['12'].bounds -join ',')){$settled=$true;break}
  $old=$now
 }
 if(-not $settled){throw 'Last request/scroll end not proven'}
 $chat=FindR63 $view.tree 'Nhắn mái ấm';$profileAction=FindR63 $view.tree 'Xem hồ sơ'
 foreach($action in @($chat,$profileAction)){
  if(-not $action -or -not (InsideStress @(Bounds $action) $body 1)){throw 'Last record action does not fit above system nav'}
 }
 return @{requests=$seen;bottom_stage=$view.step;last=$now['12'];chat=@(Bounds $chat);profile=@(Bounds $profileAction)}
}
function RunR63Vet($initial,[scriptblock]$sample,$actions){
 $nav=R63Nav $initial Vet
 $denied=R63FindOrScroll $initial $sample 'Chưa có quyền vị trí' 'denied-find'
 $where=R63FindOrScroll $denied.view $sample 'Bật ngay' 'enable-find' 8
 $tap=TapR63 $where.node @(R63Body $where.view);$tap.stage=$where.view.step;$actions.Add($tap)
 $view=& $sample 'map-transition'
 $panel=R63FindOrScroll $view $sample 'Không hiển thị được bản đồ' 'offline-find'
 $retry=R63FindOrScroll $panel.view $sample 'Tải lại bản đồ' 'retry-find'
 $list=R63FindOrScroll $retry.view $sample 'Xem dạng danh sách' 'list-find'
 foreach($step in @($where.view,$view,$panel.view,$retry.view,$list.view)){
  $n=R63Nav $step Vet
  foreach($tab in $StressTabs){if(($n[$tab] -join ',') -cne ($nav[$tab] -join ',')){throw "Vet fixed nav moved: $tab"}}
 }
 return @{permission_stage=$denied.view.step;unavailable_stage=$panel.view.step;retry_stage=$retry.view.step;list_stage=$list.view.step;nav=$nav}
}
function RunR63Onboarding($initial,[scriptblock]$sample,$actions) {
 $name=R63FindOrScroll $initial $sample 'TÊN THÚ CƯNG, bắt buộc' 'name-find' 10 'android.widget.EditText'
 $tap=TapR63 $name.node @(R63Body $name.view);$tap.stage=$name.view.step;$actions.Add($tap)
 $inputView=& $sample 'name-ime'
 if(-not $inputView.ime.visible){throw 'Name focus did not open Android IME'}
 $edit=FindR63 $inputView.tree 'TÊN THÚ CƯNG, bắt buộc' 'android.widget.EditText'
 if(-not $edit -or $edit.GetAttribute('focused') -cne 'true'){throw 'Native name input does not own focus'}
 $null=A @('shell','input','text','QA_Mochi')
 $typed=& $sample 'name-typed'
 $edit=FindR63 $typed.tree 'TÊN THÚ CƯNG, bắt buộc' 'android.widget.EditText'
 if(-not $typed.ime.visible -or $edit.GetAttribute('text') -cne 'QA_Mochi'){throw 'Name not entered with real IME open'}
 $null=A @('shell','input','keyevent','KEYCODE_BACK')
 $closed=& $sample 'name-ime-back'
 if($closed.ime.visible){throw 'IME did not dismiss with Android Back'}
 $continue=R63FindOrScroll $closed $sample 'Tiếp tục' 'cta-find'
 $age=FindR63 $continue.view.tree 'TUỔI (NĂM)' 'android.widget.EditText'
 $tap=TapR63 $age @(R63Body $continue.view);$tap.stage=$continue.view.step;$actions.Add($tap)
 $opened=& $sample 'age-ime'
 if(-not $opened.ime.visible){throw 'Age focus did not open Android IME'}
 $cta=FindR63 $opened.tree 'Tiếp tục';$b=if($cta){@(Bounds $cta)}else{@()}
 $shown=$b.Count -eq 4 -and $b[3] -lt $opened.ime.top -and $b[3]-$b[1] -ge 144
 if(-not $shown){
  # One normal user drag tests the way to reveal the CTA. Do not replace
  # a dismissed keyboard with a fake inset or treat it as an IME pass.
  $body=@(R63Body $opened)
  SwipeR63 $body
  $opened=& $sample 'age-ime-reveal'
  $cta=FindR63 $opened.tree 'Tiếp tục';$b=if($cta){@(Bounds $cta)}else{@()}
  $shown=$opened.ime.visible -and $b.Count -eq 4 -and $b[3] -lt $opened.ime.top -and $b[3]-$b[1] -ge 144
 }
 return @{name_stage='name-typed';closed_cta=$continue.view.step;challenge=$opened.step;cta_fits_above_ime=$shown;ime_visible=$opened.ime.visible;cta_bounds=$b}
}

function TestR63 {
 $sample='WindowInsetsStateController InsetsSource id=9 type=ime frame=[0,1000][960,1704] visibleFrame=[0,1050][960,1704] visible=true sideHint=BOTTOM InsetsSourceProviders:'
 $on=ReadR63Ime $sample 960 1704
 if(-not $on.visible -or $on.top -ne 1000 -or (ReadR63Ime ($sample.Replace('visible=true','visible=false')) 960 1704).visible){throw 'Native IME grammar fixture'}
 try{$null=ReadR63Ime ($sample.Replace('[0,1000]','[0,1800]')) 960 1704;throw 'FALSE_PASS'}catch{if($_.Exception.Message -cne 'Invalid visible IME frame'){throw}}
 Write-Output 'R63 local IME oracle: visible, hidden, optional visibleFrame, malformed rejection PASS'
}

function Case([string]$id,[int]$w,[int]$h,[string]$family){
 $clock=[Diagnostics.Stopwatch]::StartNew();$started=$false
 $row=@{id=$id;family=$family;physical=@($w,$h);dp=@(LogicalViewport $w $h);font='2.0';apk_sha256=$build.apk.sha256;status='NOT_CAPTURED'}
 $stages=[Collections.Generic.List[string]]::new();$actions=[Collections.Generic.List[object]]::new()
 try{
  TimeLeft
  Raw "$id-clock-start.txt" (A @('shell','date','+%s.%N'))
  $null=A @('shell','log','-p','i','-t','D122_R63',"BEGIN:${id}");$started=$true
  $null=A @('shell','am','force-stop',$pkg)
  $launch=A @('shell','am','start','-W','-n',"$pkg/.MainActivity");Raw "$id-am-start.txt" $launch
  if(-not (LaunchStatus $launch) -or (A @('shell','settings','get','system','font_scale')) -cne '2.0'){throw 'Native launch or stress font invalid'}
  $appPid=A @('shell','pidof',$pkg)
  if($appPid -cnotmatch '^\d+$'){throw 'Application PID not unique'}
  $row.app_pid=[int]$appPid
  $sample={param($step)
   $name="$id-$step"
   $before=A @('shell','dumpsys','window','displays')
   $tree=Capture $name -png
   $after=A @('shell','dumpsys','window','displays')
   Raw "$name-window.txt" $after
   if($after -cnotmatch "mCurrentFocus=[^\r\n]*$([regex]::Escape($pkg))/[^\r\n]*MainActivity"){throw "Wrong foreground at $step"}
   $ime=ReadR63Ime $after $w $h;$startIme=ReadR63Ime $before $w $h
   if($startIme.visible -ne $ime.visible -or $startIme.top -ne $ime.top){throw "IME changed while capturing $step"}
   $top=StatusBottom $after $w;$nav=NavTop $after $w $h
   $frame=@(0,$top,$w,[Math]::Min($nav,$ime.top))
   $stages.Add($step)
   Save "$name-metrics" @{viewport=$frame;ime=$ime;status=$top;nav=$nav}
   return @{step=$step;tree=$tree;viewport=$frame;ime=$ime}
  }
  $menu=& $sample menu
  $tap=TapR63 (FindR63 $menu.tree "QA $family") $menu.viewport;$tap.stage='menu';$actions.Add($tap)
  $initial=& $sample initial
  $row.proof=switch($family){
   'Onboarding'{RunR63Onboarding $initial $sample $actions}
   'VetMap'{RunR63Vet $initial $sample $actions}
   'MyRequests'{RunR63Requests $initial $sample}
  }
  if((A @('shell','pidof',$pkg)) -cne $appPid -or (A @('shell','settings','get','system','font_scale')) -cne '2.0'){throw 'App PID or OS font scale changed'}
  $row.status='NATIVE_STRESS_CAPTURED_REVIEW_REQUIRED'
 }catch{$row.first_failure=$_.Exception.Message;$row.stack=$_.ScriptStackTrace}
 finally{
  try{if($started){$null=A @('shell','log','-p','i','-t','D122_R63',"END:${id}");Raw "$id-clock-end.txt" (A @('shell','date','+%s.%N'))}}catch{if(-not $row.first_failure){$row.first_failure=$_.Exception.Message}}
  $row.stages=@($stages);$row.actions=@($actions);$row.duration_ms=$clock.ElapsedMilliseconds;Save $id $row;$cases.Add($row)
 }
 Write-Output "$id $($row.status) $($row.first_failure)"
}
