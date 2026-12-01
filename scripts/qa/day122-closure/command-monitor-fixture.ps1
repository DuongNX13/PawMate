param([ValidateSet('parent','leaf')][string]$Mode,[string]$Receipt,[switch]$RedirectChild)
$ErrorActionPreference='Stop'
if($Mode -eq 'leaf') {
 Write-Output 'LEAF_HOLDS_PIPE'
 Start-Sleep -Milliseconds 4000
 [IO.File]::WriteAllText("$Receipt.done",'natural exit')
 Write-Output 'LEAF_DONE'
 exit 0
}
$ps=(Get-Command powershell.exe -ErrorAction Stop).Source
$arguments=@('-NoProfile','-NonInteractive','-File',"`"$PSCommandPath`"",'-Mode','leaf','-Receipt',"`"$Receipt`"")
if($RedirectChild){
 $child=Start-Process -FilePath $ps -ArgumentList $arguments -PassThru -WindowStyle Hidden -RedirectStandardOutput "$Receipt.stdout" -RedirectStandardError "$Receipt.stderr"
}else{
 $child=Start-Process -FilePath $ps -ArgumentList $arguments -PassThru -NoNewWindow
}
$owner=Get-CimInstance Win32_Process -Filter "ProcessId=$($child.Id)"
[IO.File]::WriteAllText($Receipt,(@{pid=$child.Id;creation_date=$owner.CreationDate.ToUniversalTime().ToString('o');executable=$owner.ExecutablePath;command_line=$owner.CommandLine;redirected=[bool]$RedirectChild}|ConvertTo-Json))
Write-Output 'PARENT_EXIT_ZERO'
