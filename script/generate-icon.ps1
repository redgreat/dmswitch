# 生成DMSwitch应用图标 (256x256，含多分辨率)
$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Drawing

$projectRoot = Split-Path -Parent $PSScriptRoot
$outputIco = Join-Path $projectRoot "build\icon.ico"
$backupIco = Join-Path $projectRoot "build\icon_original.ico"

if ((Test-Path $outputIco) -and -not (Test-Path $backupIco)) {
    Copy-Item $outputIco $backupIco -Force
}

Write-Host "生成DMSwitch图标(256x256)..." -ForegroundColor Yellow

$size = 256
$bmp = New-Object System.Drawing.Bitmap($size, $size)
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.SmoothingMode = 'HighQuality'
$g.InterpolationMode = 'HighQualityBicubic'
$g.PixelOffsetMode = 'HighQuality'
$g.CompositingQuality = 'HighQuality'

# 圆角渐变背景
$bgRect = New-Object System.Drawing.Rectangle(0, 0, $size, $size)
$bgBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
    $bgRect,
    [System.Drawing.Color]::FromArgb(102, 126, 234),
    [System.Drawing.Color]::FromArgb(118, 75, 162),
    [System.Drawing.Drawing2D.LinearGradientMode]::ForwardDiagonal
)

$cornerSize = 36
$hc = [int]($cornerSize / 2)
$path = New-Object System.Drawing.Drawing2D.GraphicsPath
$path.AddArc(0, 0, $cornerSize, $cornerSize, 180, 90)
$path.AddLine($hc, 0, $size - $hc, 0)
$path.AddArc($size - $cornerSize, 0, $cornerSize, $cornerSize, 270, 90)
$path.AddLine($size, $hc, $size, $size - $hc)
$path.AddArc($size - $cornerSize, $size - $cornerSize, $cornerSize, $cornerSize, 0, 90)
$path.AddLine($size - $hc, $size, $hc, $size)
$path.AddArc(0, $size - $cornerSize, $cornerSize, $cornerSize, 90, 90)
$path.AddLine(0, $size - $hc, 0, $hc)
$path.CloseFigure()
$g.FillPath($bgBrush, $path)
$bgBrush.Dispose()

# 数据库圆柱体
$dbCX = 128
$dbW = 136
$dbH = 44
$dbTop = 40
$dbLeft = $dbCX - [int]($dbW / 2)
$halfEH = [int]($dbH / 2)

$bodyTop = $dbTop + $halfEH
$bottomTop = $dbTop + 80
$line1Y = $bodyTop + 24
$line2Y = $bodyTop + 48

$topRect = New-Object System.Drawing.Rectangle($dbLeft, $dbTop, $dbW, $dbH)
$whiteBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(240, 255, 255, 255))
$g.FillEllipse($whiteBrush, $topRect)

$bodyRect = New-Object System.Drawing.Rectangle($dbLeft, $bodyTop, $dbW, 80)
$g.FillRectangle($whiteBrush, $bodyRect)

$bottomRect = New-Object System.Drawing.Rectangle($dbLeft, $bottomTop, $dbW, $dbH)
$g.FillEllipse($whiteBrush, $bottomRect)

$outlinePen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(150, 255, 255, 255), 1.5)
$g.DrawEllipse($outlinePen, $topRect)
$g.DrawEllipse($outlinePen, $bottomRect)

$linePen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(100, 255, 255, 255), 1.2)
$g.DrawLine($linePen, $dbLeft + 5, $line1Y, $dbLeft + $dbW - 5, $line1Y)
$g.DrawLine($linePen, $dbLeft + 5, $line2Y, $dbLeft + $dbW - 5, $line2Y)

$outlinePen.Dispose()
$linePen.Dispose()
$whiteBrush.Dispose()

# 切换箭头（左 ← 和 右 →）
$arrowBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 255, 220, 100))

