param([Parameter(Mandatory)][ValidatePattern('^closure-[0-9-]+-r3$')][string]$RunId)
$ErrorActionPreference='Stop'
$root=(Resolve-Path "$PSScriptRoot/../../..").Path
$out=Join-Path $root "output-evidence/ui-v033-v034-runtime/day-103/android-emulator/$RunId/native-build"
if(Test-Path $out){throw 'Preserve previous build'}
New-Item -ItemType Directory "$out/classes","$out/dex"|Out-Null
$jdk='D:/Java/jdk-17-portable/jdk-17.0.19+10/bin';$sdk='C:/Users/duongnx/AppData/Local/Android/Sdk';$bt="$sdk/build-tools/35.0.0"
function Run([string]$Name,[string]$Exe,[string[]]$Arguments){
 $start=(Get-Date).ToString('o');& $Exe @Arguments 1> "$out/$Name.stdout.log" 2> "$out/$Name.stderr.log";$code=$LASTEXITCODE
 @{command=@($Exe)+$Arguments;started_at=$start;finished_at=(Get-Date).ToString('o');exit_code=$code}|ConvertTo-Json -Depth 4|Set-Content "$out/$Name.command.json" -Encoding utf8
 if($code-ne 0){throw "$Name failed $code"}
}
Run javac "$jdk/javac.exe" @('-encoding','UTF-8','-cp',"$sdk/platforms/android-35/android.jar",'-d',"$out/classes","$PSScriptRoot/native-fixture/InputFixture.java")
Run d8 "$jdk/java.exe" @('-cp',"$bt/lib/d8.jar",'com.android.tools.r8.D8','--min-api','26','--lib',"$sdk/platforms/android-35/android.jar",'--output',"$out/dex","$out/classes/com/pawmate/qa/inputfixture/InputFixture.class")
Run package "$bt/aapt2.exe" @('link','-I',"$sdk/platforms/android-35/android.jar",'--manifest',"$PSScriptRoot/native-fixture/AndroidManifest.xml",'-o',"$out/unsigned.apk")
Run dex "$jdk/jar.exe" @('--update','--file',"$out/unsigned.apk",'-C',"$out/dex",'classes.dex')
Run align "$bt/zipalign.exe" @('-p','4',"$out/unsigned.apk","$out/aligned.apk")
Run sign "$jdk/java.exe" @('-jar',"$bt/lib/apksigner.jar",'sign','--ks','C:/Users/duongnx/.android/debug.keystore','--ks-pass','pass:android','--out',"$out/native-fixture.apk","$out/aligned.apk")
Run verify "$jdk/java.exe" @('-jar',"$bt/lib/apksigner.jar",'verify',"$out/native-fixture.apk")
Get-FileHash "$out/native-fixture.apk"|ConvertTo-Json|Set-Content "$out/hash.json" -Encoding utf8
