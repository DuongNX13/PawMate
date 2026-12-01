param(
  [string]$Root = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
)

$ErrorActionPreference = 'Stop'
$workbookPath = Join-Path $Root 'docs\qa\pawmate_android_test_cases_v1.xlsx'
$previewRoot = Join-Path $Root 'output-evidence\day65\visual-native'
New-Item -ItemType Directory -Force -Path $previewRoot | Out-Null

$previews = @(
  @{ Name = '01-dashboard'; Sheet = 'Dashboard'; Area = '$A$1:$H$14' },
  @{ Name = '02a-test-cases-core'; Sheet = 'Test_Cases'; Area = '$A$1:$M$5' },
  @{ Name = '02b-test-cases-execution'; Sheet = 'Test_Cases'; Area = '$N$1:$Z$5' },
  @{ Name = '03-req-inventory'; Sheet = 'Req_Inventory'; Area = '$A$1:$K$8' },
  @{ Name = '04-traceability'; Sheet = 'Traceability'; Area = '$A$1:$H$12' },
  @{ Name = '05-screen-coverage'; Sheet = 'Screen_Coverage'; Area = '$A$1:$I$5' },
  @{ Name = '06-test-data'; Sheet = 'Test_Data'; Area = '$A$1:$H$12' },
  @{ Name = '07-execution-order'; Sheet = 'Execution_Order'; Area = '$A$1:$F$6' },
  @{ Name = '08-sources'; Sheet = 'Sources_Assumptions'; Area = '$A$1:$C$12' }
)

$excel = $null
$workbook = $null
try {
  $excel = New-Object -ComObject Excel.Application
  $excel.Visible = $false
  $excel.DisplayAlerts = $false
  $excel.ScreenUpdating = $false
  $workbook = $excel.Workbooks.Open($workbookPath, 0, $true)

  foreach ($preview in $previews) {
    $sheet = $workbook.Worksheets.Item($preview.Sheet)
    $sheet.PageSetup.PrintArea = $preview.Area
    $sheet.PageSetup.Orientation = 2
    $sheet.PageSetup.Zoom = $false
    $sheet.PageSetup.FitToPagesWide = 1
    $sheet.PageSetup.FitToPagesTall = 1
    $sheet.PageSetup.LeftMargin = $excel.InchesToPoints(0.2)
    $sheet.PageSetup.RightMargin = $excel.InchesToPoints(0.2)
    $sheet.PageSetup.TopMargin = $excel.InchesToPoints(0.2)
    $sheet.PageSetup.BottomMargin = $excel.InchesToPoints(0.2)
    $pdfPath = Join-Path $previewRoot "$($preview.Name).pdf"
    $sheet.ExportAsFixedFormat(0, $pdfPath, 0, $true, $false)
    Write-Output "PREVIEW_PDF=$pdfPath"
    [void][Runtime.InteropServices.Marshal]::ReleaseComObject($sheet)
  }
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
