function Get-Day122SettingsControl([xml]$Tree, [string[]]$Owners, [string]$Label, [string]$AppTitle) {
    $roots = @($Tree.SelectNodes('/hierarchy/node'))
    if ($roots.Count -ne 1 -or $roots[0].GetAttribute('package') -cnotin $Owners) {
        throw "Wrong active system window for $Label"
    }
    $root = $roots[0]
    $ownerPackage = $root.GetAttribute('package')
    $nodes = @($root.SelectNodes('.//node') | Where-Object {$_.GetAttribute('package') -ceq $ownerPackage})
    if ($AppTitle -and -not @($nodes | Where-Object {
        $_.GetAttribute('text') -ceq $AppTitle -or $_.GetAttribute('content-desc') -ceq $AppTitle
    }).Count) {
        throw "App title absent in system window for $Label"
    }
    $matches = @($nodes | Where-Object {
        $_.GetAttribute('text') -ceq $Label -or $_.GetAttribute('content-desc') -ceq $Label
    })
    if ($matches.Count -ne 1) { throw "Expected one exact system control for $Label; found $($matches.Count)" }
    $control = $matches[0]
    for ($i=0; $i -lt 4 -and $control -is [System.Xml.XmlElement] -and $control -ne $root; $i++) {
        if ($control.GetAttribute('package') -cne $ownerPackage -or
            $control.GetAttribute('enabled') -cne 'true') { throw "Wrong owner or disabled ancestor for $Label" }
        if ($control.GetAttribute('clickable') -ceq 'true') {
            if ($control.GetAttribute('bounds') -notmatch '^\[(\d+),(\d+)\]\[(\d+),(\d+)\]$' -or
                [int]$Matches[3] -le [int]$Matches[1] -or [int]$Matches[4] -le [int]$Matches[2]) {
                throw "Invalid system target geometry for $Label"
            }
            return $control
        }
        $control = $control.ParentNode
    }
    throw "No clickable system row for $Label"
}
