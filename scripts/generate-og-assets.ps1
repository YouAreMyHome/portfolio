param(
  [Parameter(Mandatory = $true)]
  [string]$SourceImage,
  [string]$OutDir = (Join-Path $PSScriptRoot '..\public')
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

Add-Type -AssemblyName System.Drawing

function New-RoundedRectPath {
  param(
    [float]$X,
    [float]$Y,
    [float]$Width,
    [float]$Height,
    [float]$Radius
  )
  $path = New-Object System.Drawing.Drawing2D.GraphicsPath
  $d = [Math]::Min($Radius * 2, [Math]::Min($Width, $Height))
  if ($d -le 0) {
    $path.AddRectangle([System.Drawing.RectangleF]::new($X, $Y, $Width, $Height))
    return $path
  }
  $path.AddArc($X, $Y, $d, $d, 180, 90)
  $path.AddArc($X + $Width - $d, $Y, $d, $d, 270, 90)
  $path.AddArc($X + $Width - $d, $Y + $Height - $d, $d, $d, 0, 90)
  $path.AddArc($X, $Y + $Height - $d, $d, $d, 90, 90)
  $path.CloseFigure()
  return $path
}

function Draw-CoverCroppedImage {
  param(
    [System.Drawing.Graphics]$Graphics,
    [System.Drawing.Image]$Image,
    [System.Drawing.RectangleF]$DestRect,
    [float]$Zoom = 1.0
  )
  $srcRatio = $Image.Width / [double]$Image.Height
  $dstRatio = $DestRect.Width / [double]$DestRect.Height

  if ($srcRatio -gt $dstRatio) {
    $cropH = $Image.Height / $Zoom
    $cropW = $cropH * $dstRatio
  } else {
    $cropW = $Image.Width / $Zoom
    $cropH = $cropW / $dstRatio
  }

  $cropX = ($Image.Width - $cropW) / 2.0
  $cropY = ($Image.Height - $cropH) / 2.0

  $srcRect = [System.Drawing.RectangleF]::new([float]$cropX, [float]$cropY, [float]$cropW, [float]$cropH)
  $Graphics.DrawImage($Image, $DestRect, $srcRect, [System.Drawing.GraphicsUnit]::Pixel)
}

if (-not (Test-Path -LiteralPath $SourceImage)) {
  throw "Source image not found: $SourceImage"
}

New-Item -ItemType Directory -Force -Path $OutDir | Out-Null
$resolvedOutDir = (Resolve-Path -LiteralPath $OutDir).Path

$srcImg = [System.Drawing.Image]::FromFile((Resolve-Path -LiteralPath $SourceImage).Path)

try {
  # =========================================================================
  # 1. Website Thumbnail (1280x720) — Pure 3D Room Diorama Showcase
  # =========================================================================
  $thumbW = 1280
  $thumbH = 720
  $thumbBmp = New-Object System.Drawing.Bitmap($thumbW, $thumbH, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $gThumb = [System.Drawing.Graphics]::FromImage($thumbBmp)
  try {
    $gThumb.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $gThumb.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $gThumb.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $gThumb.Clear([System.Drawing.ColorTranslator]::FromHtml('#f3efe7'))

    Draw-CoverCroppedImage -Graphics $gThumb -Image $srcImg -DestRect ([System.Drawing.RectangleF]::new(0, 0, $thumbW, $thumbH)) -Zoom 1.12

    $thumbPath = Join-Path $resolvedOutDir 'thumbnail.png'
    $thumbBmp.Save($thumbPath, [System.Drawing.Imaging.ImageFormat]::Png)
  } finally {
    $gThumb.Dispose()
    $thumbBmp.Dispose()
  }

  # =========================================================================
  # 2. Open Graph Social Image (1200x630) — Warm Architectural Studio Card
  # =========================================================================
  $ogW = 1200
  $ogH = 630
  $ogBmp = New-Object System.Drawing.Bitmap($ogW, $ogH, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [System.Drawing.Graphics]::FromImage($ogBmp)
  try {
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::ClearTypeGridFit

    # Warm cream canvas
    $bgColor = [System.Drawing.ColorTranslator]::FromHtml('#f3efe7')
    $g.Clear($bgColor)

    # Subtle architectural grid
    $gridPen = New-Object System.Drawing.Pen([System.Drawing.ColorTranslator]::FromHtml('#e7e0d4'), 1)
    try {
      for ($gx = 40; $gx -lt $ogW; $gx += 40) {
        $g.DrawLine($gridPen, $gx, 0, $gx, $ogH)
      }
      for ($gy = 40; $gy -lt $ogH; $gy += 40) {
        $g.DrawLine($gridPen, 0, $gy, $ogW, $gy)
      }
    } finally {
      $gridPen.Dispose()
    }

    # Top terracotta accent strip
    $accentBrush = New-Object System.Drawing.SolidBrush([System.Drawing.ColorTranslator]::FromHtml('#c25934'))
    try {
      $g.FillRectangle($accentBrush, 0, 0, $ogW, 6)
    } finally {
      $accentBrush.Dispose()
    }

    $sf = [System.Drawing.StringFormat]::GenericTypographic
    $darkBrush = New-Object System.Drawing.SolidBrush([System.Drawing.ColorTranslator]::FromHtml('#1c1917'))
    $terracottaBrush = New-Object System.Drawing.SolidBrush([System.Drawing.ColorTranslator]::FromHtml('#c25934'))
    $dotTerraBrush = New-Object System.Drawing.SolidBrush([System.Drawing.ColorTranslator]::FromHtml('#e0714b'))
    $slateBrush = New-Object System.Drawing.SolidBrush([System.Drawing.ColorTranslator]::FromHtml('#44403c'))
    $mutedBrush = New-Object System.Drawing.SolidBrush([System.Drawing.ColorTranslator]::FromHtml('#57534e'))
    $softMutedBrush = New-Object System.Drawing.SolidBrush([System.Drawing.ColorTranslator]::FromHtml('#78716c'))
    $whiteBrush = New-Object System.Drawing.SolidBrush([System.Drawing.ColorTranslator]::FromHtml('#faf7f2'))
    $chipFillBrush = New-Object System.Drawing.SolidBrush([System.Drawing.ColorTranslator]::FromHtml('#fbf8f3'))
    $chipBorderPen = New-Object System.Drawing.Pen([System.Drawing.ColorTranslator]::FromHtml('#d6cfc2'), 1.5)
    $dividerPen = New-Object System.Drawing.Pen([System.Drawing.ColorTranslator]::FromHtml('#dfd6c7'), 1.2)
    $emeraldBrush = New-Object System.Drawing.SolidBrush([System.Drawing.ColorTranslator]::FromHtml('#10b981'))

    $fontBadge = New-Object System.Drawing.Font('Segoe UI', 10, [System.Drawing.FontStyle]::Bold)
    $fontTitle = New-Object System.Drawing.Font('Segoe UI', 34, [System.Drawing.FontStyle]::Bold)
    $fontAuthor = New-Object System.Drawing.Font('Segoe UI', 17, [System.Drawing.FontStyle]::Bold)
    $fontRole = New-Object System.Drawing.Font('Segoe UI', 16, [System.Drawing.FontStyle]::Regular)
    $fontDesc = New-Object System.Drawing.Font('Segoe UI', 13.5, [System.Drawing.FontStyle]::Regular)
    $fontChip = New-Object System.Drawing.Font('Segoe UI', 10.5, [System.Drawing.FontStyle]::Bold)
    $fontDomain = New-Object System.Drawing.Font('Consolas', 15, [System.Drawing.FontStyle]::Bold)
    $fontLocation = New-Object System.Drawing.Font('Segoe UI', 12, [System.Drawing.FontStyle]::Regular)
    $fontFloat = New-Object System.Drawing.Font('Segoe UI', 9.5, [System.Drawing.FontStyle]::Bold)

    try {
      $leftX = 56

      # 1) Top dark pill badge
      $badgeText = 'INTERACTIVE 3D PORTFOLIO'
      $badgeSize = $g.MeasureString($badgeText, $fontBadge, 400, $sf)
      $badgeW = $badgeSize.Width + 40
      $badgeH = 30
      $badgePath = New-RoundedRectPath -X $leftX -Y 60 -Width $badgeW -Height $badgeH -Radius 15
      $g.FillPath($darkBrush, $badgePath)
      $badgePath.Dispose()
      $g.FillEllipse($dotTerraBrush, $leftX + 13, 60 + 11, 8, 8)
      $g.DrawString($badgeText, $fontBadge, $whiteBrush, $leftX + 27, 60 + 6, $sf)

      # 2) Main headline
      $g.DrawString("Góc Nhỏ Của Nghĩa", $fontTitle, $darkBrush, $leftX - 2, 114, $sf)

      # 3) Author & Role line
      $authorText = 'Lê Trọng Nghĩa'
      $roleText = '  •  Full-stack & 3D Developer'
      $authorSize = $g.MeasureString($authorText, $fontAuthor, 400, $sf)
      $g.DrawString($authorText, $fontAuthor, $terracottaBrush, $leftX, 188, $sf)
      $g.DrawString($roleText, $fontRole, $slateBrush, $leftX + $authorSize.Width + 2, 189, $sf)

      # 4) Concise tagline
      $descText = "Khám phá phòng làm việc 3D tương tác, hệ điều hành Widow 11 OS, trợ lý AI Gemini và 5 game retro."
      $descRect = [System.Drawing.RectangleF]::new($leftX, 236, 505, 84)
      $g.DrawString($descText, $fontDesc, $mutedBrush, $descRect)

      # 5) Feature pills (wrapped neatly into clean rows)
      $chips = @('Three.js 3D', 'Widow 11 OS', 'Gemini AI', 'Quick-CV 2D')
      $chipX = [float]$leftX
      $chipY = [float]342
      $chipMaxX = [float]($leftX + 510)
      $chipH = [float]34
      $chipGap = [float]10

      foreach ($chip in $chips) {
        $sz = $g.MeasureString($chip, $fontChip, 300, $sf)
        $cw = [float]($sz.Width + 28)
        if (($chipX + $cw) -gt $chipMaxX) {
          $chipX = [float]$leftX
          $chipY += $chipH + 10
        }
        $cPath = New-RoundedRectPath -X $chipX -Y $chipY -Width $cw -Height $chipH -Radius 10
        $g.FillPath($chipFillBrush, $cPath)
        $g.DrawPath($chipBorderPen, $cPath)
        $cPath.Dispose()
        $g.DrawString($chip, $fontChip, $darkBrush, $chipX + 14, $chipY + 8, $sf)
        $chipX += $cw + $chipGap
      }

      # 6) Bottom divider & domain status bar
      $g.DrawLine($dividerPen, $leftX, 496, $leftX + 495, 496)
      $g.FillEllipse($emeraldBrush, $leftX, 526, 10, 10)
      $domainText = 'www.nghiaroom.cv'
      $domainSize = $g.MeasureString($domainText, $fontDomain, 300, $sf)
      $g.DrawString($domainText, $fontDomain, $darkBrush, $leftX + 18, 520, $sf)
      $g.DrawString('  •  TP.HCM, Việt Nam', $fontLocation, $softMutedBrush, $leftX + 18 + $domainSize.Width + 4, 523, $sf)

      # 7) Right showcase card with 3D room art
      $cardX = [float]598
      $cardY = [float]54
      $cardW = [float]548
      $cardH = [float]522

      # Soft studio drop shadow
      $shadowBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(32, 28, 25, 23))
      $shadowPath = New-RoundedRectPath -X ($cardX + 8) -Y ($cardY + 12) -Width $cardW -Height $cardH -Radius 24
      $g.FillPath($shadowBrush, $shadowPath)
      $shadowPath.Dispose()
      $shadowBrush.Dispose()

      # Card frame
      $framePath = New-RoundedRectPath -X $cardX -Y $cardY -Width $cardW -Height $cardH -Radius 24
      $framePen = New-Object System.Drawing.Pen([System.Drawing.ColorTranslator]::FromHtml('#d6cfc2'), 2)
      $g.FillPath($chipFillBrush, $framePath)
      $g.DrawPath($framePen, $framePath)
      $framePath.Dispose()
      $framePen.Dispose()

      # Clipped rounded artwork inside card
      $pad = [float]12
      $innerX = $cardX + $pad
      $innerY = $cardY + $pad
      $innerW = $cardW - ($pad * 2)
      $innerH = $cardH - ($pad * 2)
      $innerPath = New-RoundedRectPath -X $innerX -Y $innerY -Width $innerW -Height $innerH -Radius 16

      $savedState = $g.Save()
      $g.SetClip($innerPath)
      $innerRect = [System.Drawing.RectangleF]::new($innerX, $innerY, $innerW, $innerH)
      Draw-CoverCroppedImage -Graphics $g -Image $srcImg -DestRect $innerRect -Zoom 0.96
      $g.Restore($savedState)
      $innerPath.Dispose()

      # Subtle floating live indicator pill on bottom-right of showcase card
      $floatText = '60 FPS WebGL • Live Interactive'
      $floatSize = $g.MeasureString($floatText, $fontFloat, 300, $sf)
      $floatW = [float]($floatSize.Width + 28)
      $floatH = [float]26
      $floatX = $innerX + $innerW - $floatW - 14
      $floatY = $innerY + $innerH - $floatH - 14
      $floatBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(228, 28, 25, 23))
      $floatPath = New-RoundedRectPath -X $floatX -Y $floatY -Width $floatW -Height $floatH -Radius 13
      $g.FillPath($floatBrush, $floatPath)
      $g.FillEllipse($emeraldBrush, $floatX + 10, $floatY + 9, 7, 7)
      $g.DrawString($floatText, $fontFloat, $whiteBrush, $floatX + 22, $floatY + 5, $sf)
      $floatPath.Dispose()
      $floatBrush.Dispose()

      $ogPath = Join-Path $resolvedOutDir 'og-image.png'
      $ogBmp.Save($ogPath, [System.Drawing.Imaging.ImageFormat]::Png)
    } finally {
      $darkBrush.Dispose()
      $terracottaBrush.Dispose()
      $dotTerraBrush.Dispose()
      $slateBrush.Dispose()
      $mutedBrush.Dispose()
      $softMutedBrush.Dispose()
      $whiteBrush.Dispose()
      $chipFillBrush.Dispose()
      $chipBorderPen.Dispose()
      $dividerPen.Dispose()
      $emeraldBrush.Dispose()
      $fontBadge.Dispose()
      $fontTitle.Dispose()
      $fontAuthor.Dispose()
      $fontRole.Dispose()
      $fontDesc.Dispose()
      $fontChip.Dispose()
      $fontDomain.Dispose()
      $fontLocation.Dispose()
      $fontFloat.Dispose()
    }
  } finally {
    $g.Dispose()
    $ogBmp.Dispose()
  }
} finally {
  $srcImg.Dispose()
}

Write-Output "Generated thumbnail.png (1280x720) and og-image.png (1200x630) in $resolvedOutDir"
