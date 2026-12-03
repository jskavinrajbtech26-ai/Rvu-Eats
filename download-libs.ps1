# Downloads the libraries RVU Eats uses into the vendor\ folder and points index.html at them.
# Run ONCE from the project folder while connected to the internet:
#   powershell -ExecutionPolicy Bypass -File .\download-libs.ps1
# After this, the site loads its libraries from your own folder.

$ErrorActionPreference = 'Stop'

$libs = @(
  @{ url = 'https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css'; file = 'bootstrap.min.css' },
  @{ url = 'https://cdnjs.cloudflare.com/ajax/libs/react/18.3.1/umd/react.production.min.js'; file = 'react.production.min.js' },
  @{ url = 'https://cdnjs.cloudflare.com/ajax/libs/react-dom/18.3.1/umd/react-dom.production.min.js'; file = 'react-dom.production.min.js' },
  @{ url = 'https://cdnjs.cloudflare.com/ajax/libs/babel-standalone/7.25.6/babel.min.js'; file = 'babel.min.js' },
  @{ url = 'https://cdn.jsdelivr.net/npm/lucide@0.383.0/dist/umd/lucide.min.js'; file = 'lucide.min.js' }
)

$indexPath = Join-Path (Get-Location) 'index.html'
if (-not (Test-Path $indexPath)) {
  Write-Host 'index.html not found. Run this script from the rvu-eats folder.' -ForegroundColor Red
  exit 1
}

New-Item -ItemType Directory -Force -Path 'vendor' | Out-Null

# Read and write as UTF-8 so the em dashes and ellipses in index.html are not corrupted.
$utf8 = New-Object System.Text.UTF8Encoding($false)
$html = [System.IO.File]::ReadAllText($indexPath, $utf8)

foreach ($lib in $libs) {
  $dest = Join-Path 'vendor' $lib.file
  Write-Host "Downloading $($lib.file) ..."
  Invoke-WebRequest -Uri $lib.url -OutFile $dest -UseBasicParsing
  if ((Get-Item $dest).Length -lt 1000) {
    Write-Host "Download of $($lib.file) looks too small. Check your internet connection and run again." -ForegroundColor Red
    exit 1
  }
  $html = $html.Replace($lib.url, "vendor/$($lib.file)")
}

[System.IO.File]::WriteAllText($indexPath, $html, $utf8)
Write-Host ''
Write-Host 'Done. Libraries are in the vendor folder and index.html now uses them.' -ForegroundColor Green
Write-Host 'Start the site with: python -m http.server 8000'
