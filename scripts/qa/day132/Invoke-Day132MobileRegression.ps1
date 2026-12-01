param(
  [string]$EvidenceRoot = 'D:\My Playground\PawMate\output-evidence\security\day-132\local-regression-20260925'
)

$ErrorActionPreference = 'Stop'
$workspace = 'D:\My Playground'
$alias = Get-Item -LiteralPath 'D:\mp' -ErrorAction Stop
$flutterAlias = Get-Item -LiteralPath 'D:\flutter' -ErrorAction Stop
if ($alias.LinkType -ne 'Junction' -or @($alias.Target).Count -ne 1 -or @($alias.Target)[0] -ne $workspace) {
  throw 'D:\mp is not the expected existing workspace junction.'
}
if ($flutterAlias.LinkType -ne 'Junction' -or @($flutterAlias.Target).Count -ne 1 -or @($flutterAlias.Target)[0] -ne "$workspace\tools\flutter") {
  throw 'D:\flutter is not the expected existing Flutter junction.'
}

$flutter = 'D:\flutter\bin\flutter.bat'
$mobile = 'D:\mp\PawMate\mobile'
if (-not (Test-Path -LiteralPath $flutter -PathType Leaf) -or -not (Test-Path -LiteralPath $mobile -PathType Container)) {
  throw 'Flutter launcher or mobile workspace is missing.'
}
New-Item -ItemType Directory -Path $EvidenceRoot -Force | Out-Null
$results = @()
Push-Location $mobile
try {
  foreach ($case in @(
    @{ name = 'adoption-analyze'; arguments = @('analyze', '--no-pub', 'lib/features/adoption/data/adoption_request_chat_api.dart', 'lib/features/adoption/presentation/shelter_chat_screen.dart') },
    @{ name = 'adoption-tests'; arguments = @('test', '--no-pub', 'test/features/adoption') }
  )) {
    $started = (Get-Date).ToUniversalTime().ToString('o')
    $stdout = Join-Path $EvidenceRoot "$($case.name).stdout.log"
    $stderr = Join-Path $EvidenceRoot "$($case.name).stderr.log"
    & $flutter @($case.arguments) 1> $stdout 2> $stderr
    $code = $LASTEXITCODE
    $results += [ordered]@{
      name = $case.name
      command = "D:/flutter/bin/flutter.bat $($case.arguments -join ' ')"
      cwd = 'D:/mp/PawMate/mobile'
      startedAt = $started
      endedAt = (Get-Date).ToUniversalTime().ToString('o')
      exitCode = $code
      stdout = [IO.Path]::GetFileName($stdout)
      stderr = [IO.Path]::GetFileName($stderr)
    }
    if ($code -ne 0) { break }
  }
} finally {
  Pop-Location
}
$aliasAfter = Get-Item -LiteralPath 'D:\mp' -ErrorAction Stop
$flutterAliasAfter = Get-Item -LiteralPath 'D:\flutter' -ErrorAction Stop
$aliasesUnchanged = $aliasAfter.LinkType -eq 'Junction' -and @($aliasAfter.Target)[0] -eq $workspace -and
  $flutterAliasAfter.LinkType -eq 'Junction' -and @($flutterAliasAfter.Target)[0] -eq "$workspace\tools\flutter"
$result = [ordered]@{
  verdict = if ($results.Count -eq 2 -and @($results | Where-Object { $_.exitCode -ne 0 }).Count -eq 0) { 'PASS' } else { 'FAIL' }
  pathAliasesPreExistingAndUnchanged = $aliasesUnchanged
  results = $results
}
$result | ConvertTo-Json -Depth 6 | Set-Content -LiteralPath (Join-Path $EvidenceRoot 'mobile-regression.json') -Encoding utf8
$result | ConvertTo-Json -Depth 6
if ($result.verdict -ne 'PASS' -or -not $aliasesUnchanged) { exit 1 }
