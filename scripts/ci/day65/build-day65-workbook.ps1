param(
  [string]$Root = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
)

$ErrorActionPreference = 'Stop'
$dataPath = Join-Path $Root 'output-evidence\day65\day65-workbook-data.json'
$outputPath = Join-Path $Root 'docs\qa\pawmate_android_test_cases_v1.xlsx'
$data = Get-Content -Raw -Encoding UTF8 -LiteralPath $dataPath | ConvertFrom-Json

function Convert-HexColor {
  param([string]$Hex)
  $value = $Hex.TrimStart('#')
  $red = [Convert]::ToInt32($value.Substring(0, 2), 16)
  $green = [Convert]::ToInt32($value.Substring(2, 2), 16)
  $blue = [Convert]::ToInt32($value.Substring(4, 2), 16)
  return $red + ($green * 256) + ($blue * 65536)
}

$deepGreen = Convert-HexColor '2D6A4F'
$mint = Convert-HexColor '95D5B2'
$lightBeige = Convert-HexColor 'E9F5DB'
$brown = Convert-HexColor '5C3C25'
$white = Convert-HexColor 'FFFFFF'
$softGray = Convert-HexColor 'E5E7EB'
$softRed = Convert-HexColor 'FDE2E2'
$softAmber = Convert-HexColor 'FFF3CD'

function Set-BaseSheetStyle {
  param($Sheet)
  $Sheet.Tab.Color = $deepGreen
  $Sheet.Activate() | Out-Null
  $Sheet.Application.ActiveWindow.DisplayGridlines = $false
}

function Write-Table {
  param(
    $Sheet,
    [string[]]$Headers,
    [object[]]$DataRows,
    [double[]]$Widths,
    [string]$TableName
  )
  $rowCount = $DataRows.Count + 1
  $columnCount = $Headers.Count
  $matrix = New-Object 'object[,]' $rowCount, $columnCount
  for ($column = 0; $column -lt $columnCount; $column += 1) {
    $matrix[0, $column] = $Headers[$column]
  }
  for ($rowIndex = 0; $rowIndex -lt $DataRows.Count; $rowIndex += 1) {
    for ($column = 0; $column -lt $columnCount; $column += 1) {
      $matrix[($rowIndex + 1), $column] = $DataRows[$rowIndex][$column]
    }
  }
  $range = $Sheet.Range(
    $Sheet.Cells.Item(1, 1),
    $Sheet.Cells.Item($rowCount, $columnCount)
  )
  $range.Value2 = $matrix
  $range.Font.Name = 'Arial'
  $range.Font.Size = 10
  $range.VerticalAlignment = -4160
  $range.WrapText = $true
  $header = $Sheet.Range($Sheet.Cells.Item(1, 1), $Sheet.Cells.Item(1, $columnCount))
  $header.Interior.Color = $deepGreen
  $header.Font.Color = $white
  $header.Font.Bold = $true
  $header.HorizontalAlignment = -4108
  $header.RowHeight = 30
  $range.Borders.Item(9).Color = $softGray
  $range.Borders.Item(9).Weight = 2
  $range.Borders.Item(12).Color = $softGray
  $range.Borders.Item(12).Weight = 2
  for ($column = 0; $column -lt $Widths.Count; $column += 1) {
    $Sheet.Columns.Item($column + 1).ColumnWidth = $Widths[$column]
  }
  $range.AutoFilter() | Out-Null
  $Sheet.Activate() | Out-Null
  $Sheet.Application.ActiveWindow.SplitRow = 1
  $Sheet.Application.ActiveWindow.FreezePanes = $true
  $Sheet.PageSetup.Orientation = 2
  $Sheet.PageSetup.Zoom = $false
  $Sheet.PageSetup.FitToPagesWide = 1
  $Sheet.PageSetup.FitToPagesTall = $false
  $Sheet.PageSetup.PrintTitleRows = '$1:$1'
  $listObject = $Sheet.ListObjects.Add(1, $range, $null, 1)
  $listObject.Name = $TableName
  $listObject.TableStyle = 'TableStyleMedium4'
  return $range
}

