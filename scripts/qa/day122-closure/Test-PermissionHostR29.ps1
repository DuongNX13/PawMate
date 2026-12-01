param([ValidateSet('Old','Fixed')][string]$Mode)
$ErrorActionPreference='Stop'
. "$PSScriptRoot/PermissionHost.ps1"
. "$PSScriptRoot/DeviceBootstrap.ps1"
$base=(Resolve-Path -LiteralPath "$PSScriptRoot/../../../output-evidence/ui-v033-v034-runtime/day-122").Path
$run="$base/closure-20261110-r29"
$old="$base/closure-20261110-r28"
$fixture=Read-Day122PermissionJson "$old/owner.json"
if($Mode -eq 'Old') {
    $converted=ConvertFrom-Json -InputObject ([IO.File]::ReadAllText("$old/owner.json"))
    $legacyMismatch=$converted.pid -ne $fixture.pid -or $converted.start_time -ne $fixture.start_time -or $converted.config_hash -ne $fixture.config_hash
    $serializationBroken=$false
    try { Write-Day122BootstrapJson "$run/red-empty-array.json" @() } catch { $serializationBroken=$true }
    Write-Day122PermissionJson "$run/local-red.json" @{ verdict='FAIL'; command='Test-PermissionHostR29.ps1 -Mode Old';
        exit_code=1; timestamp_type=$converted.start_time.GetType().FullName; legacy_owner_mismatch=$legacyMismatch;
        empty_array_failed=$serializationBroken; empty_file_bytes=(Get-Item -LiteralPath "$run/red-empty-array.json").Length }
    if(-not $legacyMismatch -or -not $serializationBroken){throw 'Historical failures not reproduced'}
    exit 1
}
Assert-Day122PermissionReceipt $fixture (Read-Day122PermissionJson "$old/owner.json")
foreach($mutation in @('pid','start_time','command_line','serial','config_hash')){
    $invalid=$fixture.Clone();$invalid[$mutation]='0'
    $rejected=$false
    try { Assert-Day122PermissionReceipt $fixture $invalid } catch { $rejected=$_.Exception.Message -ceq "Owner receipt mismatch: $mutation" }
    if(-not $rejected){throw "Accepted invalid fixture: $mutation"}
}
Write-Day122PermissionJson "$run/green-empty-array.json" @()
Write-Day122PermissionJson "$run/green-single-array.json" @(@{event='test'})
if(([IO.File]::ReadAllText("$run/green-empty-array.json")).Trim() -cne '[]' -or
    -not ([IO.File]::ReadAllText("$run/green-single-array.json")).Trim().StartsWith('[')) {throw 'Array structure not preserved'}
Write-Day122PermissionJson "$run/local-green.json" @{verdict='PASS';command='Test-PermissionHostR29.ps1 -Mode Fixed';exit_code=0;
    timestamp_type=$fixture.start_time.GetType().FullName;invalid_owner_fields_rejected=5;empty_and_single_arrays_preserved=$true}
