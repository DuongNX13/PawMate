[CmdletBinding()]
param(
    [Parameter(Mandatory = $false)]
    [string]$RepoRoot,
    [switch]$Write
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

if ([string]::IsNullOrWhiteSpace($RepoRoot)) {
    $RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
}

function Get-ViewportSize {
    param([Parameter(Mandatory = $true)][string]$Viewport)

    $parts = $Viewport -split 'x'
    if ($parts.Count -ne 2) {
        throw "Invalid viewport '$Viewport'. Expected <width>x<height>."
    }
    return [PSCustomObject]@{ Width = [int]$parts[0]; Height = [int]$parts[1] }
}

Add-Type -AssemblyName System.Drawing
Add-Type -TypeDefinition @'
using System;
using System.Drawing;
using System.Drawing.Imaging;

public static class PawMateResponsivePixelMetrics
{
    public static string Compare(string figmaPath, string runtimePath)
    {
        using (var figmaSource = new Bitmap(figmaPath))
        using (var runtimeSource = new Bitmap(runtimePath))
        {
            if (figmaSource.Width != runtimeSource.Width || figmaSource.Height != runtimeSource.Height)
                throw new ArgumentException("Cannot compare images with different dimensions.");

            using (var figma = new Bitmap(figmaSource.Width, figmaSource.Height, PixelFormat.Format32bppArgb))
            using (var runtime = new Bitmap(runtimeSource.Width, runtimeSource.Height, PixelFormat.Format32bppArgb))
            {
                using (var graphics = Graphics.FromImage(figma)) graphics.DrawImageUnscaled(figmaSource, 0, 0);
                using (var graphics = Graphics.FromImage(runtime)) graphics.DrawImageUnscaled(runtimeSource, 0, 0);

                var rectangle = new Rectangle(0, 0, figma.Width, figma.Height);
                var figmaData = figma.LockBits(rectangle, ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);
                var runtimeData = runtime.LockBits(rectangle, ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);
                try
                {
                    var pixels = figma.Width * figma.Height;
                    var figmaBytes = new byte[Math.Abs(figmaData.Stride) * figma.Height];
                    var runtimeBytes = new byte[Math.Abs(runtimeData.Stride) * runtime.Height];
                    System.Runtime.InteropServices.Marshal.Copy(figmaData.Scan0, figmaBytes, 0, figmaBytes.Length);
                    System.Runtime.InteropServices.Marshal.Copy(runtimeData.Scan0, runtimeBytes, 0, runtimeBytes.Length);

                    double absoluteDifference = 0;
                    double squaredDifference = 0;
                    var exactPixels = 0;
                    var withinEightPixels = 0;
                    for (var y = 0; y < figma.Height; y++)
                    {
                        for (var x = 0; x < figma.Width; x++)
                        {
                            var figmaIndex = y * figmaData.Stride + x * 4;
                            var runtimeIndex = y * runtimeData.Stride + x * 4;
                            var exactPixel = true;
                            var withinEight = true;
                            for (var channel = 0; channel < 3; channel++)
                            {
                                var difference = Math.Abs(figmaBytes[figmaIndex + channel] - runtimeBytes[runtimeIndex + channel]);
                                absoluteDifference += difference;
                                squaredDifference += difference * difference;
                                if (difference != 0) exactPixel = false;
                                if (difference > 8) withinEight = false;
                            }
                            if (exactPixel) exactPixels++;
                            if (withinEight) withinEightPixels++;
                        }
                    }

                    return String.Format(
                        System.Globalization.CultureInfo.InvariantCulture,
                        "{0:F4},{1:F4},{2:F4},{3:F4}",
                        absoluteDifference / (pixels * 3),
                        Math.Sqrt(squaredDifference / (pixels * 3)),
                        100.0 * exactPixels / pixels,
                        100.0 * withinEightPixels / pixels);
                }
                finally
                {
                    figma.UnlockBits(figmaData);
                    runtime.UnlockBits(runtimeData);
                }
            }
        }
    }
}
'@ -ReferencedAssemblies System.Drawing

$reports = Join-Path $RepoRoot 'output-evidence\ui-conformance-20260803\reports'
$figmaRoot = Join-Path $RepoRoot 'output-evidence\ui-conformance-20260803\figma-v032'
$runtimeRoot = Join-Path $RepoRoot 'mobile\test\visual\goldens'
$mapping = @(
    @{ ScreenId = 'P1-01'; Viewport = '360x800'; Runtime = 'day13\p1-01-onboarding-360x800.png' },
    @{ ScreenId = 'P1-01'; Viewport = '412x915'; Runtime = 'day13\p1-01-onboarding-412x915.png' },
    @{ ScreenId = 'P1-01'; Viewport = '430x932'; Runtime = 'day13\p1-01-onboarding-430x932.png' },
    @{ ScreenId = 'P1-07'; Viewport = '360x800'; Runtime = 'day19\p1-07-home-360x800.png' },
    @{ ScreenId = 'P1-07'; Viewport = '412x915'; Runtime = 'day19\p1-07-home-412x915.png' },
    @{ ScreenId = 'P1-07'; Viewport = '430x932'; Runtime = 'day19\p1-07-home-430x932.png' },
    @{ ScreenId = 'P1-08'; Viewport = '360x800'; Runtime = 'day23\p1-08-vet-map-bottom-sheet-360x800.png' },
    @{ ScreenId = 'P1-08'; Viewport = '412x915'; Runtime = 'day23\p1-08-vet-map-bottom-sheet-412x915.png' },
    @{ ScreenId = 'P1-08'; Viewport = '430x932'; Runtime = 'day23\p1-08-vet-map-bottom-sheet-430x932.png' },
    @{ ScreenId = 'P1-12'; Viewport = '360x800'; Runtime = 'day27\p1-12-health-timeline-360x800.png' },
    @{ ScreenId = 'P1-12'; Viewport = '412x915'; Runtime = 'day27\p1-12-health-timeline-412x915.png' },
    @{ ScreenId = 'P1-12'; Viewport = '430x932'; Runtime = 'day27\p1-12-health-timeline-430x932.png' },
    @{ ScreenId = 'P1-16'; Viewport = '360x800'; Runtime = 'day19\p1-16-profile-360x800.png' },
    @{ ScreenId = 'P1-16'; Viewport = '412x915'; Runtime = 'day19\p1-16-profile-412x915.png' },
    @{ ScreenId = 'P1-16'; Viewport = '430x932'; Runtime = 'day19\p1-16-profile-430x932.png' },
    @{ ScreenId = 'P2-01'; Viewport = '360x800'; Runtime = 'ui-v031-rescue\rescue-staged-360x800.png' },
    @{ ScreenId = 'P2-01'; Viewport = '412x915'; Runtime = 'ui-v031-rescue\rescue-staged-412x915.png' },
    @{ ScreenId = 'P2-01'; Viewport = '430x932'; Runtime = 'ui-v031-rescue\rescue-staged-430x932.png' },
    @{ ScreenId = 'P2-12'; Viewport = '360x800'; Runtime = 'day55\p2-12-shelter-chat-360x800.png' },
    @{ ScreenId = 'P2-12'; Viewport = '412x915'; Runtime = 'day55\p2-12-shelter-chat-412x915.png' },
    @{ ScreenId = 'P2-12'; Viewport = '430x932'; Runtime = 'day55\p2-12-shelter-chat-430x932.png' }
)

if ($mapping.Count -ne 21) { throw "Expected 21 approved responsive proof rows, found $($mapping.Count)." }

$proofs = foreach ($entry in $mapping) {
    $proofId = "W3-RESP-$($entry.ScreenId)-$($entry.Viewport)"
    $figmaPath = Join-Path $figmaRoot "$proofId.png"
    $runtimePath = Join-Path $runtimeRoot $entry.Runtime
    foreach ($path in @($figmaPath, $runtimePath)) {
        if (-not (Test-Path -LiteralPath $path -PathType Leaf)) { throw "Required responsive evidence file is missing: $path" }
    }
    $viewport = Get-ViewportSize $entry.Viewport
    $figmaImage = [System.Drawing.Image]::FromFile($figmaPath)
    $runtimeImage = [System.Drawing.Image]::FromFile($runtimePath)
    try {
        if ($figmaImage.Width -ne $viewport.Width -or $figmaImage.Height -ne $viewport.Height -or $runtimeImage.Width -ne $viewport.Width -or $runtimeImage.Height -ne $viewport.Height) {
            throw "Viewport dimension mismatch for $proofId."
        }
    }
    finally {
        $figmaImage.Dispose()
        $runtimeImage.Dispose()
    }
    $mae, $rmse, $exactPixelPct, $withinEightPixelPct = [PawMateResponsivePixelMetrics]::Compare($figmaPath, $runtimePath).Split(',')
    [PSCustomObject]@{
        ProofId = $proofId
        ScreenId = $entry.ScreenId
        Viewport = $entry.Viewport
        FigmaPath = $figmaPath
        RuntimePath = $runtimePath
        Mae = $mae
        Rmse = $rmse
        ExactPixelPct = $exactPixelPct
        WithinEightPixelPct = $withinEightPixelPct
        Verdict = if ([double]$mae -le 8) { 'PASS_VISUAL_PARITY' } else { 'FAIL_VISUAL_PARITY' }
    }
}

$passingProofs = @($proofs | Where-Object { $_.Verdict -eq 'PASS_VISUAL_PARITY' })
$failedProofs = @($proofs | Where-Object { $_.Verdict -eq 'FAIL_VISUAL_PARITY' })
if ($passingProofs.Count -ne 0) {
    throw 'Unexpected responsive visual PASS. Review the thresholds before writing an evidence update.'
}

$summary = [PSCustomObject]@{
    approvedRows = $proofs.Count
    exactViewportRuntimeGoldens = $proofs.Count
    failVisualParity = $failedProofs.Count
    maxMae = [double](($proofs | Measure-Object -Property Mae -Maximum).Maximum)
    minMae = [double](($proofs | Measure-Object -Property Mae -Minimum).Minimum)
}

if (-not $Write) {
    $summary | ConvertTo-Json -Depth 4
    Write-Output 'Dry run only. Re-run with -Write after reviewing this result.'
    return
}

$coveragePath = Join-Path $reports 'responsive-runtime-visual-coverage.csv'
$coverageRows = $proofs | ForEach-Object {
    [PSCustomObject]@{
        proof_id = $_.ProofId
        screen_id = $_.ScreenId
        viewport = $_.Viewport
        exact_runtime_visual = $_.RuntimePath
        alternate_runtime_visual = ''
        status = 'EXACT_VIEWPORT_CANDIDATE'
    }
}
$coverageRows | ConvertTo-Csv -NoTypeInformation | Set-Content -LiteralPath $coveragePath -Encoding utf8

$metricsPath = Join-Path $reports 'responsive-pixel-metrics.csv'
$metricsRows = $proofs | ForEach-Object {
    [PSCustomObject]@{
        proof_id = $_.ProofId
        screen_id = $_.ScreenId
        viewport = $_.Viewport
        figma_path = $_.FigmaPath
        runtime_path = $_.RuntimePath
        coverage_status = 'EXACT_VIEWPORT_CANDIDATE'
        metric_status = 'OK'
        mae = $_.Mae
        rmse = $_.Rmse
        exact_pixel_pct = $_.ExactPixelPct
        within8_pixel_pct = $_.WithinEightPixelPct
        verdict = $_.Verdict
    }
}
$metricsRows | ConvertTo-Csv -NoTypeInformation | Set-Content -LiteralPath $metricsPath -Encoding utf8

$traceabilityPath = Join-Path $reports 'ui-77-row-traceability.csv'
$traceability = Import-Csv -LiteralPath $traceabilityPath
$traceIndex = @{}
foreach ($proof in $proofs) { $traceIndex[$proof.ProofId] = $proof }
$updatedTraceRows = 0
foreach ($row in $traceability) {
    if ($traceIndex.ContainsKey($row.proof_id)) {
        $proof = $traceIndex[$row.proof_id]
        $row.runtime_artifact = $proof.RuntimePath
        $row.runtime_evidence_class = 'EXACT_VIEWPORT_GOLDEN'
        $row.mae = $proof.Mae
        $row.verdict = $proof.Verdict
        $row.reason = 'MAE > 8; exact runtime capture exists but visual/fixture remediation is still required'
        $updatedTraceRows++
    }
}
if ($updatedTraceRows -ne 21) { throw "Expected to update 21 traceability rows, updated $updatedTraceRows." }
$traceability | ConvertTo-Csv -NoTypeInformation | Set-Content -LiteralPath $traceabilityPath -Encoding utf8

[PSCustomObject]@{
    status = 'UPDATED'
    summary = $summary
    outputs = @($coveragePath, $metricsPath, $traceabilityPath)
} | ConvertTo-Json -Depth 5