$excel = $null
$workbook = $null
try {
  $excel = New-Object -ComObject Excel.Application
  $excel.Visible = $false
  $excel.DisplayAlerts = $false
  $excel.ScreenUpdating = $false
  $excel.EnableEvents = $false
  $workbook = $excel.Workbooks.Add()

  while ($workbook.Worksheets.Count -gt 1) {
    $workbook.Worksheets.Item($workbook.Worksheets.Count).Delete()
  }

  $dashboard = $workbook.Worksheets.Item(1)
  $dashboard.Name = 'Dashboard'
  $testCasesSheet = $workbook.Worksheets.Add()
  $testCasesSheet.Name = 'Test_Cases'
  $reqSheet = $workbook.Worksheets.Add()
  $reqSheet.Name = 'Req_Inventory'
  $traceSheet = $workbook.Worksheets.Add()
  $traceSheet.Name = 'Traceability'
  $screenSheet = $workbook.Worksheets.Add()
  $screenSheet.Name = 'Screen_Coverage'
  $testDataSheet = $workbook.Worksheets.Add()
  $testDataSheet.Name = 'Test_Data'
  $orderSheet = $workbook.Worksheets.Add()
  $orderSheet.Name = 'Execution_Order'
  $sourcesSheet = $workbook.Worksheets.Add()
  $sourcesSheet.Name = 'Sources_Assumptions'

  foreach ($sheet in $workbook.Worksheets) {
    Set-BaseSheetStyle $sheet
  }

  $testCaseHeaders = @(
    'TC_ID', 'Title', 'Linked_REQ_IDs', 'Screen_IDs', 'Impact_IDs', 'State_IDs',
    'Phase', 'Module', 'Priority', 'Test_Type', 'Technique', 'Coverage_Dimension',
    'Automation_Status', 'Owner', 'Execution_Order', 'Preconditions', 'Test_Data_IDs',
    'Test_Steps', 'Expected_Result', 'Cleanup', 'Build_SHA', 'Device_Profile',
    'Evidence_Path', 'Defect_ID', 'Execution_Status', 'Notes'
  )
  $testCaseRows = @()
  foreach ($tc in $data.testCases) {
    $testCaseRows += ,@(
      $tc.tcId, $tc.title, $tc.linkedReqIds, $tc.screenIds, $tc.impactIds, $tc.stateIds,
      $tc.phase, $tc.module, $tc.priority, $tc.testType, $tc.technique,
      $tc.coverageDimension, $tc.automationStatus, $tc.owner,
      [int]$tc.executionOrder, $tc.preconditions, $tc.testDataIds, $tc.testSteps,
      $tc.expectedResult, $tc.cleanup, $tc.buildSha, $tc.deviceProfile,
      $tc.evidencePath, $tc.defectId, $tc.executionStatus, $tc.notes
    )
  }
  $testCaseWidths = @(
    19, 42, 24, 22, 20, 18, 12, 18, 9, 24, 24, 24, 23, 14, 12, 44, 32,
    58, 58, 38, 31, 28, 40, 18, 18, 34
  )
  Write-Table $testCasesSheet $testCaseHeaders $testCaseRows $testCaseWidths 'Day65TestCases' | Out-Null
  $testCasesSheet.Rows.Item("2:$($testCaseRows.Count + 1)").AutoFit() | Out-Null
  $testCasesSheet.Range("I2:I$($testCaseRows.Count + 1)").HorizontalAlignment = -4108
  $testCasesSheet.Range("O2:O$($testCaseRows.Count + 1)").NumberFormat = '0'
  $testCasesSheet.Range("Y2:Y$($testCaseRows.Count + 1)").Validation.Delete()
  $testCasesSheet.Range("Y2:Y$($testCaseRows.Count + 1)").Validation.Add(
    3, 1, 1, 'NOT_EXECUTED,PASS,FAIL,BLOCKED,SKIPPED'
  )

  $reqHeaders = @(
    'REQ_ID', 'Category', 'Phase', 'Priority', 'Source', 'Requirement_Statement',
    'Business_Rule', 'Actor_Role', 'Primary_Flow', 'Exception_Flow', 'Testability'
  )
  $reqRows = @()
  foreach ($req in $data.requirements) {
    $reqRows += ,@(
      $req.reqId, $req.category, $req.phase, $req.priority, $req.source,
      $req.statement, $req.businessRule, $req.actor, $req.primaryFlow,
      $req.exceptionFlow, $req.testability
    )
  }
  Write-Table $reqSheet $reqHeaders $reqRows @(15, 15, 13, 9, 44, 62, 28, 28, 35, 34, 16) 'Day65Requirements' | Out-Null
  $reqSheet.Rows.Item("2:$($reqRows.Count + 1)").AutoFit() | Out-Null

  $traceHeaders = @(
    'REQ_ID', 'Priority', 'Category', 'TC_IDs', 'TC_Count',
    'Positive_Coverage', 'Negative_Coverage', 'Mapping_Status'
  )
  $traceRows = @()
  foreach ($trace in $data.traceabilityRows) {
    $traceRows += ,@(
      $trace.reqId, $trace.priority, $trace.category, $trace.testcaseIds,
      [int]$trace.testcaseCount, $trace.positiveCoverage, $trace.negativeCoverage,
      $trace.mappingStatus
    )
  }
  Write-Table $traceSheet $traceHeaders $traceRows @(16, 10, 15, 78, 11, 18, 18, 17) 'Day65Traceability' | Out-Null
  for ($row = 2; $row -le $traceRows.Count + 1; $row += 1) {
    $traceSheet.Cells.Item($row, 5).Formula = "=COUNTIF('Test_Cases'!`$C`$2:`$C`$$($testCaseRows.Count + 1),""*""&A$row&""*"")"
    $traceSheet.Cells.Item($row, 8).Formula = "=IF(AND(E$row>0,OR(B$row=""P2"",G$row=""YES"")),""MAPPED"",""UNMAPPED"")"
  }

  $screenHeaders = @(
    'Screen_ID', 'Screen_Name', 'Phase', 'Route', 'Impact_IDs',
    'State_IDs', 'TC_IDs', 'TC_Count', 'Mapping_Status'
  )
  $screenRows = @()
  foreach ($screen in $data.screenCoverageRows) {
    $screenRows += ,@(
      $screen.screenId, $screen.screenName, $screen.phase, $screen.route,
      $screen.impactIds, $screen.stateIds, $screen.testcaseIds,
      [int]$screen.testcaseCount, $screen.mappingStatus
    )
  }
  Write-Table $screenSheet $screenHeaders $screenRows @(13, 27, 12, 34, 34, 28, 86, 11, 17) 'Day65ScreenCoverage' | Out-Null
  for ($row = 2; $row -le $screenRows.Count + 1; $row += 1) {
    $screenSheet.Cells.Item($row, 8).Formula = "=COUNTIF('Test_Cases'!`$D`$2:`$D`$$($testCaseRows.Count + 1),""*""&A$row&""*"")"
    $screenSheet.Cells.Item($row, 9).Formula = "=IF(H$row>0,""MAPPED"",""UNMAPPED"")"
  }

  $testDataHeaders = @(
    'Data_ID', 'Category', 'Profile', 'Values', 'Scope', 'Privacy',
    'Reset_Rule', 'Freeze_Status'
  )
  $testDataRows = @()
  foreach ($item in $data.testData) {
    $testDataRows += ,@(
      $item.dataId, $item.category, $item.profile, $item.values, $item.scope,
      $item.privacy, $item.resetRule, $item.status
    )
  }
  Write-Table $testDataSheet $testDataHeaders $testDataRows @(25, 15, 25, 48, 34, 38, 48, 15) 'Day65TestData' | Out-Null
  $testDataSheet.Rows.Item("2:$($testDataRows.Count + 1)").RowHeight = 42

  $orderHeaders = @(
    'Order', 'Execution_Day', 'Scope', 'Owner', 'Testcase_Selector', 'Exit_Criterion'
  )
  $orderRows = @()
  foreach ($item in $data.executionOrder) {
    $orderRows += ,@(
      [int]$item.order, [int]$item.day, $item.scope, $item.owner,
      $item.testcaseSelector, $item.exit
    )
  }
  Write-Table $orderSheet $orderHeaders $orderRows @(10, 15, 38, 18, 50, 46) 'Day65ExecutionOrder' | Out-Null
  $orderSheet.Rows.Item("2:$($orderRows.Count + 1)").RowHeight = 45

  $sourceHeaders = @('Type', 'Path_or_Assumption', 'SHA256_or_Decision')
  $sourceRows = @()
  foreach ($source in $data.sourceFiles) {
    $absolute = Join-Path $Root $source
    $hash = if (Test-Path -LiteralPath $absolute) {
      (Get-FileHash -Algorithm SHA256 -LiteralPath $absolute).Hash
    } else {
      'MISSING'
    }
    $sourceRows += ,@('SOURCE', $source, $hash)
  }
  $sourceRows += ,@('ASSUMPTION', 'Exact Day 66 build SHA is entered before execution.', 'PRE_EXECUTION_CONTRACT')
  $sourceRows += ,@('ASSUMPTION', 'Only synthetic test accounts/data may be used.', 'APPROVED')
  $sourceRows += ,@('ASSUMPTION', 'Hosted iOS and VoiceOver remain outside this Android pack.', 'G4C')
  $sourceRows += ,@('ASSUMPTION', 'Production Rescue flags stay false/false; staging true/true proof is separate.', 'LOCKED')
  $sourceRows += ,@('FREEZE', 'docs/qa/test-data/day65_test_data_manifest.json', $data.testDataManifestSha256)
  Write-Table $sourcesSheet $sourceHeaders $sourceRows @(18, 92, 72) 'Day65Sources' | Out-Null
  $sourcesSheet.Rows.Item("2:$($sourceRows.Count + 1)").RowHeight = 36

  $dashboard.Range('A1:H1').Merge()
  $dashboard.Range('A1:H14').Font.Name = 'Arial'
  $dashboard.Range('A1:H14').Font.Size = 10
  $dashboard.Range('A1').Value2 = 'PawMate Android Test Pack v1 - Day 65'
  $dashboard.Range('A1:H1').Interior.Color = $deepGreen
  $dashboard.Range('A1:H1').Font.Color = $white
  $dashboard.Range('A1:H1').Font.Bold = $true
  $dashboard.Range('A1:H1').Font.Size = 18
  $dashboard.Range('A1:H1').HorizontalAlignment = -4108
  $dashboard.Range('A2:H2').Merge()
  $dashboard.Range('A2').Value2 = 'Frozen testcase design for Day 66-73 Android execution | Sources: SRS v1.1 + 50 impacts + 24 shared states'
  $dashboard.Range('A2:H2').Interior.Color = $lightBeige
  $dashboard.Range('A2:H2').Font.Color = $brown
  $dashboard.Range('A2:H2').Font.Italic = $true
  $dashboard.Range('A2:H2').HorizontalAlignment = -4108

  $metricLabels = @(
    'Metric', 'Total testcases', 'Impact requirements', 'Shared states',
    'Requirements mapped', 'Requirements unmapped', 'Critical P0/P1 unmapped',
    'Screens mapped', 'Screens unmapped', 'Frozen data profiles', 'Day 65 gate'
  )
  $metricContracts = @(
    'Value', $data.counts.testcases, $data.counts.impacts, $data.counts.states,
    $data.counts.requirements, 0, 0, $data.counts.screens, 0,
    $data.counts.testDataProfiles, 'PASS'
  )
  $metricLiveLabels = @(
    'Live formula / contract', '', '', '', '', '', '', '', '', '', ''
  )
  for ($metricIndex = 0; $metricIndex -lt $metricLabels.Count; $metricIndex += 1) {
    $targetRow = $metricIndex + 4
    $dashboard.Cells.Item($targetRow, 1).Value2 = $metricLabels[$metricIndex]
    $dashboard.Cells.Item($targetRow, 2).Value2 = $metricContracts[$metricIndex]
    $dashboard.Cells.Item($targetRow, 3).Value2 = $metricLiveLabels[$metricIndex]
  }
  $dashboard.Range('A4:C4').Interior.Color = $deepGreen
  $dashboard.Range('A4:C4').Font.Color = $white
  $dashboard.Range('A4:C4').Font.Bold = $true
  $dashboard.Range('A5:A14').Interior.Color = $lightBeige
  $dashboard.Range('B5:B14').Interior.Color = $mint
  $dashboard.Range('A4:C14').Borders.Item(9).Color = $softGray
  $dashboard.Range('A4:C14').Borders.Item(12).Color = $softGray

  $dashboard.Range('C5').Formula = "=COUNTA('Test_Cases'!`$A`$2:`$A`$$($testCaseRows.Count + 1))"
  $dashboard.Range('C6').Formula = "=COUNTIF('Req_Inventory'!`$B`$2:`$B`$$($reqRows.Count + 1),""Impact"")"
  $dashboard.Range('C7').Formula = "=COUNTIF('Req_Inventory'!`$B`$2:`$B`$$($reqRows.Count + 1),""Shared State"")"
  $dashboard.Range('C8').Formula = "=COUNTIF('Traceability'!`$H`$2:`$H`$$($traceRows.Count + 1),""MAPPED"")"
  $dashboard.Range('C9').Formula = "=COUNTIF('Traceability'!`$H`$2:`$H`$$($traceRows.Count + 1),""UNMAPPED"")"
  $dashboard.Range('C10').Formula = "=COUNTIFS('Traceability'!`$H`$2:`$H`$$($traceRows.Count + 1),""UNMAPPED"",'Traceability'!`$B`$2:`$B`$$($traceRows.Count + 1),""P0"")+COUNTIFS('Traceability'!`$H`$2:`$H`$$($traceRows.Count + 1),""UNMAPPED"",'Traceability'!`$B`$2:`$B`$$($traceRows.Count + 1),""P1"")"
  $dashboard.Range('C11').Formula = "=COUNTIF('Screen_Coverage'!`$I`$2:`$I`$$($screenRows.Count + 1),""MAPPED"")"
  $dashboard.Range('C12').Formula = "=COUNTIF('Screen_Coverage'!`$I`$2:`$I`$$($screenRows.Count + 1),""UNMAPPED"")"
  $dashboard.Range('C13').Formula = "=COUNTA('Test_Data'!`$A`$2:`$A`$$($testDataRows.Count + 1))"
  $dashboard.Range('C14').Formula = "=IF(AND(C9=0,C10=0,C12=0,C8=`$B`$8,C11=`$B`$11),""PASS"",""FAIL"")"

  $dashboard.Range('E4:H4').Merge()
  $dashboard.Range('E4').Value2 = 'Execution contract'
  $dashboard.Range('E4:H4').Interior.Color = $brown
  $dashboard.Range('E4:H4').Font.Color = $white
  $dashboard.Range('E4:H4').Font.Bold = $true
  $dashboard.Range('E5:H11').Merge()
  $dashboard.Range('E5').Value2 = @'
1. Enter the exact Day 66 build SHA and Android device profile before execution.
2. Run Phase 1 on Day 67, Phase 2 on Day 69, edge/a11y/lifecycle on Day 71, and 50-impact regression on Day 73.
3. Every failed step must capture timestamped screenshot/video, exact input, error text, logcat/API evidence and Defect_ID.
4. Restore the frozen synthetic seed after destructive cases.
5. Do not use real email, address, phone or precise private location.
'@
  $dashboard.Range('E5:H11').WrapText = $true
  $dashboard.Range('E5:H11').VerticalAlignment = -4160
  $dashboard.Range('E5:H11').Interior.Color = $lightBeige
  $dashboard.Range('E12:H12').Merge()
  $dashboard.Range('E12').Value2 = 'Frozen test-data SHA-256'
  $dashboard.Range('E12:H12').Interior.Color = $mint
  $dashboard.Range('E12:H12').Font.Bold = $true
  $dashboard.Range('E13:H14').Merge()
  $dashboard.Range('E13').Value2 = $data.testDataManifestSha256
  $dashboard.Range('E13:H14').Font.Name = 'Consolas'
  $dashboard.Range('E13:H14').WrapText = $true
  $dashboard.Range('E13:H14').Interior.Color = $lightBeige

  $dashboard.Columns.Item('A').ColumnWidth = 29
  $dashboard.Columns.Item('B').ColumnWidth = 16
  $dashboard.Columns.Item('C').ColumnWidth = 22
  foreach ($column in @('D', 'E', 'F', 'G', 'H')) {
    $dashboard.Columns.Item($column).ColumnWidth = 18
  }
  $dashboard.Rows.Item(1).RowHeight = 32
  $dashboard.Rows.Item(2).RowHeight = 28
  $dashboard.Rows.Item('5:14').RowHeight = 28
  $dashboard.PageSetup.Orientation = 2
  $dashboard.PageSetup.Zoom = $false
  $dashboard.PageSetup.FitToPagesWide = 1
  $dashboard.PageSetup.FitToPagesTall = 1
  $dashboard.Activate() | Out-Null
  $dashboard.Application.ActiveWindow.FreezePanes = $false

  # Keep the workbook review-first: dashboard, executable cases, then supporting inventories.
  $missing = [System.Reflection.Missing]::Value
  $dashboard.Move($workbook.Worksheets.Item(1), $missing)
  $testCasesSheet.Move($missing, $dashboard)
  $reqSheet.Move($missing, $testCasesSheet)
  $traceSheet.Move($missing, $reqSheet)
  $screenSheet.Move($missing, $traceSheet)
  $testDataSheet.Move($missing, $screenSheet)
  $orderSheet.Move($missing, $testDataSheet)
  $sourcesSheet.Move($missing, $orderSheet)

  $excel.CalculateFullRebuild()
  $workbook.CheckCompatibility = $false
  if (Test-Path -LiteralPath $outputPath) {
    Remove-Item -LiteralPath $outputPath -Force
  }
  $workbook.SaveAs($outputPath, 51)
  $workbook.Close($true)
  $workbook = $null
  Write-Output "WORKBOOK_CREATED=$outputPath"
}
finally {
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