$arrowY = 185
$lx = 32
$leftArrow = New-Object System.Drawing.Drawing2D.GraphicsPath
$leftArrow.AddLine($lx, $arrowY)
$leftArrow.AddLine($lx + 32, $arrowY - 16)
$leftArrow.AddLine($lx + 32, $arrowY - 6)
$leftArrow.AddLine($lx + 68, $arrowY - 6)
$leftArrow.AddLine($lx + 68, $arrowY + 6)
$leftArrow.AddLine($lx + 32, $arrowY + 6)
$leftArrow.AddLine($lx + 32, $arrowY + 16)
$leftArrow.CloseFigure()
$g.FillPath($arrowBrush, $leftArrow)

$rx = 224
$rightArrow = New-Object System.Drawing.Drawing2D.GraphicsPath
$rightArrow.AddLine($rx, $arrowY)
$rightArrow.AddLine($rx - 32, $arrowY - 16)
$rightArrow.AddLine($rx - 32, $arrowY - 6)
$rightArrow.AddLine($rx - 68, $arrowY - 6)
$rightArrow.AddLine($rx - 68, $arrowY + 6)
$rightArrow.AddLine($rx - 32, $arrowY + 6)
$rightArrow.AddLine($rx - 32, $arrowY + 16)
$rightArrow.CloseFigure()
$g.FillPath($arrowBrush, $rightArrow)

$arrowBrush.Dispose()
$leftArrow.Dispose()
$rightArrow.Dispose()

# 底部文字
$textBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 255, 255))
$textFont = New-Object System.Drawing.Font("Segoe UI", 16, [System.Drawing.FontStyle]::Bold)
$textSize = $g.MeasureString("DMS", $textFont)
$textX = [int](($size - $textSize.Width) / 2)
$g.DrawString("DMS", $textFont, $textBrush, $textX, 222)
$textBrush.Dispose()
$textFont.Dispose()

$path.Dispose()
$g.Dispose()

# 生成多分辨率ICO
Write-Host "生成多分辨率ICO(16/24/32/48/64/128/256)..." -ForegroundColor Yellow

$iconSizes = @(16, 24, 32, 48, 64, 128, 256)
$images = @()
foreach ($s in $iconSizes) {
    $resized = New-Object System.Drawing.Bitmap($s, $s)
    $gr = [System.Drawing.Graphics]::FromImage($resized)
    $gr.InterpolationMode = 'HighQualityBicubic'
    $gr.SmoothingMode = 'HighQuality'
    $gr.DrawImage($bmp, 0, 0, $s, $s)
    $gr.Dispose()
    $images += $resized
}
$bmp.Dispose()

$fs = New-Object System.IO.FileStream($outputIco, [System.IO.FileMode]::Create)
$writer = New-Object System.IO.BinaryWriter($fs)
$writer.Write([int16]0)
$writer.Write([int16]1)
$writer.Write([int16]$images.Count)
$dataOffset = 6 + 16 * $images.Count
$dataArray = @()

foreach ($img in $images) {
    $ms = New-Object System.IO.MemoryStream
    $img.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png)
    $bytes = $ms.ToArray()
    $ms.Dispose()
    $w = if ($img.Width -ge 256) { 0 } else { $img.Width }
    $h = if ($img.Height -ge 256) { 0 } else { $img.Height }
    $writer.Write([byte]$w)
    $writer.Write([byte]$h)
    $writer.Write([byte]0)
    $writer.Write([byte]0)
    $writer.Write([int16]1)
    $writer.Write([int16]32)
    $writer.Write([int32]$bytes.Length)
    $writer.Write([int32]$dataOffset)
    $dataArray += $bytes
    $dataOffset += $bytes.Length
    $img.Dispose()
}

foreach ($data in $dataArray) { $writer.Write($data) }
$writer.Flush()
$writer.Close()

Write-Host "图标已生成: build/icon.ico" -ForegroundColor Green
