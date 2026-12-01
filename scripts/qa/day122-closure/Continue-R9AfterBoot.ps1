$ErrorActionPreference='Stop'
$repo='D:/My Playground/PawMate'
$out="$repo/output-evidence/ui-v033-v034-runtime/day-122/closure-20261021-r9"
function Save($name,$obj){
 if(Test-Path -LiteralPath "$out/$name.json"){throw 'No repeated continuation'}
 [IO.File]::WriteAllText("$out/$name.json",($obj|ConvertTo-Json -Depth 12),[Text.UTF8Encoding]::new($false))
}
$start=Get-Content -LiteralPath "$out/native-envelope-c1-started.json" -Raw|ConvertFrom-Json
$owner=Get-CimInstance Win32_Process -Filter "ProcessId=$($start.pid)"
if(-not $owner -or $owner.Name -ne 'powershell.exe' -or $owner.CommandLine -notlike '*Invoke-R9Canary.ps1*ResumeAfterPreparationMonitorDefect*'){throw 'Wrong coordinator; no termination'}
if([Math]::Abs(($owner.CreationDate.ToUniversalTime()-[DateTime]::Parse($start.at).ToUniversalTime()).TotalSeconds) -gt 2){throw 'Coordinator identity drift'}
$adb='C:/Users/duongnx/AppData/Local/Android/Sdk/platform-tools/adb.exe'
$boot=&$adb -s emulator-5556 shell getprop sys.boot_completed
if($LASTEXITCODE -ne 0 -or "$boot".Trim() -ne '1'){throw 'Existing device not booted'}
if(Test-Path -LiteralPath "$out/setup.json"){throw 'Setup already dispatched'}
Save 'coordinator-pipe-stall' @{at=(Get-Date).ToUniversalTime().ToString('o');pid=$owner.ProcessId;created=$owner.CreationDate.ToUniversalTime().ToString('o');command=$owner.CommandLine;child_processes=@(Get-CimInstance Win32_Process -Filter "ParentProcessId=$($owner.ProcessId)"|Select-Object ProcessId,Name);boot_completed=$boot;cause='Coordinator still waiting for stdout EOF after boot command process exited; inherited pipe handles suspected';classification='TEST_DEFECT';boot_command_exit='UNKNOWN';action='Stop only coordinator, retain existing owned emulator; no tree termination or new build/boot'}
$current=Get-CimInstance Win32_Process -Filter "ProcessId=$($owner.ProcessId)"
if(-not $current -or $current.CreationDate -ne $owner.CreationDate -or $current.CommandLine -ne $owner.CommandLine){throw 'PID reused; no termination'}
Stop-Process -Id $owner.ProcessId -ErrorAction Stop
function Run($name,$exe,[string[]]$a){
 if(Test-Path -LiteralPath "$out/$name-command.json"){throw 'Command already executed'}
 $at=(Get-Date).ToUniversalTime().ToString('o')
 $old=$ErrorActionPreference;$ErrorActionPreference='Continue'
 try {&$exe @a 1>"$out/$name-command.stdout.log" 2>"$out/$name-command.stderr.log";$code=$LASTEXITCODE}
 finally {$ErrorActionPreference=$old}
 Save "$name-command" @{started_at=$at;finished_at=(Get-Date).ToUniversalTime().ToString('o');exit_code=$code;executable=$exe;args=$a}
 Write-Output "$name exit=$code"
 if($code -ne 0){throw "$name failed; no retry"}
}
$failure=$null;$cleanupFailure=$null
$env:D122_NATIVE_TRANCHE='r9'
try {
 Run 'setup' 'powershell.exe' @('-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File',"$repo/scripts/qa/day122-closure/DeviceCanary.ps1",'-Phase','Setup','-EvidenceRoot',$out)
 Run 'journey' 'node.exe' @("$repo/scripts/qa/day122-closure/native-journey.mjs",'TB-HOME-PET','360','800')
}catch{$failure=$_.Exception.Message;Write-Output "Primary failure: $failure"}
finally {
 try {Run 'restore-stop' 'powershell.exe' @('-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File',"$repo/scripts/qa/day122-closure/DeviceCanary.ps1",'-Phase','RestoreStop','-EvidenceRoot',$out)}
 catch{$cleanupFailure=$_.Exception.Message;Write-Output "Cleanup failure: $cleanupFailure"}
 Save 'after-boot-continuation-result' @{at=(Get-Date).ToUniversalTime().ToString('o');failure=$failure;cleanup_failure=$cleanupFailure;new_builds=0;new_boots=0;acceptance='BLOCKED';day123='NOT_STARTED'}
}
if($failure -or $cleanupFailure){exit 1}
