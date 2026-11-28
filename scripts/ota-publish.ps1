param(
  [string]$Version = ""
)

$ErrorActionPreference = 'Stop'

$projectRoot = Split-Path -Parent $PSScriptRoot
Push-Location $projectRoot

try {
  # 1. Read OTA_GITHUB_REPO from src/game/ota.ts
  $otaFile = Get-Content "$projectRoot\src\game\ota.ts" -Raw
  if ($otaFile -match "OTA_GITHUB_REPO\s*=\s*'([^']+)'") {
    $repo = $Matches[1]
  } else {
    throw "src/game/ota.ts icinde OTA_GITHUB_REPO bulunamadi."
  }
  if ($repo -like "*__OTA_GITHUB_REPO__*") {
    throw "OTA_GITHUB_REPO henuz ayarlanmamis! Once GitHub repo baglantisini tamamlayin."
  }

  # 2. Check gh auth
  gh auth status | Out-Null
  if ($LASTEXITCODE -ne 0) {
    throw "GitHub CLI girisi yapilmamis. Lutfen once 'gh auth login' calistirin."
  }

  # 3. Determine & bump version in package.json
  $pkgPath = "$projectRoot\package.json"
  $pkg = Get-Content $pkgPath -Raw | ConvertFrom-Json
  if ([string]::IsNullOrWhiteSpace($Version)) {
    $parts = $pkg.version.Split('.')
    $patch = ([int]$parts[2]) + 1
    $newVersion = "$($parts[0]).$($parts[1]).$patch"
  } else {
    $newVersion = $Version.TrimStart('v', 'V')
  }

  $pkg.version = $newVersion
  $utf8NoBom = New-Object System.Text.UTF8Encoding($false)
  [System.IO.File]::WriteAllText($pkgPath, ($pkg | ConvertTo-Json -Depth 10) + "`n", $utf8NoBom)
  Write-Host "[1/3] Surum guncellendi: v$newVersion" -ForegroundColor Cyan

  # 4. Build dist/
  Write-Host "[2/3] Web paketi derleniyor..." -ForegroundColor Cyan
  npm run build
  if ($LASTEXITCODE -ne 0) { throw "Build basarisiz!" }

  # 5. Zip dist/ contents with POSIX '/' separators (Android-safe)
  $zipPath = "$projectRoot\bundle.zip"
  if (Test-Path $zipPath) { Remove-Item -Force $zipPath }
  Add-Type -AssemblyName System.IO.Compression
  Add-Type -AssemblyName System.IO.Compression.FileSystem
  $distFull = (Resolve-Path "$projectRoot\dist").Path
  $zip = [System.IO.Compression.ZipFile]::Open($zipPath, [System.IO.Compression.ZipArchiveMode]::Create)
  try {
    Get-ChildItem -Path $distFull -Recurse -File | ForEach-Object {
      $rel = $_.FullName.Substring($distFull.Length + 1).Replace('\', '/')
      [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $_.FullName, $rel, [System.IO.Compression.CompressionLevel]::Optimal) | Out-Null
    }
  } finally {
    $zip.Dispose()
  }

  # 6. Compute SHA-256 checksum & upload GitHub Release
  $sha256 = (Get-FileHash -Path $zipPath -Algorithm SHA256).Hash.ToLower()
  Write-Host "[3/3] GitHub Release yayinlaniyor ($repo -> v$newVersion, sha256=$sha256)..." -ForegroundColor Cyan
  gh release create "v$newVersion" $zipPath --repo $repo --title "Kupa Kralligi v$newVersion" --notes "Otomatik OTA guncellemesi v$newVersion`nSHA256:$sha256"
  if ($LASTEXITCODE -ne 0) { throw "GitHub Release yukleme basarisiz!" }

  Remove-Item -Force $zipPath -ErrorAction SilentlyContinue

  Write-Host ""
  Write-Host "OTA GUNCELLEMESI YAYINLANDI! (v$newVersion)" -ForegroundColor Green
  Write-Host "Telefondaki oyun bir sonraki acilista veya one geldiginde otomatik olarak v$newVersion surumune guncellenecek."
} finally {
  Pop-Location
}
