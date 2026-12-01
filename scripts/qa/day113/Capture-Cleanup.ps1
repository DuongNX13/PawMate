param([Parameter(Mandatory)][string]$EvidenceRoot)
$ErrorActionPreference = 'Stop'
$absolute = (Resolve-Path -LiteralPath $EvidenceRoot).Path
if ($absolute -ne 'D:\My Playground\PawMate\output-evidence\ui-v033-v034-runtime\day-113\run-20261013-105020-r2') { throw 'Unexpected evidence target' }
$started = Get-Date
$processes = @(Get-CimInstance Win32_Process)
$writers = @($processes | Where-Object { $_.ProcessId -ne $PID -and $_.CommandLine -and $_.CommandLine.Contains($absolute) })
$systems = @($processes | Where-Object { $_.Name -in @('qemu-system-x86_64.exe','postgres.exe','redis-server.exe') })
$aliases = @('D:\mp','D:\flutter') | ForEach-Object { $a=Get-Item -LiteralPath $_; @{path=$a.FullName;type=$a.LinkType;target=@($a.Target)} }
if ($aliases[0].type -ne 'Junction' -or $aliases[0].target[0] -ne 'D:\My Playground') { throw 'Workspace alias drift' }
if ($aliases[1].type -ne 'Junction' -or $aliases[1].target[0] -ne 'D:\My Playground\tools\flutter') { throw 'Flutter alias drift' }
$receipt = [ordered]@{
  captured_at=$started.ToString('o'); matching_run_writers=$writers.Count
  owned_emulators_started=0; owned_databases_started=0; external_writes=0
  basis='Day113 only executes widget/Jest/static/audit checks; no emulator/database/cloud fixtures started. Zero owned resources require deletion.'
  observed_system_processes=@($systems | Select-Object Name,ProcessId,CreationDate)
  preexisting_aliases_unchanged=$aliases; process_stop_actions=0; filesystem_delete_actions=0
}
if ($writers.Count -gt 0) { throw 'Run writer still active; do not freeze evidence' }
$json=$receipt | ConvertTo-Json -Depth 7
[IO.File]::WriteAllText((Join-Path $absolute 'cleanup-observation.json'),$json,[Text.UTF8Encoding]::new($false))
$json
