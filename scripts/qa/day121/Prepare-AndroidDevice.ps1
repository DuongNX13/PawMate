param(
  [Parameter(Mandatory=$true)][ValidatePattern('^[A-Za-z0-9._:-]+$')][string]$Serial,
  [Parameter(Mandatory=$true)][string]$Adb,
  [Parameter(Mandatory=$true)][string]$OutputDirectory,
  [switch]$Collect
)
$ErrorActionPreference='Stop'
# Day121 prepares this collector only. Default invocation is a dry plan.
# No install/start/permission/settings/network/emulator/server mutation.
$commands=@(
  @('get-state'),
  @('shell','getprop','ro.build.version.sdk'),
  @('shell','wm','size'),
  @('shell','wm','density'),
  @('shell','settings','get','system','font_scale'),
  @('shell','dumpsys','package','com.pawmate.pawmate_mobile')
)
if (-not $Collect) {
  [ordered]@{mode='PREP_ONLY_NOT_NATIVE_ACCEPTANCE';serial=$Serial;commands=$commands;mutations=0}|ConvertTo-Json -Depth 8
  exit 0
}
if (-not (Test-Path -LiteralPath $Adb -PathType Leaf)) {throw 'Exact adb executable required'}
$target=[IO.Path]::GetFullPath($OutputDirectory)
$evidenceRoot=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../../../output-evidence'))+[IO.Path]::DirectorySeparatorChar
if (-not $target.StartsWith($evidenceRoot,[StringComparison]::OrdinalIgnoreCase)) {throw 'Evidence directory must remain under PawMate/output-evidence'}
if (Test-Path -LiteralPath $target) {throw 'Fresh evidence directory required'}
New-Item -ItemType Directory -Path $target | Out-Null
$receipts=@()
for ($i=0;$i -lt $commands.Count;$i++) {
  $args=@('-s',$Serial)+$commands[$i]
  $start=Get-Date
  $p=Start-Process -FilePath $Adb -ArgumentList $args -PassThru -WindowStyle Hidden -RedirectStandardOutput (Join-Path $target "$i.stdout.log") -RedirectStandardError (Join-Path $target "$i.stderr.log")
  $owned=[ordered]@{pid=$p.Id;started_at=$p.StartTime.ToUniversalTime().ToString('o');executable=$Adb;arguments=$args;serial=$Serial}
  if (-not $p.WaitForExit(10000)) {
    # Kill only the exact client just started; never adb server/emulator.
    if (-not $p.HasExited -and $p.StartTime.ToUniversalTime().ToString('o') -eq $owned.started_at) {$p.Kill()}
    throw "Read-only command timeout: $i"
  }
  $p.Refresh()
  $receipts += [ordered]@{command=$owned;exit_code=$p.ExitCode;at=$start.ToUniversalTime().ToString('o')}
  [IO.File]::WriteAllText((Join-Path $target 'receipts.json'),($receipts|ConvertTo-Json -Depth 8),[Text.UTF8Encoding]::new($false))
  if ($p.ExitCode -ne 0) {throw "Device preflight failed at command $i"}
}
Write-Output 'READ_ONLY_PREFLIGHT_COLLECTED_NOT_NATIVE_ACCEPTANCE'
