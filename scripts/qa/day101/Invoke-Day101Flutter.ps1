param([string]$Name, [string[]]$FlutterArgs)
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
$out = Join-Path $root 'output-evidence\ui-v033-v034-runtime\day-101\windows'
if (@((subst) | Where-Object { $_ -match '^P:' }).Count) { throw 'P: already in use.' }
subst P: 'D:\My Playground'
try {
  Push-Location 'P:\PawMate\mobile'
  $ErrorActionPreference = 'Continue'
  & 'P:\tools\flutter\bin\flutter.bat' @FlutterArgs 1> "$out\$Name.stdout.log" 2> "$out\$Name.stderr.log"
  $code = $LASTEXITCODE
  $ErrorActionPreference = 'Stop'
  Pop-Location
  [ordered]@{name=$Name;arguments=$FlutterArgs;exit_code=$code;finished_at=(Get-Date).ToString('o')} |
    ConvertTo-Json -Depth 4 | Set-Content "$out\$Name.result.json" -Encoding UTF8
  Get-Content "$out\$Name.stdout.log" -Tail 8
  if ($code -ne 0) { Get-Content "$out\$Name.stderr.log" -Tail 12 }
  Write-Output "EXIT=$code"
} finally { subst P: /D }
exit $code
