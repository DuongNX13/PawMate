$ErrorActionPreference='Stop'
. "$PSScriptRoot/ForegroundPermissionGrant.ps1"
. "$PSScriptRoot/PermissionControllerLocator.ps1"
. "$PSScriptRoot/PermissionDialogReadiness.ps1"
$pkg='com.pawmate.pawmate_mobile'
$r39="$PSScriptRoot/../../../output-evidence/ui-v033-v034-runtime/day-122/closure-20261111-r39"
$xml=Get-Content -LiteralPath "$r39/system-permission-1-1.xml" -Raw -Encoding utf8
$native=Get-Day122ForegroundGrant ([xml]$xml) $pkg
if($native.state -cne 'READY' -or $native.node.text -cne 'While using the app'){throw 'Real native window did not match'}
$wrongOwner=$xml.Replace('com.google.android.permissioncontroller',$pkg)
$wrongButton=$xml.Replace('permission_allow_foreground_only_button','permission_allow_foo_button')
[xml]$unchecked=$xml
$unchecked.SelectSingleNode('//node[contains(@resource-id,"radio_fine")]').SetAttribute('checked','false')
[xml]$duplicate=$xml
$button=$duplicate.SelectSingleNode('//node[contains(@resource-id,"allow_foreground_only_button")]')
$null=$button.ParentNode.AppendChild($button.CloneNode($true))
foreach($bad in @([xml]$wrongOwner,[xml]$wrongButton,$unchecked,$duplicate)){
 if((Get-Day122ForegroundGrant $bad $pkg).state -cne 'UNEXPECTED'){throw 'Invalid controller was accepted'}
}
[xml]$pending='<hierarchy><node package="com.pawmate.pawmate_mobile"><node package="com.pawmate.pawmate_mobile" class="android.widget.Button" content-desc="Đang xử lý, Dùng khu vực hiện tại" enabled="false"/></node></hierarchy>'
if((Get-Day122ForegroundGrant $pending $pkg).state -cne 'PENDING'){throw 'Pending app window was not recognized'}
$trace=@(Read-Day122PermissionTrace (@(
 '11-11 13:10:45.417  2631  2631 I flutter : D122_PERMISSION_PHASE {"request":1,"phase":"checkingService"}',
 '11-11 13:10:46.113  2632  2632 I flutter : D122_PERMISSION_ERROR {"request":1,"kind":"permissionDenied"}',
 '11-11 13:10:52.110  2631  2631 I flutter : D122_PERMISSION_GPS {"request":1,"latitude":10.7769,"longitude":106.7009,"acquisition_ms":8000}'
) -join "`n") 2631)
if(($trace.event -join ',') -cne 'PHASE,GPS' -or -not (Test-Day122GpsFixture $trace[-1].data)){throw 'PID/fixture trace did not match'}
foreach($invalid in @(
 @{request=2;latitude=10.7769;longitude=106.7009;acquisition_ms=8000},
 @{request=1;latitude=10.7769;longitude=106.7009;acquisition_ms=8001},
 @{request=1;latitude=10.7769;longitude=106.8;acquisition_ms=1000},
 @{request=1;latitude='10.7769';longitude=106.7009;acquisition_ms=1000},
 @{request=1;latitude=10.7769;acquisition_ms=1000}
)){
 if(Test-Day122GpsFixture $invalid){throw 'Invalid production GPS result was accepted'}
}
'PASS: native foreground/Precise identity, four invalid windows, pending root, PID-scoped trace, GPS tolerance/deadline and five invalid results'
