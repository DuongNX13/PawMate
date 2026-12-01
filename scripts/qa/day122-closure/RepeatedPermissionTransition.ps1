# R42 captured the controller's opening animation as a single, zero-height
# FrameLayout. This exact observation can be re-read; it is never a tap target.
function Get-Day122RepeatedPermissionObservation([xml]$Tree,[string]$AppPackage,[ValidateSet(1,2)][int]$Round) {
    $status=Get-Day122RepeatedPermissionDialog $Tree $AppPackage $Round
    if ($status.state -cne 'UNEXPECTED') { return $status }
    $roots=@($Tree.SelectNodes('/hierarchy/node'))
    if ($roots.Count -ne 1) { return $status }
    $root=$roots[0]
    $owner=$root.GetAttribute('package')
    if ($owner -cnotin @('com.android.permissioncontroller','com.google.android.permissioncontroller') -or
        $root.GetAttribute('class') -cne 'android.widget.FrameLayout' -or
        $root.GetAttribute('resource-id') -cne '' -or
        $root.GetAttribute('clickable') -cne 'false' -or
        $root.GetAttribute('focusable') -cne 'false' -or
        @($root.SelectNodes('.//node')).Count -ne 0) { return $status }
    $box=[regex]::Match($root.GetAttribute('bounds'),'^\[(\d+),(\d+)\]\[(\d+),(\d+)\]$')
    if ($box.Success -and [int]$box.Groups[3].Value -gt [int]$box.Groups[1].Value -and
        $box.Groups[2].Value -ceq $box.Groups[4].Value) {
        return @{state='PENDING';package=$owner;reason='OPENING_EMPTY_CONTROLLER_WINDOW'}
    }
    return $status
}
