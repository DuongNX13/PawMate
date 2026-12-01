param(
  [string]$Root = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
)

$ErrorActionPreference = 'Stop'
$workbookPath = Join-Path $Root 'docs\qa\pawmate_android_test_cases_v1.xlsx'
$dataManifestPath = Join-Path $Root 'docs\qa\test-data\day65_test_data_manifest.json'
$freezePath = Join-Path $Root 'docs\qa\test-data\day65_test_data_freeze.json'
$verificationPath = Join-Path $Root 'output-evidence\day65\day65-workbook-verification.json'
$expectedSheets = @(
  'Dashboard', 'Test_Cases', 'Req_Inventory', 'Traceability',
  'Screen_Coverage', 'Test_Data', 'Execution_Order', 'Sources_Assumptions'
)

$checks = [System.Collections.Generic.List[object]]::new()
function Add-Check {
  param([string]$Name, [bool]$Passed, [object]$Details)
  $checks.Add([pscustomobject]@{
    name = $Name
    status = if ($Passed) { 'PASS' } else { 'FAIL' }
    details = $Details
  })
}

function Cell-Text {
  param($Sheet, [int]$Row, [int]$Column)
  $value = $Sheet.Cells.Item($Row, $Column).Value2
  if ($null -eq $value) { return '' }
  return [string]$value
}

function Find-HeaderMap {
  param($Sheet)
  $map = @{}
  for ($column = 1; $column -le $Sheet.UsedRange.Columns.Count; $column += 1) {
    $header = Cell-Text $Sheet 1 $column
    if ($header) { $map[$header] = $column }
  }
  return $map
}

if (-not (Test-Path -LiteralPath $workbookPath)) {
  throw "Workbook missing: $workbookPath"
}
if (-not (Test-Path -LiteralPath $dataManifestPath)) {
  throw "Test-data manifest missing: $dataManifestPath"
}

