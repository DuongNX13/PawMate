# One read-only diagnostic boot. Never installs, clears, grants, or writes Android settings.
$ErrorActionPreference='Stop'
. "$PSScriptRoot/DeviceBootstrap.ps1"
. "$PSScriptRoot/PermissionHost.ps1"
$repo=(Resolve-Path -LiteralPath "$PSScriptRoot/../../..").Path
$base="$repo/output-evidence/ui-v033-v034-runtime/day-122"
$out="$base/diagnostic-20261110-r30-permission-baseline"
$prior=Read-Day122PermissionJson "$base/closure-20261110-r29/contract.json"
$stop=Read-Day122PermissionJson "$base/closure-20261110-r29/owned-stop.json"
$adb='C:/Users/duongnx/AppData/Local/Android/Sdk/platform-tools/adb.exe'
$emu='C:/Users/duongnx/AppData/Local/Android/Sdk/emulator/emulator.exe'
$serial='emulator-5556'
$package='com.pawmate.pawmate_mobile'
$avd=$prior.avd.path
function Save($n,$v){ Write-Day122PermissionJson "$out/$n.json" $v }
function ReadDevice([string]$Command){ (Invoke-Day122BootstrapAdb $adb "-s $serial shell $Command").Trim() }
if($stop.decision -cne 'PASS' -or (Get-Day122ConfigHash $avd) -cne $prior.avd.sha256 -or
    [DateTimeOffset]::UtcNow -ge ([DateTimeOffset]$prior.deadline).AddMinutes(-15) -or (Test-Path -LiteralPath $out)) { throw 'Read-only diagnostic not admitted' }
$devices=Invoke-Day122BootstrapAdb $adb 'devices -l'
if($devices -match '(?m)^emulator-5556\s' -or (Get-NetTCPConnection -LocalPort 5556,5557,8554 -ErrorAction SilentlyContinue | Where-Object {$_.State -in @('Listen','Established')})){throw 'Target occupied'}
$null=New-Item -ItemType Directory -Path $out
$plan=@{executable=[IO.Path]::GetFullPath($emu);args=@('-avd','PawMate_API_35','-port','5556','-read-only','-no-snapshot-load','-no-snapshot-save','-gpu','swiftshader_indirect','-no-audio','-no-window');
    config=$avd;config_hash=$prior.avd.sha256;serial=$serial;parent_pid=$PID;at=[DateTimeOffset]::UtcNow.ToString('o')}
Save 'bootstrap-intent' $plan
Save 'contract' @{scope='READ_ONLY_BASELINE_DIAGNOSTIC';max_boots=1;max_app_entries=0;max_settings_writes=0;
    deadline=$prior.deadline;case_id='D122-PERM-02';script_hash=(Get-Day122ConfigHash $PSCommandPath);first_failure=(Get-Day122ConfigHash "$base/closure-20261110-r29/first-failure.json")}
$owner=$null;$process=$null;$errorRecord=$null;$cleanup=$null
try {
    $process=Start-Process -FilePath $plan.executable -ArgumentList $plan.args -WindowStyle Hidden -PassThru -RedirectStandardOutput "$out/emulator.stdout.log" -RedirectStandardError "$out/emulator.stderr.log"
    $owner=Get-Day122BootstrapIdentity $process $plan
    Save 'owner' $owner
    Assert-Day122PermissionReceipt $owner (Read-Day122PermissionJson "$out/owner.json")
    $sw=[Diagnostics.Stopwatch]::StartNew()
    $ready=$false
    do {
        $listing=Invoke-Day122BootstrapAdb $adb 'devices -l'
        if($listing -match '(?m)^emulator-5556\s+device\s' -and (ReadDevice 'getprop sys.boot_completed') -ceq '1'){$ready=$true;break}
        Start-Sleep -Milliseconds 500
    } while($sw.Elapsed.TotalSeconds -lt 115)
    if(-not $ready -or (ReadDevice 'getprop ro.build.version.sdk') -cne '35'){throw 'API35 not ready'}
    $null=Get-Day122PermissionOwner $plan $owner
    $values=@{
        wifi=ReadDevice 'settings get global wifi_on'
        airplane=ReadDevice 'settings get global airplane_mode_on'
        location_enabled=ReadDevice 'cmd location is-location-enabled'
        location_mode=ReadDevice 'settings get secure location_mode'
        font=ReadDevice 'settings get system font_scale'
        packages=ReadDevice "pm list packages $package"
        accessibility=ReadDevice 'settings get secure accessibility_enabled'
        touch_exploration=ReadDevice 'settings get secure touch_exploration_enabled'
    }
    $failedChecks=@(
        if($values.wifi -notmatch '^[01]$'){'wifi'}
        if($values.airplane -notmatch '^[01]$'){'airplane'}
        if($values.location_enabled -notmatch '^(true|false)$'){'location_enabled'}
        if($values.packages -match "(?m)^package:$([regex]::Escape($package))$"){'preinstalled_app'}
    )
    Save 'baseline' @{at=[DateTimeOffset]::UtcNow.ToString('o');serial=$serial;api=35;values=$values;r29_failed_predicates=$failedChecks;
        native_permission_actions=0;baseline_only=$true}
    Write-Output ("Failed R29 predicates on fresh boot: "+($failedChecks -join ', '))
} catch {
    $errorRecord=$_;Save 'first-failure' @{message=$_.Exception.Message;stack=$_.ScriptStackTrace}
} finally {
    if($process){
        try {
            if(-not $owner){$owner=Get-Day122BootstrapIdentity $process $plan}
            $cleanup=Stop-Day122PermissionOwner $plan $owner $adb
            $cleanup.settings_changed=$false
            Save 'owned-stop' $cleanup
        } catch { Save 'cleanup-failure' @{message=$_.Exception.Message;stack=$_.ScriptStackTrace} }
    }
}
if($errorRecord -or -not $cleanup -or $cleanup.decision -cne 'PASS'){exit 1}
