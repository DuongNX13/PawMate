# Read-only replay on the sealed native captures; no device or replacement input.
$ErrorActionPreference='Stop'
$qaDir=$PSScriptRoot
$repo=(Resolve-Path "$qaDir/../../..").Path
$out="$repo/output-evidence/ui-v033-v034-runtime/day-122/closure-20261118-r61-c1"
. "$qaDir/RescueStateR61Oracle.ps1"
$pkg='com.pawmate.pawmate_mobile'
function FileHashOf($p){(Get-FileHash -LiteralPath $p -Algorithm SHA256).Hash.ToLowerInvariant()}
function ReadJson($p){[IO.File]::ReadAllText($p)|ConvertFrom-Json -DateKind String -AsHashtable}
function Bounds($node){
 if($node.bounds -cnotmatch '^\[(\d+),(\d+)\]\[(\d+),(\d+)\]$'){throw 'Invalid native XML bounds'}
 return @(1..4|ForEach-Object {[int]$Matches[$_]})
}
function SelectRescueCard([xml]$xml,$body){
 $nodes=$xml.SelectNodes("/hierarchy//node[@package='$pkg']")
 $close=RescueUnique $nodes $RescueLabels.close
 $detail=RescueUnique $nodes $RescueLabels.detail
 if(-not $close -or -not $detail -or $detail.ParentNode -ne $close.ParentNode){return}
 $card=$detail.ParentNode;$b=@(Bounds $card);$bc=@(Bounds $close);$bd=@(Bounds $detail)
 $lines=(RescueNodeLabel $card) -split '\r?\n'
 if($lines.Count -ne 4 -or $lines[0] -cne 'LuLu' -or $lines[1] -cne 'Poodle · 2 tuổi' -or
    $lines[2] -cne 'Khu vực ước tính: Q. Tân Bình' -or $lines[3] -cne 'Chưa thấy' -or
    $detail.enabled -cne 'true' -or $detail.clickable -cne 'true' -or $close.clickable -cne 'true' -or
    -not (RescueInside $b $body 1) -or -not (RescueInside $bc $b 1) -or -not (RescueInside $bd $b 1) -or $bd[1] -le $bc[3]){return}
 return @{name=$lines[0];card=$b;close=$bc;detail=$bd;label=$lines -join "`n"}
}
if((FileHashOf "$out/terminal.json") -cne '02181d1093ca059f0df4c718dd53ff19836a374f9cd1d78201b5c0791faa025f' -or
   (FileHashOf "$out/commands.json") -cne 'cfe192495fe3b04bcdb75a416b813b14c2a727367ad97c49e76845866c3c1d4e'){
 throw 'Source run not sealed'
}
$dispatch=ReadJson "$out/dispatch.json"
if((FileHashOf "$qaDir/RescueStateR61Oracle.ps1") -cne $dispatch.oracle_sha){throw 'Legacy oracle drift'}
$proofs=@(foreach($viewport in @('360x800','390x844')){
 $id="ANDROID-DT-05-$viewport"
 $row=ReadJson "$out/$id.json"
 if($row.first_failure -cne 'Requested Rescue state not visible after action' -or $row.action.before -cne 'initial-top'){
  throw "Not the diagnosed capture for $id"
 }
 $initial=ReadJson "$out/$id-initial-top-oracle.json"
 $selected=ReadJson "$out/$id-after-action-0-oracle.json"
 if(-not (RescueAtTop $initial $selected) -or $initial.landmarks.marker.selected -or -not $selected.landmarks.marker.selected){
  throw 'Marker was not selected while at exact body top'
 }
 $full=ReadJson "$out/$id-after-action-1-oracle.json"
 if(RescueHasState $full 'DT-05'){throw 'Legacy oracle unexpectedly accepted merged card'}
 $xmlPath="$out/$id-after-action-1.xml"
 [xml]$xml=[IO.File]::ReadAllText($xmlPath)
 $card=SelectRescueCard $xml $full.body
 if(-not $card -or -not $full.landmarks.marker.selected){throw 'Merged card or selected LuLu marker not independently verified'}
 $wrong=$xml.Clone()
 $target=(RescueUnique $wrong.SelectNodes("/hierarchy//node[@package='$pkg']") $RescueLabels.detail).ParentNode
 $target.SetAttribute('content-desc',((RescueNodeLabel $target) -creplace '^LuLu','Không phải LuLu'))
 if(SelectRescueCard $wrong $full.body){throw 'Wrong selected pet accepted'}
 @{id=$id;initial='initial-top';selected_top='after-action-0';full_card='after-action-1';row_sha256=(FileHashOf "$out/$id.json");
   top_xml_sha256=(FileHashOf "$out/$id-after-action-0.xml");card_xml_sha256=(FileHashOf $xmlPath);card=$card;
   expected_case='LuLu';legacy='RED_MERGED_LABEL_MISSED';candidate='GREEN_COMMON_CARD_ANCESTRY';wrong_case='REJECTED'}
})
$path="$out/selected-replay.json"
$file=[IO.File]::Open($path,[IO.FileMode]::CreateNew)
try{$file.Write([Text.UTF8Encoding]::new($false).GetBytes((@{scope='Native capture replay, no repeat input';proofs=$proofs}|ConvertTo-Json -Depth 9)+"`n"))}
finally{$file.Dispose()}
Write-Output '2/2 archived selected-case proofs: legacy RED, common-parent card GREEN, wrong pet rejected.'
