param([Parameter(Mandatory)][string]$RunId)
$ErrorActionPreference='Stop'
if($RunId -notmatch '^closure-[0-9-]+-r3$'){throw 'Invalid run'}
$root=(Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path
$out=Join-Path $root "output-evidence/ui-v033-v034-runtime/day-103/android-emulator/$RunId/collector-build"
if(Test-Path $out){throw 'Preserve build evidence'}
New-Item -ItemType Directory -Path "$out/classes","$out/dex"|Out-Null
$jdk='D:/Java/jdk-17-portable/jdk-17.0.19+10/bin'
$sdk='C:/Users/duongnx/AppData/Local/Android/Sdk'
function Native([string]$Name,[string]$Exe,[string[]]$Arguments,[int]$Expected=0){
 $start=(Get-Date).ToString('o');& $Exe @Arguments 1> "$out/$Name.stdout.log" 2> "$out/$Name.stderr.log";$code=$LASTEXITCODE
 [ordered]@{command=@($Exe)+$Arguments;started_at=$start;finished_at=(Get-Date).ToString('o');exit_code=$code;expected_exit=$Expected}|ConvertTo-Json -Depth 5|Set-Content "$out/$Name.result.json" -Encoding utf8
 if($code-ne $Expected){throw "$Name exit $code, expected $Expected"}
}
Native 'javac' "$jdk/javac.exe" @('-encoding','UTF-8','-cp',"$sdk/platforms/android-35/android.jar",'-d',"$out/classes","$PSScriptRoot/Day103RootReadiness.java","$PSScriptRoot/Day103RootReadinessTest.java","$PSScriptRoot/Day103Cleanup.java","$PSScriptRoot/Day103CleanupTest.java","$PSScriptRoot/Day103SnapshotFile.java","$PSScriptRoot/Day103SnapshotFileTest.java","$PSScriptRoot/Day103AccessibilityDump.java")
Native 'red-single-read' "$jdk/java.exe" @('-cp',"$out/classes",'Day103RootReadinessTest','legacy-single-read') 1
Native 'green-readiness' "$jdk/java.exe" @('-cp',"$out/classes",'Day103RootReadinessTest')
Native 'red-cleanup-single-try' "$jdk/java.exe" @('-cp',"$out/classes",'Day103CleanupTest','legacy-single-try') 1
Native 'green-cleanup' "$jdk/java.exe" @('-cp',"$out/classes",'Day103CleanupTest')
Native 'red-partial-snapshot' "$jdk/java.exe" @('-cp',"$out/classes",'Day103SnapshotFileTest','legacy-direct-write') 1
Native 'green-atomic-snapshot' "$jdk/java.exe" @('-cp',"$out/classes",'Day103SnapshotFileTest')
$classes=@(Get-ChildItem "$out/classes" -Filter '*.class'|Where-Object Name -NotMatch 'Test'|ForEach-Object FullName)
Native 'd8' "$jdk/java.exe" (@('-cp',"$sdk/build-tools/35.0.0/lib/d8.jar",'com.android.tools.r8.D8','--min-api','26','--lib',"$sdk/platforms/android-35/android.jar",'--output',"$out/dex")+$classes)
Native 'jar' "$jdk/jar.exe" @('--create','--file',"$out/collector.jar",'-C',"$out/dex",'classes.dex')
Get-FileHash "$out/collector.jar"|Select-Object Path,Hash|ConvertTo-Json|Set-Content "$out/hash.json" -Encoding utf8
Write-Output "COLLECTOR_BUILD_PASS $out"
