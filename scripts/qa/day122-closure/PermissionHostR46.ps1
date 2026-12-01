# PowerShell 7.5+ helpers for versioned Day122 permission evidence only.
function Read-Day122PermissionJson([string]$Path) {
    ConvertFrom-Json -InputObject ([IO.File]::ReadAllText($Path)) -DateKind String -AsHashtable
}

function Write-Day122PermissionJson([string]$Path, $Data) {
    # Passing an array through the pipeline discards empty arrays and unwraps singletons.
    $json = ConvertTo-Json -InputObject $Data -Depth 24
    $file = [IO.File]::Open($Path, [IO.FileMode]::CreateNew, [IO.FileAccess]::Write)
    try {
        $bytes = [Text.UTF8Encoding]::new($false).GetBytes($json)
        $file.Write($bytes, 0, $bytes.Length)
        $file.Flush()
    } finally { $file.Dispose() }
}

function Assert-Day122PermissionReceipt($Expected, $Actual) {
    foreach ($key in @('pid','start_time','creation_date','parent_pid','command_line','executable','serial','config','config_hash')) {
        if ($null -eq $Expected[$key] -or $Expected[$key] -cne $Actual[$key]) { throw "Owner receipt mismatch: $key" }
    }
    if (($Expected.args -join ' ') -cne ($Actual.args -join ' ')) { throw 'Owner receipt mismatch: args' }
}

function Read-Day122PermissionHierarchy([string]$Raw) {
    $config = [Xml.XmlReaderSettings]::new()
    $config.DtdProcessing = [Xml.DtdProcessing]::Prohibit
    $config.XmlResolver = $null
    $config.MaxCharactersInDocument = 2097152
    $document = [Xml.XmlDocument]::new()
    $document.XmlResolver = $null
    $stream = [IO.StringReader]::new($Raw)
    $reader = [Xml.XmlReader]::Create($stream, $config)
    try { $document.Load($reader) } finally { $reader.Dispose(); $stream.Dispose() }
    if ($document.DocumentElement.Name -cne 'hierarchy' -or
        $document.SelectNodes('/hierarchy/node').Count -lt 1 -or
        $document.SelectNodes('/hierarchy//node[@package!="" and @bounds!="" and @class!=""]').Count -lt 1) {
        throw 'Empty or invalid native UI hierarchy'
    }
    return $document
}

function Read-Day122LocationPermission([string]$Dump, [string]$Package) {
    $section = [regex]::Matches($Dump, '(?ms)^Packages:\s*\r?\n(.*?)(?=^\S|\z)')
    if ($section.Count -ne 1) { throw 'Package section missing or ambiguous' }
    $record = [regex]::Matches($section[0].Groups[1].Value, '(?m)^  Package \[([^\]]+)\]')
    if ($record.Count -ne 1 -or $record[0].Groups[1].Value -cne $Package) { throw 'Package identity ambiguous' }
    $user = [regex]::Matches($section[0].Groups[1].Value, '(?ms)^    User 0: [^\r\n]*\binstalled=true\b[^\r\n]*\r?\n(.*?)(?=^ {0,4}\S|\z)')
    if ($user.Count -ne 1) { throw 'Installed User 0 package record missing or ambiguous' }
    $runtime = [regex]::Matches($user[0].Groups[1].Value, '(?ms)^      runtime permissions:[ \t]*\r?$([\s\S]*?)(?=^ {0,6}\S|\z)')
    if ($runtime.Count -ne 1) { return $null }
    $state = @{}
    foreach ($key in 'ACCESS_FINE_LOCATION','ACCESS_COARSE_LOCATION') {
        $rows = [regex]::Matches($runtime[0].Groups[1].Value, "(?m)^        android\.permission\.${key}: granted=(true|false), flags=\[([^\]\r\n]*)\][ \t]*\r?$")
        if ($rows.Count -gt 1) { throw "Ambiguous User 0 permission: $key" }
        if ($rows.Count -eq 1) {
            $state[$key]=@{granted=$rows[0].Groups[1].Value -ceq 'true';flags=$rows[0].Groups[2].Value.Trim()}
        }
    }
    if ($state.Count -ne 2) { return $null }
    return $state
}

function Test-Day122SnapshotRootPending([int]$ExitCode, [string]$Diagnostic) {
    return $ExitCode -eq 0 -and $Diagnostic.Trim() -ceq 'ERROR: null root node returned by UiTestAutomationBridge.'
}

function Assert-Day122R46CloneShape([string]$CloneData, [string]$Config) {
    if ($CloneData -cne 'D:/mp/PawMate/_scratch/d122-r46-avd/PawMate_API_35.avd' -or
        $Config -cne "$CloneData/config.ini") { throw 'Permission clone path mismatch' }
}

