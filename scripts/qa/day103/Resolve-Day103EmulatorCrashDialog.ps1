param([Parameter(Mandatory)][string]$RunId)
$ErrorActionPreference='Stop'
$root=(Resolve-Path "$PSScriptRoot/../../..").Path
$run=Join-Path $root "output-evidence/ui-v033-v034-runtime/day-103/android-emulator/$RunId"
$owner=Get-Content (Join-Path $run 'device-owner.json') -Raw|ConvertFrom-Json -DateKind String
$process=Get-CimInstance Win32_Process -Filter "ProcessId=$($owner.pid)"
if(-not$process-or$process.CreationDate.ToString('o')-ne$owner.process_start_time-or$process.CommandLine-ne$owner.command_line){throw 'Owner process identity mismatch'}
$qemu=@(Get-CimInstance Win32_Process|Where-Object {$_.ParentProcessId-eq$owner.pid-and$_.Name-eq'qemu-system-x86_64.exe'})
if($qemu.Count-ne 1){throw 'Expected exactly one owned qemu child'}
Add-Type -AssemblyName UIAutomationClient
$cond=[Windows.Automation.PropertyCondition]::new([Windows.Automation.AutomationElement]::ProcessIdProperty,[int]$qemu[0].ProcessId)
$windows=[Windows.Automation.AutomationElement]::RootElement.FindAll([Windows.Automation.TreeScope]::Children,$cond)
$dialog=@($windows|Where-Object {$_.Current.Name-eq'Android Emulator'})
if($dialog.Count-ne 1){throw 'Expected exactly one Android Emulator crash dialog'}
$all=$dialog[0].FindAll([Windows.Automation.TreeScope]::Descendants,[Windows.Automation.Condition]::TrueCondition)
$message=@($all|Where-Object {$_.Current.ControlType-eq[Windows.Automation.ControlType]::Text-and$_.Current.Name-like'Android Emulator closed unexpectedly*'})
$button=@($all|Where-Object {$_.Current.ControlType-eq[Windows.Automation.ControlType]::Button-and$_.Current.Name-eq"Don't send"})
if($message.Count-ne 1-or$button.Count-ne 1-or-not$button[0].Current.IsEnabled){throw 'Crash dialog contract mismatch'}
$before=[ordered]@{run_id=$RunId;owner_pid=$owner.pid;qemu_pid=$qemu[0].ProcessId;window=$dialog[0].Current.Name;message=$message[0].Current.Name;action="Don't send";upload_authorized=$false;captured_at=(Get-Date).ToString('o')}
$before|ConvertTo-Json|Set-Content (Join-Path $run 'crash-dialog-before.json') -Encoding utf8
$invoke=$button[0].GetCurrentPattern([Windows.Automation.InvokePattern]::Pattern)
$invoke.Invoke()
$clock=[Diagnostics.Stopwatch]::StartNew();do{Start-Sleep -Milliseconds 100;$remaining=[Windows.Automation.AutomationElement]::RootElement.FindAll([Windows.Automation.TreeScope]::Children,$cond)}while($remaining.Count-and$clock.Elapsed.TotalSeconds-lt 5)
$after=[ordered]@{run_id=$RunId;invoked=$true;dialog_closed=($remaining.Count-eq 0);report_sent=$false;finished_at=(Get-Date).ToString('o')}
$after.status=if($after.dialog_closed){'PASS'}else{'FAIL'}
$after|ConvertTo-Json|Set-Content (Join-Path $run 'crash-dialog-resolution.json') -Encoding utf8
if($after.status-ne'PASS'){throw 'Crash dialog did not close'}
'CRASH_DIALOG_DISMISSED_WITHOUT_UPLOAD'
