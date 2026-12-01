param([ValidateSet('Legacy','Candidate')][string]$Mode='Candidate')
$ErrorActionPreference='Stop'
. "$PSScriptRoot/PermissionControllerLocator.ps1"
. "$PSScriptRoot/PermissionDialogReadiness.ps1"
$repo=(Resolve-Path "$PSScriptRoot/../../..").Path
$base="$repo/output-evidence/ui-v033-v034-runtime/day-122"
$pkg='com.pawmate.pawmate_mobile'
[xml]$pending=Get-Content "$base/closure-20261111-r36/system-permission.xml" -Raw -Encoding utf8
[xml]$ready=Get-Content "$base/closure-20261111-r35/system-permission.xml" -Raw -Encoding utf8
function Check($tree,$expected,$label) {
    $state=if($Mode -eq 'Legacy'){
        if(@(Get-Day122NativePermissionDeny $tree).Count -eq 1){'READY'}else{'UNEXPECTED'}
    }else{(Get-Day122PermissionDialogState $tree $pkg).state}
    if($state -cne $expected){Write-Output "$Mode $label expected=$expected actual=$state";exit 1}
}
Check $pending 'PENDING' 'R36 real in-flight tree'
Check $ready 'READY' 'R35 real active controller tree'
[xml]$wrong=$ready.OuterXml
$wrong.DocumentElement.FirstChild.SetAttribute('package',$pkg)
Check $wrong 'UNEXPECTED' 'controller behind wrong root'
[xml]$idle=$pending.OuterXml
$idle.SelectSingleNode("//node[@content-desc='Đang xử lý, Dùng khu vực hiện tại']").SetAttribute('enabled','true')
Check $idle 'UNEXPECTED' 'not actually in-flight'
[xml]$duplicate=$ready.OuterXml
$deny=$duplicate.SelectSingleNode("//node[@resource-id='com.android.permissioncontroller:id/permission_deny_button']")
$null=$deny.ParentNode.AppendChild($deny.CloneNode($true))
Check $duplicate 'UNEXPECTED' 'ambiguous deny'
[xml]$foreign=$pending.OuterXml
$foreign.DocumentElement.FirstChild.SetAttribute('package','com.android.systemui')
Check $foreign 'UNEXPECTED' 'foreign foreground'
Write-Output "$Mode PASS: 6 dialog state checks"
