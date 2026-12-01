# Only the exact PawMate in-flight GPS state may be polled. A different
# foreground root, ambiguous controller or invalid button fails closed.
function Get-Day122PermissionDialogState([xml]$Tree, [string]$AppPackage) {
    $roots = @($Tree.SelectNodes('/hierarchy/node'))
    if ($roots.Count -ne 1) { return @{state='UNEXPECTED';root_count=$roots.Count;reason='ROOT_NOT_UNIQUE'} }
    $owner = $roots[0].GetAttribute('package')
    $deny = @(Get-Day122NativePermissionDeny $Tree)
    if ($deny.Count -eq 1 -and $deny[0].GetAttribute('package') -ceq $owner) {
        return @{state='READY';package=$owner;node=$deny[0];reason='ACTIVE_CONTROLLER'}
    }
    if ($deny.Count -eq 0 -and $owner -ceq $AppPackage) {
        $pending = @($roots[0].SelectNodes('.//node') | Where-Object {
            $_.GetAttribute('package') -ceq $AppPackage -and
            $_.GetAttribute('class') -ceq 'android.widget.Button' -and
            $_.GetAttribute('content-desc') -ceq 'Đang xử lý, Dùng khu vực hiện tại' -and
            $_.GetAttribute('enabled') -ceq 'false'
        })
        if ($pending.Count -eq 1) { return @{state='PENDING';package=$owner;reason='APP_GPS_IN_FLIGHT'} }
    }
    return @{state='UNEXPECTED';package=$owner;deny_count=$deny.Count;reason='UNRECOGNIZED_WINDOW_STATE'}
}
