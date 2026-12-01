param([ValidateSet('Legacy','Candidate','Device')][string]$Mode='Candidate')
$ErrorActionPreference='Stop'
$qa= $PSScriptRoot
$root=(Resolve-Path -LiteralPath "$qa/../../..").Path
$first="$root/output-evidence/ui-v033-v034-runtime/day-122/closure-20261118-r63"
$launcher="$qa/Invoke-RemainingStressR63.ps1"
$scenario="$qa/RemainingStressR63Scenario.ps1"
function AssertR63Pin($path,$expected){
 if((Get-FileHash -LiteralPath $path).Hash -cne $expected){throw "R63 source changed: $path"}
}
AssertR63Pin $launcher 'F077595C656CACD6562CBE930A31A404B1D1468A32D53BA21B6A6467946C2125'
AssertR63Pin $scenario 'A9A3B524AE680CD5644E556DE8457EC34BB6A4F62F361526083B57D6C455B5A7'
AssertR63Pin "$first/terminal.json" 'D6A0BD3E6F737DEB7F5D139D43B6242C0F0123D4B6050984CC4AF13C7D47CFCC'
$qaDir=$qa;$pkg='com.pawmate.pawmate_mobile'
$baseRunner=[IO.File]::ReadAllText("$qa/Invoke-DiscussionR59Correction.ps1").Replace("`r`n","`n")
$boundsStart=$baseRunner.IndexOf('function Bounds(')
$boundsStop=$baseRunner.IndexOf('function ParseNativeHierarchy(')
if($boundsStart -lt 0 -or $boundsStop -le $boundsStart){throw 'Bounds helper unavailable for replay'}
. ([scriptblock]::Create($baseRunner.Substring($boundsStart,$boundsStop-$boundsStart)))
. $scenario
$candidate=@'
function R63Surface($capture,[bool]$panel=$false){
 $w=$capture.viewport;$nodes=@($capture.tree.SelectNodes("/hierarchy//node[@package='$pkg' and @class='android.widget.ScrollView' and @scrollable='true']"))
 $wide=@($nodes|Where-Object {$b=@(Bounds $_);$b[2]-$b[0] -ge ($w[2]-$w[0])*0.9})
 if($wide.Count -ne 1){throw 'Unique outer scroll view not established'}
 if($panel){
  $nodes=@($wide[0].SelectNodes(".//node[@package='$pkg' and @class='android.widget.ScrollView' and @scrollable='true']"))
  if($nodes.Count -ne 1){throw 'Unique nested panel not established'}
  $node=$nodes[0]
 }else{$node=$wide[0]}
 $b=@(Bounds $node)
 $effective=@([Math]::Max($b[0],$w[0]),[Math]::Max($b[1],$w[1]),[Math]::Min($b[2],$w[2]),[Math]::Min($b[3],$w[3]))
 if($effective[2]-$effective[0] -lt 144 -or $effective[3]-$effective[1] -lt 144){throw 'Safe touch portion of scroll surface too small'}
 return @{node=$node;bounds=$effective}
}
function R63Body($capture){(R63Surface $capture).bounds}
function R63InScope($scope,[string]$label){
 $nodes=@($scope.SelectNodes(".//node[@package='$pkg']")|Where-Object {(LabelOf $_) -ceq $label})
 if($nodes.Count -gt 1){throw "Ambiguous scoped target: $label"}
 if($nodes.Count -eq 1){return $nodes[0]}
}
function R63PanelControl($capture,[scriptblock]$sample,[string]$label,[string]$prefix){
 for($j=0;$j -le 14;$j++){
  $panel=R63Surface $capture $true
  $n=R63InScope $panel.node $label
  if($n -and (InsideStress @(Bounds $n) $panel.bounds 0) -and (Bounds $n)[3]-(Bounds $n)[1] -ge 120){return @{view=$capture;node=$n;bounds=$panel.bounds}}
  if($j -lt 14){SwipeR63 $panel.bounds;$capture=&$sample "$prefix-$($j+1)"}
 }
 throw "Nested panel control missing: $label"
}
function RunR63Vet($initial,[scriptblock]$sample,$actions){
 $nav=R63Nav $initial Vet
 $denied=R63FindOrScroll $initial $sample 'Chưa có quyền vị trí' 'denied-find'
 $enable=R63PanelControl $denied.view $sample 'Bật ngay' 'denied-enable'
 $fallback=R63PanelControl $enable.view $sample 'Xem dạng danh sách' 'denied-list'
 # Switch the synthetic QA service explicitly via the banner. Resetting the
 # viewport rather than mistaking the nested action for the identical banner.
 $cur=$fallback.view
 $tap=$null
 for($j=0;$j -le 10;$j++){
  $surface=R63Surface $cur
  $matches=@($surface.node.SelectNodes(".//node[@package='$pkg' and not(ancestor::node[@class='android.widget.ScrollView'][2])]")|Where-Object {(LabelOf $_) -ceq 'Bật ngay'})
  if($matches.Count -eq 1 -and (InsideStress @(Bounds $matches[0]) $surface.bounds 0) -and (Bounds $matches[0])[3]-(Bounds $matches[0])[1] -ge 120){
   $tap=TapR63 $matches[0] $surface.bounds;$tap.stage=$cur.step;$actions.Add($tap);break
  }
  if($j -lt 10){
   $left=@($surface.bounds[0],$surface.bounds[1],$surface.bounds[0]+84,$surface.bounds[3])
   SwipeR63 $left $true;$cur=&$sample "return-to-banner-$($j+1)"
  }
 }
 if(-not $tap){throw 'Fixture transition banner missing'}
 $view=&$sample 'map-transition'
 $panel=R63FindOrScroll $view $sample 'Không hiển thị được bản đồ' 'offline-find'
 $retry=R63PanelControl $panel.view $sample 'Tải lại bản đồ' 'retry-find'
 $list=R63PanelControl $retry.view $sample 'Xem dạng danh sách' 'list-find'
 foreach($step in @($denied.view,$enable.view,$fallback.view,$panel.view,$retry.view,$list.view)){
  $n=R63Nav $step Vet
  foreach($tab in $StressTabs){if(($n[$tab] -join ',') -cne ($nav[$tab] -join ',')){throw "Vet fixed nav moved: $tab"}}
 }
 return @{permission_stage=$denied.view.step;permission_enable_stage=$enable.view.step;permission_list_stage=$fallback.view.step;unavailable_stage=$panel.view.step;retry_stage=$retry.view.step;list_stage=$list.view.step;nav=$nav}
}
function R63Requests($tree){
 $requests=[ordered]@{}
 $status=@('Đang xem xét','Đã chấp thuận','Đã gửi','Không phù hợp','Đã hủy')
 foreach($n in $tree.SelectNodes("/hierarchy//node[@package='$pkg' and @content-desc!='']")){
  $label=(LabelOf $n) -split '\r?\n',2
  if($label[0] -cmatch '^Đơn nhận nuôi Mochi — bạn nhỏ đáng yêu của gia đình Nguyễn — đơn (\d{1,2}), (.+)$'){
   $index=[int]$Matches[1]
   if($index -lt 1 -or $index -gt 12 -or $requests.Contains("$index")){throw 'Duplicate or out-of-scope request identity'}
   if($Matches[2] -cne $status[($index-1)%5]){throw "Status fixture drift for request ${index}"}
   $requests["$index"]=@{bounds=@(Bounds $n);label=$label[0];node=$n}
  }
 }
 return $requests
}
'@
$load={param($name)
 $base="$first/ANDROID-STRESS-$name"
 @{tree=[xml](Get-Content -LiteralPath "$base.xml" -Encoding UTF8 -Raw);viewport=(Get-Content -LiteralPath "$base-metrics.json" -Encoding UTF8 -Raw|ConvertFrom-Json).viewport}
}
$on=&$load 'Onboarding-initial'
$vet=&$load 'VetMap-map-transition'
$requests=&$load 'MyRequests-initial'
if($Mode -ceq 'Legacy'){
 $actual=$null
 try{$null=R63Body $on}catch{$actual=$_.Exception.Message}
 if($actual -cne 'Unique scrollable body not established' -or (R63Requests $requests.tree).Count -ne 0){throw 'First failure not reproduced'}
 Write-Output 'RED: first R63 selector rejects edge-to-edge body and misses first request'
 exit 1
}
. ([scriptblock]::Create($candidate))
if(((R63Body $on) -join ',') -cne '0,97,960,1632' -or
   ((R63Surface $vet $true).bounds -join ',') -cne '87,975,873,1347' -or
   -not (R63Requests $requests.tree).Contains('1')){
 throw 'Native XML replay failed'
}
$wrong=[xml]$requests.tree.OuterXml.Replace('— đơn 1,','— mục 1,')
if((R63Requests $wrong).Count -ne 0){throw 'Incorrect identity accepted'}
try{
 $null=R63Surface $on $true
 throw 'FALSE_PASS'
}catch{if($_.Exception.Message -cne 'Unique nested panel not established'){throw}}
Write-Output 'GREEN: safe edge-to-edge touch area, nested Vet panel, merged request name; wrong identity and missing panel rejected'
if($Mode -ceq 'Candidate'){return}
$terminal=Get-Content -LiteralPath "$first/terminal.json" -Raw -Encoding UTF8 | ConvertFrom-Json
if($terminal.run_error -or -not $terminal.cleanup.settings_restored -or -not $terminal.cleanup.original_avd_unchanged -or
   $terminal.cleanup.owned_stop.decision -cne 'PASS' -or -not $terminal.cleanup.owned_stop.serial_absent){throw 'First R63 cleanup not verified'}
