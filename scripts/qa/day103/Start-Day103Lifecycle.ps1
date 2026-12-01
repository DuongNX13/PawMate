param([switch]$ResumeSnapshot)
$ErrorActionPreference='Stop'
$root=(Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path
$run='lifecycle-20260907-r1'
$e=Join-Path $root "output-evidence/ui-v033-v034-runtime/day-103/android-emulator/$run"
if((Test-Path $e) -and -not $ResumeSnapshot){throw 'Run exists; preserve baseline'}
if(-not $ResumeSnapshot){
New-Item -ItemType Directory -Path "$e/before" | Out-Null
$paths=@('mobile/lib/features/rescue/data/rescue_location_service.dart','mobile/lib/features/rescue/presentation/rescue_location_picker_sheet.dart','mobile/pubspec.lock','mobile/android/local.properties','docs/management/gates/D103-EXIT-20260904.json')
$baseline=@(foreach($p in $paths){$f=Join-Path $root $p;Copy-Item -LiteralPath $f -Destination (Join-Path "$e/before" ($p.Replace('/','__')));[ordered]@{path=$p;hash=(Get-FileHash -LiteralPath $f).Hash}})
$baseline | ConvertTo-Json | Set-Content "$e/baseline.json" -Encoding utf8
git -C $root rev-parse HEAD | Set-Content "$e/head.txt" -Encoding utf8
git -C $root status --porcelain=v1 | Set-Content "$e/dirty-status.txt" -Encoding utf8
}
$dirty=@(git -C $root ls-files --modified --others --exclude-standard -- mobile/lib mobile/test mobile/integration_test mobile/android/app mobile/pubspec.yaml mobile/pubspec.lock scripts/qa/day103 docs/management docs/qa/day103 | Sort-Object -Unique | ForEach-Object { $f=Join-Path $root $_; if(Test-Path -LiteralPath $f -PathType Leaf){[ordered]@{path=$_;bytes=(Get-Item -LiteralPath $f).Length;sha256=(Get-FileHash -LiteralPath $f).Hash}} })
$dirty | ConvertTo-Json | Set-Content "$e/dirty-hashes.json" -Encoding utf8
& 'C:\Users\duongnx\AppData\Local\Android\Sdk\platform-tools\adb.exe' devices -l | Set-Content "$e/devices-before.txt" -Encoding utf8
if((Get-Content "$e/devices-before.txt" -Raw) -match 'emulator-5556'){throw 'Serial occupied'}
& flutter --version 1> "$e/flutter-version.txt" 2> "$e/flutter-version.stderr.txt"
if($LASTEXITCODE -ne 0){throw 'Flutter version failed'}
& 'C:\Users\duongnx\AppData\Local\Android\Sdk\platform-tools\adb.exe' version | Set-Content "$e/adb-version.txt"
& 'C:\Users\duongnx\AppData\Local\Android\Sdk\emulator\emulator.exe' -version 1> "$e/emulator-version.txt" 2> "$e/emulator-version.stderr.txt"
& "$env:JAVA_HOME\bin\java.exe" -version 1> "$e/java-version.txt" 2> "$e/java-version.stderr.txt"
Write-Output $e
