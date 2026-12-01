function Get-Day122RepeatedPermissionDialog([xml]$Tree,[string]$AppPackage,[ValidateSet(1,2)][int]$Round) {
    $initial=Get-Day122PermissionDialogState $Tree $AppPackage
    if($initial.state -ceq 'PENDING' -or ($Round -eq 1 -and $initial.state -cne 'READY')){return $initial}
    $roots=@($Tree.SelectNodes('/hierarchy/node'))
    if($roots.Count -ne 1){return $initial}
    $owner=$roots[0].GetAttribute('package')
    if($owner -cnotin @('com.android.permissioncontroller','com.google.android.permissioncontroller')){return $initial}
    # The same visible label has different resource IDs on the two real windows.
    # Reject mixed/duplicate IDs rather than guessing which button is active.
    $buttons=@($roots[0].SelectNodes('.//node') | Where-Object {
        $_.GetAttribute('resource-id') -cmatch '^com\.(?:google\.)?android\.permissioncontroller:id/permission_deny(?:_and_dont_ask_again)?_button$'
    })
    $expected=if($Round -eq 1){'permission_deny_button'}else{'permission_deny_and_dont_ask_again_button'}
    if($buttons.Count -eq 1 -and $buttons[0].GetAttribute('package') -ceq $owner -and
        $buttons[0].GetAttribute('resource-id').EndsWith("/$expected",[StringComparison]::Ordinal) -and
        $buttons[0].GetAttribute('class') -ceq 'android.widget.Button' -and
        $buttons[0].GetAttribute('enabled') -ceq 'true' -and $buttons[0].GetAttribute('clickable') -ceq 'true'){
        return @{state='READY';package=$owner;node=$buttons[0];reason="ACTIVE_CONTROLLER_ROUND_$Round"}
    }
    return @{state='UNEXPECTED';package=$owner;reason="DENY_ROUND_$Round" ;deny_count=$buttons.Count}
}
