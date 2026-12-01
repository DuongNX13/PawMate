param(
  [Parameter(Position=0, Mandatory=$true)][string]$Name,
  [Parameter(Position=1, Mandatory=$true)][ValidateSet('flutter','backend')][string]$Lane,
  [Parameter(Position=2, ValueFromRemainingArguments=$true)][string[]]$Arguments
)
$ErrorActionPreference='Stop'
if($Lane-eq 'flutter'-and $Arguments.Count-ge 2-and $Arguments[0]-eq 'build'-and $Arguments[1]-eq 'apk'-and '--debug'-notin $Arguments){
 throw 'Day103 APK lane requires explicit --debug in -Arguments array; PowerShell common -Debug may consume a bare flag.'
}
$root=(Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
$out=Join-Path $root 'output-evidence\ui-v033-v034-runtime\day-103\windows'
$mapped=$false
$localPropertiesPath=$null
$localPropertiesBytes=$null
if($Lane -eq 'flutter') {
  if(Test-Path 'P:\'){throw 'P: already in use'}
  subst P: 'D:\My Playground'
  $mapped=$true
  $working='P:\PawMate\mobile'; $exe='P:\tools\flutter\bin\flutter.bat'
  if ($Arguments.Count -gt 0 -and $Arguments[0] -eq 'build') {
    $localPropertiesPath=Join-Path $root 'mobile\android\local.properties'
    $localPropertiesBytes=[IO.File]::ReadAllBytes($localPropertiesPath)
    $content=[IO.File]::ReadAllText($localPropertiesPath)
    $content=$content -replace 'flutter\.sdk=.*', 'flutter.sdk=P:\\tools\\flutter'
    [IO.File]::WriteAllText($localPropertiesPath,$content,[Text.UTF8Encoding]::new($false))
  }
} else {$working=Join-Path $root 'backend'; $exe='npm.cmd'}
try {
  Push-Location $working
  $started=(Get-Date).ToString('o')
  $ErrorActionPreference='Continue'
  & $exe @Arguments 1> "$out\$Name.stdout.log" 2> "$out\$Name.stderr.log"
  $code=$LASTEXITCODE
  $ErrorActionPreference='Stop'
  Pop-Location
  [ordered]@{name=$Name;lane=$Lane;arguments=$Arguments;working_directory=$working;started_at=$started;finished_at=(Get-Date).ToString('o');exit_code=$code} | ConvertTo-Json -Depth 4 | Set-Content "$out\$Name.result.json" -Encoding UTF8
  Get-Content "$out\$Name.stdout.log" -Tail 6
  Get-Content "$out\$Name.stderr.log" -Tail 8
} finally {
  if($null -ne $localPropertiesBytes){
    [IO.File]::WriteAllBytes($localPropertiesPath,$localPropertiesBytes)
    $restored=[IO.File]::ReadAllBytes($localPropertiesPath)
    if([Convert]::ToBase64String($restored) -ne [Convert]::ToBase64String($localPropertiesBytes)){
      throw 'Failed to restore mobile/android/local.properties exactly.'
    }
  }
  if($mapped){subst P: /D}
}
exit $code
