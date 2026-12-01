param(
  [string]$Root = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path,
  [string]$Serial = 'emulator-5554'
)

$ErrorActionPreference = 'Stop'
$adb = 'C:\Users\duongnx\AppData\Local\Android\Sdk\platform-tools\adb.exe'
$output = Join-Path $Root 'output-evidence\day66'
$rawPath = Join-Path $output 'emulator-api-health.raw.txt'
$resultPath = Join-Path $output 'emulator-api-health-result.json'
$request = "printf 'GET /health HTTP/1.1\r\nHost: 10.0.2.2\r\nConnection: close\r\n\r\n' | nc -w 5 10.0.2.2 3000"

$response = & $adb -s $Serial shell $request 2>&1
$exitCode = $LASTEXITCODE
$response | Set-Content -LiteralPath $rawPath -Encoding UTF8
$text = $response -join "`n"
$passed =
  $exitCode -eq 0 -and
  $text -match 'HTTP/1\.1 200 OK' -and
  $text -match '"status"\s*:\s*"ok"'
$result = [ordered]@{
  status = if ($passed) { 'PASS' } else { 'FAIL' }
  capturedAt = (Get-Date).ToString('o')
  serial = $Serial
  target = 'http://10.0.2.2:3000/health'
  transport = 'Android toybox nc raw HTTP/1.1'
  exitCode = $exitCode
  responseHasHttp200 = $text -match 'HTTP/1\.1 200 OK'
  responseHasStatusOk = $text -match '"status"\s*:\s*"ok"'
}
$result | ConvertTo-Json -Depth 4 | Set-Content -LiteralPath $resultPath -Encoding UTF8
$result | ConvertTo-Json -Depth 4

if (-not $passed) {
  throw "Emulator API connectivity probe failed: $text"
}