$corrected=([IO.File]::ReadAllText($scenario).Replace("`r`n","`n")+ "`n"+$candidate).
 Replace('$chat=FindR63 $view.tree ''Nhắn mái ấm'';$profileAction=FindR63 $view.tree ''Xem hồ sơ''',
         '$chat=R63InScope $now[''12''].node ''Nhắn mái ấm'';$profileAction=R63InScope $now[''12''].node ''Xem hồ sơ''').
 Replace('last=$now[''12''];','last=@{bounds=$now[''12''].bounds;label=$now[''12''].label};').
 Replace('D122_R63','D122_R63C1')
$code=[IO.File]::ReadAllText($launcher).Replace("`r`n","`n")
$cpath=$PSCommandPath
$code=$code.Replace('$entryR63=$PSCommandPath;$dirR63=$PSScriptRoot','$entryR63=$cpath;$dirR63=$qa').
 Replace('$anchor="$PSScriptRoot/Invoke-RescueStressR62.ps1"','$anchor="$qa/Invoke-RescueStressR62.ps1"').
 Replace("Replace('closure-20261118-r59-c1','closure-20261118-r63')","Replace('closure-20261118-r59-c1','closure-20261118-r63-c1')").
 Replace("Replace('closure-20261118-r61-c1','closure-20261118-r62-c1')","Replace('closure-20261118-r61-c1','closure-20261118-r63')").
 Replace('2c33fcddc8690f76806559b6e0476a08b8772d5005be2b53dbdcf418a8dfcca0','d6a0bd3e6f737deb7f5d139d43b6242c0f0123d4b6050984cc4af13c7d47cfcc').
 Replace('d122-r63-avd','d122-r63-c1-avd').Replace("'d122-r63-'","'d122-r63-c1-'").
 Replace("(PinText 'RemainingStressR63Scenario.ps1' "+'$scenarioSha)', '$corrected')
$code=$code.Replace('$scenarioSha=(Get-FileHash -LiteralPath "$dirR63/RemainingStressR63Scenario.ps1").Hash.ToLowerInvariant()',
 '$scenarioSha=[Convert]::ToHexString([Security.Cryptography.SHA256]::HashData([Text.Encoding]::UTF8.GetBytes($corrected))).ToLowerInvariant()')
& ([scriptblock]::Create($code)) -Mode Device
