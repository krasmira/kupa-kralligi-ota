@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo ============================================
echo   KUPA KRALLIGI - WEB / IPHONE SURUMUNU YAYINLA
echo ============================================
if not exist node_modules\vite call npm install
call npm run build
if errorlevel 1 (echo DERLEME HATASI & pause & exit /b 1)
call npx --yes firebase-tools projects:list >nul 2>nul
if errorlevel 1 (
  echo Firebase hesabina giris yapiliyor - tarayici acilacak...
  call npx --yes firebase-tools login
)
call npx --yes firebase-tools deploy --only hosting --project kupa-kralligi
if errorlevel 1 (echo YAYINLAMA HATASI & pause & exit /b 1)
echo.
echo TAMAM! iPhone / iPad: Safari ile https://kupa-kralligi.web.app adresini ac,
echo Paylas - Ana Ekrana Ekle de.
pause
