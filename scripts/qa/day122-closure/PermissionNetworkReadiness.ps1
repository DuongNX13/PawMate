# Local candidate; caller must save all three readings before deciding to install.
function Get-Day122OfflineReadiness([string]$Connectivity, [string]$Airplane, [string]$Wifi) {
    $defaults = [regex]::Matches($Connectivity, '(?m)^Active default network:[ \t]*([^\r\n]+)\r?$')
    $network = if ($defaults.Count -eq 1) { $defaults[0].Groups[1].Value.Trim() } else { $null }
    $checks = [ordered]@{
        no_default_network = ($null -ne $network -and $network -ceq 'none')
        airplane_enabled = ($Airplane -ceq '1')
        wifi_disabled = ($Wifi -ceq '0')
    }
    [pscustomobject]@{
        ready = -not ($checks.Values -contains $false)
        network_default = $network
        airplane = $Airplane
        wifi = $Wifi
        failed_checks = @($checks.Keys | Where-Object { -not $checks[$_] })
    }
}