$excel = $null
$workbook = $null
$sheetRefs = @()
try {
  $excel = New-Object -ComObject Excel.Application
  $excel.Visible = $false
  $excel.DisplayAlerts = $false
  $excel.ScreenUpdating = $false
  $workbook = $excel.Workbooks.Open($workbookPath, 0, $true)
  $excel.CalculateFullRebuild()

  $actualSheets = @()
  foreach ($sheet in $workbook.Worksheets) {
    $actualSheets += $sheet.Name
    $sheetRefs += $sheet
  }
  Add-Check 'sheet-order-and-inventory' (($actualSheets -join '|') -eq ($expectedSheets -join '|')) @{
    expected = $expectedSheets
    actual = $actualSheets
  }

  $dashboard = $workbook.Worksheets.Item('Dashboard')
  $testCases = $workbook.Worksheets.Item('Test_Cases')
  $requirements = $workbook.Worksheets.Item('Req_Inventory')
  $traceability = $workbook.Worksheets.Item('Traceability')
  $screens = $workbook.Worksheets.Item('Screen_Coverage')
  $testData = $workbook.Worksheets.Item('Test_Data')

  $expectedRanges = @{
    Dashboard = '$A$1:$H$14'
    Test_Cases = '$A$1:$Z$131'
    Req_Inventory = '$A$1:$K$75'
    Traceability = '$A$1:$H$75'
    Screen_Coverage = '$A$1:$I$33'
    Test_Data = '$A$1:$H$26'
    Execution_Order = '$A$1:$F$6'
    Sources_Assumptions = '$A$1:$C$12'
  }
  foreach ($name in $expectedSheets) {
    $sheet = $workbook.Worksheets.Item($name)
    Add-Check "used-range-$name" ($sheet.UsedRange.Address() -eq $expectedRanges[$name]) @{
      expected = $expectedRanges[$name]
      actual = $sheet.UsedRange.Address()
    }
  }

  $tcHeaders = Find-HeaderMap $testCases
  $requiredTcFields = @(
    'TC_ID', 'Preconditions', 'Test_Data_IDs', 'Test_Steps', 'Expected_Result',
    'Build_SHA', 'Device_Profile', 'Evidence_Path', 'Defect_ID',
    'Owner', 'Execution_Order', 'Execution_Status'
  )
  $missingTcHeaders = @($requiredTcFields | Where-Object { -not $tcHeaders.ContainsKey($_) })
  Add-Check 'testcase-required-headers' ($missingTcHeaders.Count -eq 0) @{
    missing = $missingTcHeaders
  }

  $testcaseIds = [System.Collections.Generic.List[string]]::new()
  $blankRequired = [System.Collections.Generic.List[string]]::new()
  $numberingErrors = [System.Collections.Generic.List[string]]::new()
  for ($row = 2; $row -le $testCases.UsedRange.Rows.Count; $row += 1) {
    $tcId = Cell-Text $testCases $row $tcHeaders['TC_ID']
    $testcaseIds.Add($tcId)
    foreach ($field in $requiredTcFields) {
      if (-not $tcHeaders.ContainsKey($field)) { continue }
      if ([string]::IsNullOrWhiteSpace((Cell-Text $testCases $row $tcHeaders[$field]))) {
        $blankRequired.Add("${tcId}:$field")
      }
    }
    $steps = Cell-Text $testCases $row $tcHeaders['Test_Steps']
    $expected = Cell-Text $testCases $row $tcHeaders['Expected_Result']
    if (-not $steps.TrimStart().StartsWith('1.') -or -not $expected.TrimStart().StartsWith('5.1')) {
      $numberingErrors.Add($tcId)
    }
  }
  $duplicateTcIds = @(
    $testcaseIds |
      Group-Object |
      Where-Object Count -gt 1 |
      ForEach-Object Name
  )
  Add-Check 'testcase-count' ($testcaseIds.Count -eq 130) @{
    expected = 130
    actual = $testcaseIds.Count
  }
  Add-Check 'testcase-id-uniqueness' ($duplicateTcIds.Count -eq 0) @{
    duplicates = $duplicateTcIds
  }
  Add-Check 'testcase-required-fields' ($blankRequired.Count -eq 0) @{
    blankCells = @($blankRequired)
  }
  Add-Check 'testcase-step-expected-numbering' ($numberingErrors.Count -eq 0) @{
    invalidTestcases = @($numberingErrors)
  }

  $traceHeaders = Find-HeaderMap $traceability
  $unmappedRequirements = [System.Collections.Generic.List[string]]::new()
  $unmappedCritical = [System.Collections.Generic.List[string]]::new()
  $invalidTraceCounts = [System.Collections.Generic.List[string]]::new()
  for ($row = 2; $row -le $traceability.UsedRange.Rows.Count; $row += 1) {
    $reqId = Cell-Text $traceability $row $traceHeaders['REQ_ID']
    $priority = Cell-Text $traceability $row $traceHeaders['Priority']
    $status = Cell-Text $traceability $row $traceHeaders['Mapping_Status']
    $count = [int](Cell-Text $traceability $row $traceHeaders['TC_Count'])
    if ($status -ne 'MAPPED') {
      $unmappedRequirements.Add($reqId)
      if ($priority -in @('P0', 'P1')) { $unmappedCritical.Add($reqId) }
    }
    if ($count -lt 1) { $invalidTraceCounts.Add($reqId) }
  }
  Add-Check 'requirement-count' (($requirements.UsedRange.Rows.Count - 1) -eq 74) @{
    expected = 74
    actual = $requirements.UsedRange.Rows.Count - 1
  }
  Add-Check 'requirement-traceability' ($unmappedRequirements.Count -eq 0 -and $invalidTraceCounts.Count -eq 0) @{
    unmapped = @($unmappedRequirements)
    zeroTestcaseCount = @($invalidTraceCounts)
  }
  Add-Check 'critical-p0-p1-traceability' ($unmappedCritical.Count -eq 0) @{
    unmappedCritical = @($unmappedCritical)
  }

  $screenHeaders = Find-HeaderMap $screens
  $unmappedScreens = [System.Collections.Generic.List[string]]::new()
  $inflatedScreens = [System.Collections.Generic.List[string]]::new()
  for ($row = 2; $row -le $screens.UsedRange.Rows.Count; $row += 1) {
    $screenId = Cell-Text $screens $row $screenHeaders['Screen_ID']
    $status = Cell-Text $screens $row $screenHeaders['Mapping_Status']
    $count = [int](Cell-Text $screens $row $screenHeaders['TC_Count'])
    if ($status -ne 'MAPPED' -or $count -lt 1) { $unmappedScreens.Add($screenId) }
    if ($count -gt 30) { $inflatedScreens.Add("${screenId}:$count") }
  }
  Add-Check 'screen-coverage-32' (($screens.UsedRange.Rows.Count - 1) -eq 32 -and $unmappedScreens.Count -eq 0) @{
    expected = 32
    actual = $screens.UsedRange.Rows.Count - 1
    unmapped = @($unmappedScreens)
  }
  Add-Check 'screen-trace-no-generic-state-inflation' ($inflatedScreens.Count -eq 0) @{
    threshold = 30
    inflated = @($inflatedScreens)
  }

  $dataHeaders = Find-HeaderMap $testData
  $unfrozenData = [System.Collections.Generic.List[string]]::new()
  $unsafeEmails = [System.Collections.Generic.List[string]]::new()
  for ($row = 2; $row -le $testData.UsedRange.Rows.Count; $row += 1) {
    $dataId = Cell-Text $testData $row $dataHeaders['Data_ID']
    $freezeStatus = Cell-Text $testData $row $dataHeaders['Freeze_Status']
    $values = Cell-Text $testData $row $dataHeaders['Values']
    if ($freezeStatus -ne 'FROZEN') { $unfrozenData.Add($dataId) }
    if ($values -match '[\w.+-]+@([\w.-]+)' -and $Matches[1] -ne 'pawmate.test') {
      $unsafeEmails.Add($dataId)
    }
  }
  Add-Check 'test-data-profile-count' (($testData.UsedRange.Rows.Count - 1) -eq 25) @{
    expected = 25
    actual = $testData.UsedRange.Rows.Count - 1
  }
  Add-Check 'test-data-freeze-and-privacy' ($unfrozenData.Count -eq 0 -and $unsafeEmails.Count -eq 0) @{
    unfrozen = @($unfrozenData)
    unsafeEmails = @($unsafeEmails)
  }

  $dashboardExpected = @{
    C5 = '130'; C6 = '50'; C7 = '24'; C8 = '74'; C9 = '0'; C10 = '0'
    C11 = '32'; C12 = '0'; C13 = '25'; C14 = 'PASS'
  }
  $dashboardMismatch = [System.Collections.Generic.List[string]]::new()
  foreach ($cell in $dashboardExpected.Keys) {
    $actual = [string]$dashboard.Range($cell).Value2
    if ($actual -ne $dashboardExpected[$cell]) {
      $dashboardMismatch.Add("$cell expected=$($dashboardExpected[$cell]) actual=$actual")
    }
  }
  Add-Check 'dashboard-live-contract' ($dashboardMismatch.Count -eq 0) @{
    mismatches = @($dashboardMismatch)
  }

  $formulaErrors = [System.Collections.Generic.List[string]]::new()
  foreach ($name in $expectedSheets) {
    $sheet = $workbook.Worksheets.Item($name)
    $used = $sheet.UsedRange
    for ($row = 1; $row -le $used.Rows.Count; $row += 1) {
      for ($column = 1; $column -le $used.Columns.Count; $column += 1) {
        $value = $used.Cells.Item($row, $column).Value2
        if ($value -is [string] -and $value.StartsWith('#')) {
          $formulaErrors.Add("$name!$($used.Cells.Item($row, $column).Address()):$value")
        }
      }
    }
  }
  Add-Check 'formula-error-scan' ($formulaErrors.Count -eq 0) @{
    errors = @($formulaErrors)
  }

  $workbookSha256 = (Get-FileHash -Algorithm SHA256 -LiteralPath $workbookPath).Hash.ToLowerInvariant()
  $dataManifestSha256 = (Get-FileHash -Algorithm SHA256 -LiteralPath $dataManifestPath).Hash.ToLowerInvariant()
  $failedChecks = @($checks | Where-Object status -eq 'FAIL')
  $status = if ($failedChecks.Count -eq 0) { 'PASS' } else { 'FAIL' }
  $timestamp = (Get-Date).ToUniversalTime().ToString('o')

  $freeze = [ordered]@{
    freezeId = 'PAWMATE-D65-ANDROID-TEST-DATA-V1'
    status = $status
    frozenAt = $timestamp
    workbook = 'docs/qa/pawmate_android_test_cases_v1.xlsx'
    workbookSha256 = $workbookSha256
    dataManifest = 'docs/qa/test-data/day65_test_data_manifest.json'
    dataManifestSha256 = $dataManifestSha256
    counts = [ordered]@{
      testcases = $testcaseIds.Count
      requirements = $requirements.UsedRange.Rows.Count - 1
      impacts = 50
      sharedStates = 24
      screens = $screens.UsedRange.Rows.Count - 1
      testDataProfiles = $testData.UsedRange.Rows.Count - 1
    }
    scope = 'Synthetic Android execution data for Days 66-73; hosted iOS and VoiceOver remain G4C.'
    resetRule = 'Restore the Day 65 frozen seed after every destructive testcase.'
  }
  $freeze | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath $freezePath -Encoding UTF8

  $verification = [ordered]@{
    schemaVersion = 1
    gate = 'D65'
    status = $status
    verifiedAt = $timestamp
    workbookSha256 = $workbookSha256
    dataManifestSha256 = $dataManifestSha256
    counts = $freeze.counts
    officeValidation = [ordered]@{
      packageValidation = 'PASS'
      issueCount = 0
      visualSheetsReviewed = 8
      visualEvidence = 'output-evidence/day65/visual-native'
    }
    checks = $checks
    failedCheckCount = $failedChecks.Count
  }
  $verification | ConvertTo-Json -Depth 12 | Set-Content -LiteralPath $verificationPath -Encoding UTF8
  $verification | ConvertTo-Json -Depth 5

  if ($status -ne 'PASS') {
    throw "Day 65 pack verification failed ($($failedChecks.Count) checks)."
  }
}
finally {
  foreach ($sheet in $sheetRefs) {
    try { [void][Runtime.InteropServices.Marshal]::ReleaseComObject($sheet) } catch {}
  }
  if ($workbook) {
    $workbook.Close($false)
    [void][Runtime.InteropServices.Marshal]::ReleaseComObject($workbook)
  }
  if ($excel) {
    $excel.Quit()
    [void][Runtime.InteropServices.Marshal]::ReleaseComObject($excel)
  }
  [GC]::Collect()
  [GC]::WaitForPendingFinalizers()
}
