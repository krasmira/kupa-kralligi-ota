@echo off
chcp 65001 >nul
cd /d "%~dp0"
where node >/dev/null 2>nul
if errorlevel 1 (
  echo Node.js bulunamadi. https://nodejs.org adresinden LTS surumunu kurup tekrar calistir.
  pause
  exit /b
)
if not exist node_modules\vite (
  echo Paketler kuruluyor...
  call npm install
)
echo Kupa Kralligi baslatiliyor... Tarayici otomatik acilacak.
call npx vite --open --host
pause
