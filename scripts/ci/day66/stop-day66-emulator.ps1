param(
  [string]$Root = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
)

$ErrorActionPreference = 'Stop'
$adb = 'C:\Users\duongnx\AppData\Local\Android\Sdk\platform-tools\adb.exe'
$runtimePath = Join-Path $Root 'output-evidence\day66\emulator-runtime.json'
$outputPath = Join-Path $Root 'output-evidence\day66\emulator-stop-result.json'
if (-not (Test-Path -LiteralPath $runtimePath)) {
  throw "Emulator runtime manifest is missing: $runtimePath"
}
$runtime = Get-Content -Raw -Encoding UTF8 $runtimePath | ConvertFrom-Json
$serial = [string]$runtime.serial
$emulatorPid = [int]$runtime.emulatorPid
$deviceLinesBefore = @(& $adb devices | Select-Object -Skip 1 | Where-Object { $_ -match "^$serial\s+" })
if ($deviceLinesBefore.Count -gt 0) {
  & $adb -s $serial emu kill | Out-Null
}
Start-Sleep -Seconds 2
$deviceLinesAfter = @(& $adb devices | Select-Object -Skip 1 | Where-Object { $_ -match "^$serial\s+" })
$process = Get-Process -Id $emulatorPid -ErrorAction SilentlyContinue
$result = [ordered]@{
  status = if ($deviceLinesAfter.Count -eq 0 -and $null -eq $process) { 'PASS' } else { 'FAIL' }
  stoppedAt = (Get-Date).ToString('o')
  serial = $serial
  emulatorPid = $emulatorPid
  devicePresentAfterStop = $deviceLinesAfter.Count -gt 0
  emulatorProcessPresentAfterStop = $null -ne $process
}
$result | ConvertTo-Json -Depth 4 | Set-Content -LiteralPath $outputPath -Encoding UTF8
$result | ConvertTo-Json -Depth 4
if ($result.status -ne 'PASS') {
  throw 'Emulator did not stop cleanly.'
}
