param(
  [string]$OutputDirectory='D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-116/closure-20261014-r9',
  [string]$OutputName='srs-owner-primary-extract.json',
  [switch]$AllOwners
)
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem
function Read-ZipXml($Archive,[string]$EntryName) {
  $entry=$Archive.GetEntry($EntryName)
  if ($null -eq $entry) { return $null }
  $reader=[IO.StreamReader]::new($entry.Open())
  try { return [xml]$reader.ReadToEnd() } finally { $reader.Dispose() }
}
$books=@(
  @{path='D:/My Playground/PawMate/docs/product/srs_v033_v034_ui_update_2026-08-25/PawMate_SRS_Phase1_25-08-2026_v1.2.xlsx';sheets=@('01_Onboarding','UI_QA_v1.2','UI_Delta_v1.2')},
  @{path='D:/My Playground/PawMate/docs/product/srs_v033_v034_ui_update_2026-08-25/PawMate_SRS_Phase2_25-08-2026_v1.2.xlsx';sheets=@('13_Health_Hub','14_Notification_Preferences','15_Privacy_Defaults','UI_QA_v1.2','UI_Delta_v1.2')}
)
$results=@()
foreach($b in $books) {
  $archive=[IO.Compression.ZipFile]::OpenRead($b.path)
  try {
    $shared=Read-ZipXml $archive 'xl/sharedStrings.xml'
    $strings=@(); if ($null -ne $shared) { $strings=@($shared.GetElementsByTagName('si')|ForEach-Object { $_.InnerText }) }
    $workbook=Read-ZipXml $archive 'xl/workbook.xml'
    $rels=Read-ZipXml $archive 'xl/_rels/workbook.xml.rels'
    foreach($sheet in $workbook.GetElementsByTagName('sheet')) {
      if ($AllOwners) {
        if ($sheet.name -notmatch '^\d{2}_') { continue }
      } elseif ($sheet.name -notin $b.sheets) { continue }
      $relationId=$sheet.GetAttribute('id','http://schemas.openxmlformats.org/officeDocument/2006/relationships')
      $relationship=@($rels.GetElementsByTagName('Relationship')|Where-Object {$_.Id -eq $relationId})
      if ($relationship.Count -ne 1) { throw 'Ambiguous sheet relationship' }
      $target=$relationship[0].Target
      $entry=if($target.StartsWith('/')){$target.TrimStart('/')}else{'xl/'+$target}
      $xml=Read-ZipXml $archive $entry
      $rows=@($xml.GetElementsByTagName('row')|ForEach-Object {
        $row=$_;$cells=@($row.GetElementsByTagName('c')|ForEach-Object {
          $cell=$_;$v=$cell.GetElementsByTagName('v')
          $value=if($cell.t -eq 's'){$strings[[int]$v[0].InnerText]}elseif($cell.t -eq 'inlineStr'){$cell.GetElementsByTagName('is')[0].InnerText}elseif($v.Count){$v[0].InnerText}else{''}
          if ($value.Trim()) { [ordered]@{address=$cell.r;value=$value} }
        })
        [ordered]@{row=[int]$row.r;cells=$cells}
      })
      $results+=@([ordered]@{workbook=$b.path;sha256=(Get-FileHash -LiteralPath $b.path -Algorithm SHA256).Hash.ToLowerInvariant();sheet=$sheet.name;rows=$rows})
    }
  } finally { $archive.Dispose() }
}
$destination=Join-Path $OutputDirectory $OutputName
if(Test-Path -LiteralPath $destination){throw 'Fresh extract required'}
[IO.File]::WriteAllText($destination,($results|ConvertTo-Json -Depth 15),[Text.UTF8Encoding]::new($false))
[ordered]@{sheets=$results.Count;output=$destination;bytes=(Get-Item -LiteralPath $destination).Length}|ConvertTo-Json
