# Rebuilds every logo PNG from assets/brand/logo-mark.svg (needs ImageMagick 7: `magick`).
# Run from the repo root:  powershell -File scripts/make-logo.ps1
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
$svg = Join-Path $root 'assets/brand/logo-mark.svg'
$a = Join-Path $root 'assets'
$ink = '#0A0A0A'
$paper = '#F5F5F5'

function Invoke-Magick {
  & magick @args
  if ($LASTEXITCODE -ne 0) { throw "magick failed: $args" }
}

# The mark in one colour, `size` px wide, centred on a transparent `canvas` square.
function New-Mark([string]$out, [string]$colour, [int]$size, [int]$canvas) {
  Invoke-Magick -background none -density 192 $svg -resize "${size}x${size}" -fill $colour -colorize 100 -gravity center -extent "${canvas}x${canvas}" -depth 8 "PNG32:$out"
}

# In-app logo (tinted by the theme) and the native launch screen: edge to edge.
New-Mark "$a/brand/logo-mark.png" $ink 1024 1024
New-Mark "$a/splash-icon.png" $ink 1024 1024
New-Mark "$a/splash-icon-dark.png" $paper 1024 1024

# Launcher icon. Android crops adaptive icons to a circle/squircle: 440 px keeps the mark inside the safe zone.
New-Mark "$a/adaptive-icon.png" '#FFFFFF' 440 1024
New-Mark "$a/adaptive-monochrome.png" '#FFFFFF' 440 1024
Invoke-Magick -size 1024x1024 -define 'gradient:angle=135' 'gradient:#303030-#050505' -depth 8 "PNG24:$a/adaptive-background.png"
Invoke-Magick "$a/adaptive-background.png" '(' "$a/adaptive-icon.png" -gravity center -crop 720x720+0+0 +repage -resize 1024x1024 ')' -composite -depth 8 "PNG24:$a/icon.png"

# Status bar icon: Android uses only the transparency.
New-Mark "$a/notification-icon.png" '#FFFFFF' 80 96
Write-Output 'Logo files rebuilt.'
