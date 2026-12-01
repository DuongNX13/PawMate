$ErrorActionPreference = 'Stop'
$root = 'D:\My Playground\PawMate'
$e = Join-Path $root 'output-evidence\ui-v033-v034-runtime\day-103\android-emulator\deviation-20260907'
function Hash($path) { (Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash }
$before = Get-Content -LiteralPath "$e\original-avd-before.json" -Raw | ConvertFrom-Json
$avd = @($before | ForEach-Object {
  $exists = Test-Path -LiteralPath $_.path
  $actual = if ($exists) { Hash $_.path } else { 'MISSING' }
  [ordered]@{path=$_.path; expected=$_.sha256; actual=$actual; match=($actual -eq $_.sha256)}
})
$extra = @(Get-ChildItem 'C:\Users\duongnx\.android\avd\PawMate_API_35.avd' -File -Recurse | Where-Object FullName -NotIn $before.path | Select-Object -ExpandProperty FullName)
$protectedBefore = Get-Content -LiteralPath "$root\output-evidence\ui-v033-v034-runtime\day-103\windows\protected-before.json" -Raw | ConvertFrom-Json
$protected = @($protectedBefore | ForEach-Object {
  [ordered]@{path=$_.Path; match=((Hash $_.Path) -eq $_.Hash)}
})
$adb = 'C:\Users\duongnx\AppData\Local\Android\Sdk\platform-tools\adb.exe'
$devices = (& $adb devices 2>&1 | Out-String)
if ($LASTEXITCODE -ne 0) { throw 'adb devices failed' }
$mapping = (& subst | Out-String)
$process = Get-Process -Id 41208 -ErrorAction SilentlyContinue
$exits = [ordered]@{}
foreach ($name in @('red','green','analyze','build','full-test')) { $exits[$name] = [int](Get-Content -LiteralPath "$e\$name.exitcode" -Raw) }
$checks = [ordered]@{
  original_avd_unchanged=(@($avd | Where-Object { -not $_.match }).Count -eq 0 -and $extra.Count -eq 0)
  protected_paths_unchanged=(@($protected | Where-Object { -not $_.match }).Count -eq 0)
  original_gate_unchanged=((Hash "$root\docs\management\gates\D103-EXIT-20260904.json") -eq '90e2cfecdb393bacd4b4dbc88dd36b8206500a0f3a32359699dd42c8c8ec4ed0')
  local_properties_restored=((Hash "$root\mobile\android\local.properties") -eq (Hash "$e\local.properties.before"))
  owned_emulator_stopped=($devices -notmatch 'emulator-5556' -and $null -eq $process)
  p_mapping_absent=($mapping -notmatch '(?m)^P:')
  red_green_exit_codes=($exits.red -eq 1 -and $exits.green -eq 0)
  regression_exit_codes=($exits.analyze -eq 0 -and $exits.build -eq 0 -and $exits.'full-test' -eq 0)
  qa_apk_hash=((Hash "$e\pawmate-day103-fixed-qa.apk") -eq 'a0a8132c0b978b4f86c0a389ad825a69509c558188dde988b1e9cf609ca1ac82')
}
$result = [ordered]@{
  captured_at=(Get-Date).ToUniversalTime().ToString('o'); gate='BLOCKED'; scope='GPS deviation closure, not full Android acceptance'
  checks=$checks; command_exit_codes=$exits; original_avd_files=$avd; original_avd_extra_files=$extra; protected_files=$protected
  device_inventory=$devices; day104='NOT_STARTED'; day105='NOT_STARTED'
  residuals=@('TalkBack focus/action not proven','AER03 immediate grant; AER04 live-region; AER05/06 blank manual pending','AER08 actual unavailable network not run','Collector fatal retained; not a universal zero-fatal claim','PII and secret scan not certified; local-only evidence')
}
$result | ConvertTo-Json -Depth 12 | Set-Content -LiteralPath "$e\deviation-validation.json" -Encoding UTF8
$files = @(Get-ChildItem -LiteralPath $e -Recurse -File | Where-Object { $_.FullName -notlike "$e\avd-working\*" -and $_.Name -notin @('deviation-manifest.json','manifest-validation.json') } | ForEach-Object {
  [ordered]@{path=$_.FullName.Substring($e.Length+1).Replace('\','/'); bytes=$_.Length; sha256=(Hash $_.FullName)}
})
[ordered]@{captured_at=(Get-Date).ToUniversalTime().ToString('o'); files=$files; exclusions=@('avd-working: large local reproduction clone, not uploaded'); contains_test_data_only='NOT_CERTIFIED'; redaction_status='NOT_SCANNED_LOCAL_ONLY'} | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath "$e\deviation-manifest.json" -Encoding UTF8
$mismatches = @($files | Where-Object { $p=Join-Path $e $_.path; (Hash $p) -ne $_.sha256 -or (Get-Item -LiteralPath $p).Length -ne $_.bytes })
[ordered]@{checked=$files.Count; mismatches=$mismatches.Count; checked_at=(Get-Date).ToUniversalTime().ToString('o')} | ConvertTo-Json | Set-Content -LiteralPath "$e\manifest-validation.json" -Encoding UTF8
$checks | ConvertTo-Json
Write-Output "Artifacts=$($files.Count); hash mismatches=$($mismatches.Count)"
if ($checks.Values -contains $false -or $mismatches.Count -gt 0) { exit 1 }
