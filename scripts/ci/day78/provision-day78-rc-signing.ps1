[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
$output = Join-Path $root 'output-evidence\day78'
$secureRoot = Join-Path $env:LOCALAPPDATA 'PawMate\android-signing\day78'
$keystorePath = Join-Path $secureRoot 'pawmate-day78-rc.p12'
$credentialPath = Join-Path $secureRoot 'pawmate-day78-rc.credential.xml'
$metadataPath = Join-Path $secureRoot 'pawmate-day78-rc.metadata.json'
$certificatePath = Join-Path $output 'day78-rc-public-certificate.der'
$alias = 'pawmate_day78_rc'
$keytool = (Get-Command keytool.exe -ErrorAction Stop).Source

function Invoke-KeytoolCaptured([string[]]$Arguments) {
  $previousPreference = $ErrorActionPreference
  $ErrorActionPreference = 'Continue'
  try {
    $lines = & $keytool @Arguments 2>&1
    $exitCode = $LASTEXITCODE
  } finally {
    $ErrorActionPreference = $previousPreference
  }
  return [pscustomobject]@{
    ExitCode = $exitCode
    Output = ($lines | Out-String)
  }
}

New-Item -ItemType Directory -Path $output -Force | Out-Null
New-Item -ItemType Directory -Path $secureRoot -Force | Out-Null

$created = $false
if (
  -not (Test-Path -LiteralPath $keystorePath) -or
  -not (Test-Path -LiteralPath $credentialPath) -or
  -not (Test-Path -LiteralPath $metadataPath)
) {
  $random = [byte[]]::new(36)
  $randomGenerator = [System.Security.Cryptography.RandomNumberGenerator]::Create()
  try {
    $randomGenerator.GetBytes($random)
  } finally {
    $randomGenerator.Dispose()
  }
  $password = [Convert]::ToBase64String($random).
    Replace('+', 'A').Replace('/', 'B').TrimEnd('=')
  $securePassword = ConvertTo-SecureString $password -AsPlainText -Force
  $credential = [System.Management.Automation.PSCredential]::new(
    $alias,
    $securePassword
  )
  $credential | Export-Clixml -LiteralPath $credentialPath -Force

  $generation = Invoke-KeytoolCaptured -Arguments @(
    '-genkeypair',
    '-keystore', $keystorePath,
    '-storetype', 'PKCS12',
    '-storepass', $password,
    '-keypass', $password,
    '-alias', $alias,
    '-keyalg', 'RSA',
    '-keysize', '4096',
    '-validity', '9125',
    '-dname', 'CN=PawMate Android RC, OU=Release Candidate, O=PawMate, L=Ho Chi Minh City, ST=Ho Chi Minh, C=VN'
  )
  if ($generation.ExitCode -ne 0) {
    throw "keytool generation failed: $($generation.Output)"
  }
  $metadata = [ordered]@{
    schemaVersion = 1
    alias = $alias
    keystorePath = $keystorePath
    credentialPath = $credentialPath
    credentialProtection = 'Windows DPAPI current-user Export-Clixml'
    createdAt = (Get-Date).ToString('o')
    purpose = 'PawMate internal Android release candidate only'
    googlePlayProductionKey = $false
  }
  [System.IO.File]::WriteAllText(
    $metadataPath,
    "$($metadata | ConvertTo-Json -Depth 6)`n",
    [System.Text.UTF8Encoding]::new($false)
  )
  $created = $true
  $password = $null
}

$storedMetadata = Get-Content -LiteralPath $metadataPath -Raw -Encoding UTF8 |
  ConvertFrom-Json
$storedCredential = Import-Clixml -LiteralPath $credentialPath
$plainPassword = $storedCredential.GetNetworkCredential().Password
if (
  $storedCredential.UserName -ne $alias -or
  [string]::IsNullOrWhiteSpace($plainPassword)
) {
  throw 'DPAPI-protected Day 78 signing credential is invalid.'
}

$listing = Invoke-KeytoolCaptured -Arguments @(
  '-list', '-v',
  '-keystore', $keystorePath,
  '-storetype', 'PKCS12',
  '-storepass', $plainPassword,
  '-alias', $alias
)
if ($listing.ExitCode -ne 0) { throw 'Unable to read the Day 78 RC certificate.' }
$listOutput = $listing.Output
$export = Invoke-KeytoolCaptured -Arguments @(
  '-exportcert',
  '-keystore', $keystorePath,
  '-storetype', 'PKCS12',
  '-storepass', $plainPassword,
  '-alias', $alias,
  '-file', $certificatePath
)
if ($export.ExitCode -ne 0) { throw 'Unable to export the public RC certificate.' }

$shaMatch = [regex]::Match($listOutput, 'SHA256:\s*([0-9A-F:]+)')
$ownerMatch = [regex]::Match($listOutput, '(?m)^Owner:\s*(.+)$')
$issuerMatch = [regex]::Match($listOutput, '(?m)^Issuer:\s*(.+)$')
$serialMatch = [regex]::Match($listOutput, '(?m)^Serial number:\s*(.+)$')
if (-not $shaMatch.Success -or -not $ownerMatch.Success) {
  throw 'Unable to parse Day 78 RC certificate metadata.'
}
$certificateSha256 = $shaMatch.Groups[1].Value.Replace(':', '').ToLowerInvariant()
$owner = $ownerMatch.Groups[1].Value.Trim()
$issuer = if ($issuerMatch.Success) { $issuerMatch.Groups[1].Value.Trim() } else { '' }
$debugIdentity = (
  $owner -match 'Android Debug' -or
  $issuer -match 'Android Debug' -or
  $alias -eq 'androiddebugkey'
)

$currentIdentity = [System.Security.Principal.WindowsIdentity]::GetCurrent().Name
$acl = [System.Security.AccessControl.DirectorySecurity]::new()
$acl.SetAccessRuleProtection($true, $false)
$fullControl = [System.Security.AccessControl.FileSystemRights]::FullControl
$inheritance = [System.Security.AccessControl.InheritanceFlags]::ContainerInherit -bor
  [System.Security.AccessControl.InheritanceFlags]::ObjectInherit
$propagation = [System.Security.AccessControl.PropagationFlags]::None
$allow = [System.Security.AccessControl.AccessControlType]::Allow
foreach ($identity in @($currentIdentity, 'NT AUTHORITY\SYSTEM')) {
  $rule = [System.Security.AccessControl.FileSystemAccessRule]::new(
    $identity,
    $fullControl,
    $inheritance,
    $propagation,
    $allow
  )
  $acl.AddAccessRule($rule)
}
Set-Acl -LiteralPath $secureRoot -AclObject $acl
$effectiveAcl = Get-Acl -LiteralPath $secureRoot
$accessIdentities = @(
  $effectiveAcl.Access |
    ForEach-Object { $_.IdentityReference.Value } |
    Sort-Object -Unique
)

$repoSigningFiles = @(
  Get-ChildItem -LiteralPath (Join-Path $root 'mobile') -Recurse -File |
    Where-Object { $_.Extension -in @('.jks', '.keystore', '.p12') }
)
$credentialXml = Get-Content -LiteralPath $credentialPath -Raw -Encoding UTF8
$plaintextStored = $credentialXml.Contains($plainPassword)
$result = [ordered]@{
  schemaVersion = 1
  day = 78
  status = if (
    -not $debugIdentity -and
    -not $plaintextStored -and
    $repoSigningFiles.Count -eq 0 -and
    $effectiveAcl.AreAccessRulesProtected
  ) { 'PASS' } else { 'FAIL' }
  createdThisRun = $created
  purpose = $storedMetadata.purpose
  googlePlayProductionKey = $false
  storage = [ordered]@{
    root = '%LOCALAPPDATA%/PawMate/android-signing/day78'
    keystoreInRepository = $false
    credentialProtection = $storedMetadata.credentialProtection
    plaintextPasswordStored = $plaintextStored
    aclInheritanceProtected = $effectiveAcl.AreAccessRulesProtected
    aclIdentities = $accessIdentities
  }
  certificate = [ordered]@{
    alias = $alias
    subject = $owner
    issuer = $issuer
    serialNumber = if ($serialMatch.Success) { $serialMatch.Groups[1].Value.Trim() } else { '' }
    sha256 = $certificateSha256
    publicCertificate = 'output-evidence/day78/day78-rc-public-certificate.der'
    androidDebugIdentity = $debugIdentity
  }
  repoSigningFileCount = $repoSigningFiles.Count
  generatedAt = (Get-Date).ToString('o')
}
[System.IO.File]::WriteAllText(
  (Join-Path $output 'day78-signing-provision-result.json'),
  "$($result | ConvertTo-Json -Depth 10)`n",
  [System.Text.UTF8Encoding]::new($false)
)
$plainPassword = $null
$result | ConvertTo-Json -Depth 10
if ($result.status -ne 'PASS') { exit 1 }
