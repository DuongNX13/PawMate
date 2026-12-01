# Use the owning window package and independent Android resource namespace.
function Get-Day122ForegroundGrant([xml]$Tree, [string]$AppPackage) {
    $roots = @($Tree.SelectNodes('/hierarchy/node'))
    if ($roots.Count -ne 1) { return @{state='UNEXPECTED';reason='ROOT_NOT_UNIQUE'} }
    $owner = $roots[0].GetAttribute('package')
    if ($owner -ceq $AppPackage) {
        $state = Get-Day122PermissionDialogState $Tree $AppPackage
        if ($state.state -ceq 'PENDING') { return $state }
    }
    $packages = @('com.android.permissioncontroller','com.google.android.permissioncontroller')
    if ($owner -cin $packages) {
        $nodes = @($roots[0].SelectNodes('.//node'))
        $grant = @($nodes | Where-Object {
            $_.'resource-id' -cmatch '^com\.(android|google\.android)\.permissioncontroller:id/permission_allow_foreground_only_button$'
        })
        $fine = @($nodes | Where-Object {
            $_.'resource-id' -cmatch '^com\.(android|google\.android)\.permissioncontroller:id/permission_location_accuracy_radio_fine$'
        })
        if ($grant.Count -eq 1 -and $fine.Count -eq 1 -and
            $grant[0].package -ceq $owner -and $fine[0].package -ceq $owner -and
            $grant[0].class -ceq 'android.widget.Button' -and $grant[0].text -ceq 'While using the app' -and
            $grant[0].enabled -ceq 'true' -and $grant[0].clickable -ceq 'true' -and
            $fine[0].class -ceq 'android.widget.RadioButton' -and $fine[0].checked -ceq 'true') {
            return @{state='READY';package=$owner;node=$grant[0];accuracy_node=$fine[0];reason='PRECISE_FOREGROUND_GRANT'}
        }
    }
    return @{state='UNEXPECTED';package=$owner;reason='FOREGROUND_PRECISE_GRANT_NOT_UNIQUE'}
}

function Read-Day122PermissionTrace([string]$Log, [int]$AppPid) {
    $pattern = '(?m)^(?<stamp>\d{2}-\d{2} \d{2}:\d{2}:\d{2}\.\d+)\s+' + $AppPid +
        '\s+\d+\s+I\s+flutter\s*:\s+D122_PERMISSION_(?<event>[A-Z]+) (?<data>\{[^\r\n]+\})\r?$'
    foreach ($m in [regex]::Matches($Log,$pattern)) {
        @{
            event=$m.Groups['event'].Value
            at=$m.Groups['stamp'].Value
            data=($m.Groups['data'].Value | ConvertFrom-Json -AsHashtable)
        }
    }
}

function Test-Day122GpsFixture($Gps) {
    foreach ($key in @('request','latitude','longitude','acquisition_ms')) {
        if (-not $Gps.Contains($key) -or $Gps[$key] -isnot [ValueType]) { return $false }
    }
    return ($Gps.request -eq 1 -and $Gps.acquisition_ms -ge 0 -and $Gps.acquisition_ms -le 8000 -and
        [Math]::Abs($Gps.latitude - 10.7769) -le 0.001 -and
        [Math]::Abs($Gps.longitude - 106.7009) -le 0.001)
}
