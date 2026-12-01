#requires -Version 7.0
[CmdletBinding()]
param(
    [string]$RepoRoot = 'D:\My Playground\PawMate',
    [string]$OutputRoot = 'output-evidence/ui-v033-v034-runtime/day-81/windows/source'
)

$ErrorActionPreference = 'Stop'
$repo = (Resolve-Path $RepoRoot).Path
$output = Join-Path $repo $OutputRoot
New-Item -ItemType Directory -Force -Path $output | Out-Null
$books = [ordered]@{
    phase1 = Join-Path $repo 'docs\product\srs_v033_v034_ui_update_2026-08-25\PawMate_SRS_Phase1_25-08-2026_v1.2.xlsx'
    phase2 = Join-Path $repo 'docs\product\srs_v033_v034_ui_update_2026-08-25\PawMate_SRS_Phase2_25-08-2026_v1.2.xlsx'
}
$excel = $null
$results = [ordered]@{}
try {
    $excel = New-Object -ComObject Excel.Application
    $excel.Visible = $false
    $excel.DisplayAlerts = $false
    foreach ($entry in $books.GetEnumerator()) {
        $book = $excel.Workbooks.Open($entry.Value, 0, $true)
        try {
            $sheets = [ordered]@{}
            foreach ($sheetName in @('Detail_Interactions', 'UI_Delta_v1.2', 'State_Coverage', 'Flow_Map')) {
                $sheet = $book.Worksheets.Item($sheetName)
                $used = $sheet.UsedRange
                $rowCount = [Math]::Min([int]$used.Rows.Count, 100)
                $colCount = [Math]::Min([int]$used.Columns.Count, 20)
                $rows = [Collections.Generic.List[object]]::new()
                for ($r = 1; $r -le $rowCount; $r++) {
                    $values = [Collections.Generic.List[object]]::new()
                    $hasValue = $false
                    for ($c = 1; $c -le $colCount; $c++) {
                        $value = $sheet.Cells.Item($r, $c).Text
                        if (-not [string]::IsNullOrWhiteSpace([string]$value)) { $hasValue = $true }
                        $values.Add([string]$value)
                    }
                    if ($hasValue) { $rows.Add([pscustomobject]@{ row = $r; values = @($values) }) }
                }
                $sheets[$sheetName] = [ordered]@{
                    usedRows = [int]$used.Rows.Count
                    usedColumns = [int]$used.Columns.Count
                    extractedRows = @($rows)
                }
            }
            $results[$entry.Key] = [ordered]@{
                path = $entry.Value
                sha256 = (Get-FileHash -LiteralPath $entry.Value -Algorithm SHA256).Hash.ToLowerInvariant()
                readOnly = $book.ReadOnly
                sheets = $sheets
            }
        } finally {
            $book.Close($false)
            [Runtime.InteropServices.Marshal]::FinalReleaseComObject($book) | Out-Null
        }
    }
} finally {
    if ($null -ne $excel) {
        $excel.Quit()
        [Runtime.InteropServices.Marshal]::FinalReleaseComObject($excel) | Out-Null
    }
    [GC]::Collect()
    [GC]::WaitForPendingFinalizers()
}
$result = [ordered]@{
    schemaVersion = 1
    extractedAt = [DateTimeOffset]::UtcNow.ToString('o')
    mode = 'Excel COM read-only fallback after OfficeCLI System.Private.Xml failure'
    workbooks = $results
}
$result | ConvertTo-Json -Depth 12 | Set-Content -LiteralPath (Join-Path $output 'srs-readonly-extract.json') -Encoding UTF8
$result | ConvertTo-Json -Depth 4
