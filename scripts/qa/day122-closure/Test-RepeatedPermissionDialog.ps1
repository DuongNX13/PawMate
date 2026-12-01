param([ValidateSet('Legacy','Candidate')][string]$Mode='Candidate')
$ErrorActionPreference='Stop'
. "$PSScriptRoot/PermissionControllerLocator.ps1"
. "$PSScriptRoot/PermissionDialogReadiness.ps1"
. "$PSScriptRoot/RepeatedPermissionDialog.ps1"
$base="$PSScriptRoot/../../../output-evidence/ui-v033-v034-runtime/day-122"
$app='com.pawmate.pawmate_mobile'
[xml]$first=Get-Content "$base/closure-20261111-r38/system-permission-1-0.xml" -Raw -Encoding utf8
[xml]$second=Get-Content "$base/closure-20261111-r38/system-permission-2-0.xml" -Raw -Encoding utf8
[xml]$pending=Get-Content "$base/closure-20261111-r36/system-permission.xml" -Raw -Encoding utf8
function Check($tree,[int]$round,$expected,$label){
    $actual=if($Mode -eq 'Legacy'){Get-Day122PermissionDialogState $tree $app}else{Get-Day122RepeatedPermissionDialog $tree $app $round}
    if($actual.state -cne $expected){Write-Output "$Mode $label expected=$expected actual=$($actual.state)";exit 1}
}
Check $first 1 'READY' 'R38 actual first deny'
Check $second 2 'READY' 'R38 actual permanent deny'
Check $pending 2 'PENDING' 'R36 actual app in-flight'
Check $first 2 'UNEXPECTED' 'first deny not accepted on second round'
Check $second 1 'UNEXPECTED' 'permanent deny not accepted on first round'
[xml]$mixed=$second.OuterXml
$button=$mixed.SelectSingleNode("//node[contains(@resource-id,'permission_deny_and_dont_ask_again_button')]")
$other=$button.CloneNode($true)
$other.SetAttribute('resource-id','com.android.permissioncontroller:id/permission_deny_button')
$null=$button.ParentNode.AppendChild($other)
Check $mixed 2 'UNEXPECTED' 'mixed resources'
[xml]$invalid=$second.OuterXml
$invalid.SelectSingleNode("//node[contains(@resource-id,'permission_deny_and_dont_ask_again_button')]").SetAttribute('enabled','false')
Check $invalid 2 'UNEXPECTED' 'disabled permanent button'
Write-Output "$Mode PASS: 7 round-specific dialog checks"
