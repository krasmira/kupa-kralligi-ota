@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo Kupa Kralligi APK olusturuluyor... (birkac dakika surebilir)
if not exist node_modules\vite call npm install
call npm run apk:build
echo.
echo Bittiyse APK masaustunde: Kupa-Kralligi.apk
pause
