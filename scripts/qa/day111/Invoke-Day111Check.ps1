param(
    [Parameter(Mandatory)][string]$Name,
    [Parameter(Mandatory)][string]$WorkingDirectory,
    [Parameter(Mandatory)][string]$Executable,
    [string[]]$CommandArgs = @(),
    [string]$EvidenceRoot = 'D:\My Playground\PawMate\output-evidence\ui-v033-v034-runtime\day-111\run-20260918-0943'
)
$ErrorActionPreference = 'Stop'
New-Item -ItemType Directory -Path $EvidenceRoot -Force | Out-Null
$started = (Get-Date).ToString('o')
$stdout = Join-Path $EvidenceRoot "$Name.stdout.log"
$stderr = Join-Path $EvidenceRoot "$Name.stderr.log"
Push-Location -LiteralPath $WorkingDirectory
try {
    & $Executable @CommandArgs 1> $stdout 2> $stderr
    $code = $LASTEXITCODE
    if ($null -eq $code) { $code = 1 }
} finally { Pop-Location }
$record = [ordered]@{
    name = $Name; command = @($Executable) + $CommandArgs
    working_directory = $WorkingDirectory; started_at = $started
    finished_at = (Get-Date).ToString('o'); exit_code = $code
    stdout = $stdout; stderr = $stderr
}
[IO.File]::WriteAllText((Join-Path $EvidenceRoot "$Name.result.json"), ($record | ConvertTo-Json -Depth 5), [Text.UTF8Encoding]::new($false))
$record | ConvertTo-Json -Depth 5
Get-Content -LiteralPath $stdout -Tail 14 -Encoding UTF8
if ($code -ne 0) { Get-Content -LiteralPath $stderr -Tail 25 -Encoding UTF8 }
exit $code
