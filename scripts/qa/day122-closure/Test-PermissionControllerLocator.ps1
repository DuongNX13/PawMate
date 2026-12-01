param([ValidateSet('Legacy','Candidate')][string]$Mode = 'Candidate')
$ErrorActionPreference = 'Stop'
. "$PSScriptRoot/PermissionControllerLocator.ps1"
$repo = (Resolve-Path "$PSScriptRoot/../../..").Path
$fixture = "$repo/output-evidence/ui-v033-v034-runtime/day-122/closure-20261111-r35/system-permission.xml"
[xml]$native = Get-Content -LiteralPath $fixture -Raw -Encoding utf8
function FindDeny([xml]$doc) {
    if ($Mode -eq 'Legacy') {
        $doc.SelectNodes('//node') | Where-Object {
            $_.package -in @('com.google.android.permissioncontroller','com.android.permissioncontroller') -and
            $_.'resource-id' -ceq "$($_.package):id/permission_deny_button"
        }
    } else {
        Get-Day122NativePermissionDeny $doc
    }
}
function Check([xml]$doc, [int]$count, [string]$name) {
    $nodes = @(FindDeny $doc)
    if ($nodes.Count -ne $count) {
        Write-Output "$Mode $name expected=$count actual=$($nodes.Count)"
        exit 1
    }
}
Check $native 1 'real R35 mixed namespace'
$element = $native.SelectSingleNode("//node[@resource-id='com.android.permissioncontroller:id/permission_deny_button']")
if (@(FindDeny $native)[0].GetAttribute('bounds') -cne $element.GetAttribute('bounds')) { exit 1 }
foreach ($variant in @(
    @{attribute='package'; value='com.pawmate.pawmate_mobile'; name='foreign owner'},
    @{attribute='resource-id'; value='com.android.permissioncontroller:id/permission_allow_one_time_button'; name='wrong resource'},
    @{attribute='enabled'; value='false'; name='disabled'},
    @{attribute='clickable'; value='false'; name='not actionable'},
    @{attribute='class'; value='android.widget.TextView'; name='wrong role'}
)) {
    [xml]$mutated = $native.OuterXml
    $mutated.SelectSingleNode("//node[@resource-id='com.android.permissioncontroller:id/permission_deny_button']").SetAttribute($variant.attribute,$variant.value)
    Check $mutated 0 $variant.name
}
[xml]$ambiguous = $native.OuterXml
$button = $ambiguous.SelectSingleNode("//node[@resource-id='com.android.permissioncontroller:id/permission_deny_button']")
$null = $button.ParentNode.AppendChild($button.CloneNode($true))
Check $ambiguous 2 'ambiguity exposed to Unique guard'
Write-Output "$Mode PASS: 7 fixture checks; no device action"
