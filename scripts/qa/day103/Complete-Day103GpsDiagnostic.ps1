$ErrorActionPreference='Stop'
$root=(Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path
$e=Join-Path $root 'output-evidence/ui-v033-v034-runtime/day-103/android-emulator/gps-diagnostic-20260907'
$results=@(Get-Content (Join-Path $e 'Probe-logcat.txt') | ForEach-Object {
  if($_ -match 'D103_PROBE_RESULT (.+)$') { $Matches[1] | ConvertFrom-Json }
})
if($results.Count -ne 4){throw 'Expected exactly four real probe results.'}
if($results[0].outcome -ne 'ERROR'){throw 'Cold-start oracle differs; review before finalization.'}
foreach($r in $results | Select-Object -Skip 1) {
  if($r.outcome -ne 'POSITION' -or [math]::Abs($r.latitude-10.7769) -gt 0.001 -or [math]::Abs($r.longitude-106.7009) -gt 0.001){throw 'Position oracle mismatch.'}
}
$devices=(& 'C:\Users\duongnx\AppData\Local\Android\Sdk\platform-tools\adb.exe' devices)-join "`n"
if($devices -match 'emulator-5556'){throw 'Owned emulator still present.'}
if(Get-Process -Id 43652,46548 -ErrorAction SilentlyContinue){throw 'Owned launcher still present.'}
if(((& cmd /c subst)-join "`n") -match 'P:'){throw 'P alias still present.'}
$baseline=Get-Content (Join-Path $e 'baseline-hashes.json') -Raw | ConvertFrom-Json
$hashes=@($baseline | ForEach-Object { [ordered]@{path=$_.Path;before=$_.Hash;after=(Get-FileHash -LiteralPath $_.Path).Hash;match=($_.Hash -eq (Get-FileHash -LiteralPath $_.Path).Hash)} })
$sourceMismatch=@($hashes | Where-Object {$_.path -notmatch 'qcow2$' -and -not $_.match})
if($sourceMismatch.Count){throw 'Protected baseline changed.'}
$protected=Get-Content (Join-Path $root 'output-evidence/ui-v033-v034-runtime/day-103/windows/protected-before.json') -Raw | ConvertFrom-Json
$protectedMismatch=@($protected | Where-Object {(Get-FileHash -LiteralPath $_.Path).Hash -ne $_.Hash})
if($protectedMismatch.Count){throw 'Day103 protected source changed.'}
$fatal=@(Select-String -Path (Join-Path $e 'Probe-logcat.txt') -Pattern 'FATAL EXCEPTION|ANR in|E/flutter|PlatformException')
$validation=[ordered]@{
  gate_id='D103-ANDROID-REVALIDATION-20260904';decision='BLOCKED';diagnostic='COMPLETE';aer02='PRODUCT_DEFECT'
  generated_at=(Get-Date).ToString('o');serial='emulator-5556';api=35;results=$results
  protected_mismatch=$protectedMismatch.Count;hashes=$hashes;fatal_matches=$fatal.Count
  diagnostic_apk_sha256=(Get-FileHash (Join-Path $e 'diagnostic.apk')).Hash.ToLowerInvariant()
  installed_diagnostic_hash_verified=$true;emulator_stopped=$true;p_alias_absent=$true
  avd_byte_identical_rollback=$false;avd_note='Raw qcow2 hash changed. Reboot package path/version/install timestamps equal pre-install capture; diagnostic APK not persisted. No complete app-data equality proof.'
  day104='NOT_STARTED';day105='NOT_STARTED';approval_needed='Day103-deviation production Android accuracy change'
  permission_talkback_matrix='NOT_RUN';redaction_status='LOCAL_ONLY_NOT_CERTIFIED_FOR_UPLOAD'
}
$validation | ConvertTo-Json -Depth 10 | Out-File (Join-Path $e 'diagnostic-validation.json') -Encoding utf8
$files=@(Get-ChildItem $e -File | Where-Object {$_.Name -notin @('diagnostic-manifest.json','manifest-check.json')} | ForEach-Object { [ordered]@{path=$_.Name;bytes=$_.Length;sha256=(Get-FileHash $_.FullName).Hash} })
@{generated_at=(Get-Date).ToString('o');artifacts=$files} | ConvertTo-Json -Depth 5 | Out-File (Join-Path $e 'diagnostic-manifest.json') -Encoding utf8
$bad=@($files | Where-Object { $p=Join-Path $e $_.path; (Get-FileHash $p).Hash -ne $_.sha256 -or (Get-Item $p).Length -ne $_.bytes })
@{checked=$files.Count;mismatches=$bad.Count;meaning='Artifact integrity only, not product PASS'} | ConvertTo-Json | Out-File (Join-Path $e 'manifest-check.json') -Encoding utf8
if($bad.Count){throw 'Artifact manifest validation failed.'}
"DIAGNOSTIC_COMPLETE; GATE_BLOCKED; artifacts=$($files.Count); hash_mismatch=0; protected=$($protected.Count); product_delta=0"
