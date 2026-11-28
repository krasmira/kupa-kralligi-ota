@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo ============================================
echo   KUPA KRALLIGI - TELEFONA GUNCELLEME GONDER
echo ============================================
where gh >nul 2>nul
if errorlevel 1 (
  echo Once GITHUB_BAGLA.bat dosyasini calistir.
  pause
  exit /b 1
)
gh auth status >nul 2>nul
if errorlevel 1 gh auth login --hostname github.com --git-protocol https --web
if not exist node_modules\vite call npm install
rem 1) Surumu artir, derle, OTA paketini GitHub Release olarak yayinla
call npm run ota:publish
if errorlevel 1 (echo GUNCELLEME YAYINLANAMADI & pause & exit /b 1)
rem 2) Kodu GitHub'daki projeye gonder
if exist .git (
  git add --ignore-removal .
  git commit -m "Oyun guncellemesi %date% %time:~0,5%"
  git push
)
echo.
echo BITTI! Telefonda oyunu kapatip ac: yeni surum kendiliginden inecek.
pause