function Get-Day122PermissionOwner($Plan, $Receipt) {
    $baseArgs = '-avd PawMate_API_35 -port 5556 -read-only -no-snapshot-load -no-snapshot-save -gpu swiftshader_indirect -no-audio -no-window'
    $expectedArgs = $baseArgs
    Assert-Day122R46CloneShape $Plan.clone_data $Plan.config
    if ((Get-Day122ConfigHash $Plan.config) -cne $Plan.config_hash) { throw 'Permission clone pin mismatch' }
    $expectedArgs += " -datadir $($Plan.clone_data)"
    if ($Plan.serial -cne 'emulator-5556' -or ($Plan.args -join ' ') -cne $expectedArgs) {
        throw 'Unexpected permission emulator contract'
    }
    $p = Get-Process -Id $Receipt.pid -ErrorAction Stop
    $current = Get-Day122BootstrapIdentity $p $Plan
    Assert-Day122PermissionReceipt $current $Receipt
    $children = @(Get-CimInstance Win32_Process -Filter "ParentProcessId=$($p.Id)" | Where-Object {
        $_.Name -ceq 'qemu-system-x86_64-headless.exe' -and
        $_.CommandLine.TrimEnd().EndsWith(($Plan.args -join ' '), [StringComparison]::Ordinal)
    })
    if ($children.Count -ne 1) { throw 'QEMU child identity ambiguous' }
    $q = $children[0]
    $expectedQemu = Join-Path (Split-Path $Plan.executable) 'qemu/windows-x86_64/qemu-system-x86_64-headless.exe'
    if ([IO.Path]::GetFullPath($q.ExecutablePath) -ne [IO.Path]::GetFullPath($expectedQemu)) { throw 'QEMU path mismatch' }
    $sockets = @(Get-NetTCPConnection -LocalPort 5556,5557 -ErrorAction SilentlyContinue |
        Where-Object { $_.State -in @('Listen','Established') })
    if (-not $sockets.Count -or @($sockets | Where-Object { $_.OwningProcess -ne $q.ProcessId }).Count) {
        throw 'Serial TCP ownership unproven'
    }
    return @{ process=$p; owner=$current; qemu_pid=$q.ProcessId; qemu_created=$q.CreationDate.ToUniversalTime().ToString('o');
        sockets=@($sockets | Select-Object LocalAddress,LocalPort,RemoteAddress,RemotePort,OwningProcess,@{n='State';e={$_.State.ToString()}}) }
}

function Stop-Day122PermissionOwner($Plan, $Receipt, [string]$Adb) {
    $proof = Get-Day122PermissionOwner $Plan $Receipt
    $avdName = Invoke-Day122BootstrapAdb $Adb '-s emulator-5556 emu avd name'
    if ((($avdName -split '\s+' | Where-Object { $_ }) -join ' ') -cne 'PawMate_API_35 OK') { throw 'AVD name not verified' }
    $again = Get-Day122PermissionOwner $Plan $Receipt
    if ($again.qemu_pid -ne $proof.qemu_pid -or $again.qemu_created -cne $proof.qemu_created) { throw 'QEMU PID reused' }
    $stop = Invoke-Day122BootstrapAdb $Adb '-s emulator-5556 emu kill'
    $null = $proof.process.WaitForExit(15000)
    $sw = [Diagnostics.Stopwatch]::StartNew()
    do {
        $devices = Invoke-Day122BootstrapAdb $Adb 'devices -l'
        $activeSockets = @(Get-NetTCPConnection -LocalPort 5556,5557 -ErrorAction SilentlyContinue |
            Where-Object { $_.State -in @('Listen','Established') })
        if ($devices -notmatch '(?m)^emulator-5556\s' -and
            -not (Get-Process -Id $Receipt.pid,$proof.qemu_pid -ErrorAction SilentlyContinue) -and -not $activeSockets.Count) {
            $configHash = Get-Day122ConfigHash $Plan.config
            if ($configHash -cne $Plan.config_hash) { throw 'AVD config drift after stop' }
            return @{ decision='PASS'; command='adb -s emulator-5556 emu kill'; adb_stdout=$stop; avd_name='PawMate_API_35';
                owner=$proof.owner; qemu_pid=$proof.qemu_pid; qemu_created=$proof.qemu_created; sockets=$proof.sockets;
                serial_absent=$true; owner_absent=$true; ports_absent=$true; config_hash_after=$configHash }
        }
        Start-Sleep -Milliseconds 200
    } while ($sw.Elapsed.TotalSeconds -lt 12)
    throw 'Owned emulator shutdown not verified'
}
