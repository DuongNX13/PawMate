# Package identifies the owning window; Android's resource namespace is independent.
function Get-Day122NativePermissionDeny([xml]$Hierarchy) {
    $controllerPackages = @('com.android.permissioncontroller', 'com.google.android.permissioncontroller')
    $denyResources = @(
        'com.android.permissioncontroller:id/permission_deny_button',
        'com.google.android.permissioncontroller:id/permission_deny_button'
    )
    @($Hierarchy.SelectNodes('//node') | Where-Object {
        $_.GetAttribute('package') -cin $controllerPackages -and
        $_.GetAttribute('resource-id') -cin $denyResources -and
        $_.GetAttribute('class') -ceq 'android.widget.Button' -and
        $_.GetAttribute('enabled') -ceq 'true' -and
        $_.GetAttribute('clickable') -ceq 'true'
    })
}
