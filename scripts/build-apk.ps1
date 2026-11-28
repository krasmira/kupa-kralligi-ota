$ErrorActionPreference = 'Stop'

$projectRoot = Split-Path -Parent $PSScriptRoot
Push-Location $projectRoot

try {
  $env:JAVA_HOME = "$env:LOCALAPPDATA\Android\jdk-21"
  $env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
  $env:ANDROID_SDK_ROOT = $env:ANDROID_HOME
  $env:PATH = "$env:JAVA_HOME\bin;$env:ANDROID_HOME\platform-tools;$env:PATH"

  if (-not (Test-Path "$env:JAVA_HOME\bin\java.exe")) {
    throw "JDK 21 bulunamadi: $env:JAVA_HOME"
  }
  if (-not (Test-Path "$env:ANDROID_HOME\platforms\android-35")) {
    throw "Android SDK 35 bulunamadi: $env:ANDROID_HOME"
  }

  $sdkEscaped = $env:ANDROID_HOME.Replace('\', '\\')
  Set-Content -Path "$projectRoot\android\local.properties" -Value "sdk.dir=$sdkEscaped" -Encoding ASCII

  Write-Host "[1/3] Web derleniyor (npm run build)..." -ForegroundColor Cyan
  npm run build
  if ($LASTEXITCODE -ne 0) { throw "Web build basarisiz!" }

  Write-Host "[2/3] Capacitor Android senkronize ediliyor..." -ForegroundColor Cyan
  npx cap sync android
  if ($LASTEXITCODE -ne 0) { throw "Capacitor sync basarisiz!" }

  Write-Host "[3/3] Imzali Release APK derleniyor..." -ForegroundColor Cyan
  Push-Location "$projectRoot\android"
  try {
    & .\gradlew.bat assembleRelease
    if ($LASTEXITCODE -ne 0) { throw "Gradle assembleRelease basarisiz!" }
  } finally {
    Pop-Location
  }

  $srcApk = "$projectRoot\android\app\build\outputs\apk\release\app-release.apk"
  $outApk = "$projectRoot\Kupa-Kralligi.apk"
  $desktopApk = "$env:USERPROFILE\Desktop\Kupa-Kralligi.apk"

  Copy-Item -Force $srcApk $outApk
  Copy-Item -Force $srcApk $desktopApk

  Write-Host ""
  Write-Host "APK BASARIYLA OLUSTURULDU!" -ForegroundColor Green
  Write-Host "  Proje:   $outApk"
  Write-Host "  Masaustu: $desktopApk"
} finally {
  Pop-Location
}
