param([ValidateSet('Legacy','Candidate')][string]$Mode)
$ErrorActionPreference='Stop'
. "$PSScriptRoot/PermissionNetworkReadiness.ps1"
$root=(Resolve-Path -LiteralPath "$PSScriptRoot/../../..").Path
$connectivity=[IO.File]::ReadAllText("$root/output-evidence/ui-v033-v034-runtime/day-122/closure-20261111-r34/network-off.txt")
# R34 retained the connectivity sample, not the failing radio readbacks.
# The radio values below are synthetic transitions, not reconstructed device history.
$expected=@(
    @{text=$connectivity;air='1';wifi='0';ready=$true;fails=''},
    @{text=$connectivity;air='0';wifi='0';ready=$false;fails='airplane_enabled'},
    @{text=$connectivity;air='1';wifi='1';ready=$false;fails='wifi_disabled'},
    @{text=$connectivity;air='1';wifi='2';ready=$false;fails='wifi_disabled'},
    @{text='Active default network: 104';air='1';wifi='0';ready=$false;fails='no_default_network'},
    @{text="Active default network: none`nActive default network: 104";air='1';wifi='0';ready=$false;fails='no_default_network'},
    @{text='';air='null';wifi='null';ready=$false;fails='no_default_network,airplane_enabled,wifi_disabled'}
)
$mismatch=0
foreach($fixture in $expected){
    $result=if($Mode -eq 'Legacy'){
        # R34 computed a boolean and discarded the radio-specific diagnosis.
        [pscustomobject]@{ready=($fixture.text -match 'Active default network: none' -and $fixture.air -eq '1' -and $fixture.wifi -eq '0');failed_checks=@()}
    }else{
        Get-Day122OfflineReadiness $fixture.text $fixture.air $fixture.wifi
    }
    if($result.ready -ne $fixture.ready -or ($result.failed_checks -join ',') -cne $fixture.fails){$mismatch++}
}
[pscustomobject]@{mode=$Mode;fixtures=$expected.Count;mismatches=$mismatch;device_actions=0;actual_radio_transition='NOT_MEASURED'} | ConvertTo-Json -Compress
if($mismatch){exit 1}
