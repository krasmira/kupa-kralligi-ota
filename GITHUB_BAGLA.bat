@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo ============================================
echo   KUPA KRALLIGI - GITHUB BAGLANTISI (1 KEZ)
echo ============================================
where git >nul 2>nul
if errorlevel 1 (
  echo Git kuruluyor...
  winget install --id Git.Git -e --silent --accept-package-agreements --accept-source-agreements
  set "PATH=%PATH%;C:\Program Files\Git\cmd"
)
where gh >nul 2>nul
if errorlevel 1 (
  echo GitHub CLI kuruluyor...
  winget install --id GitHub.cli -e --silent --accept-package-agreements --accept-source-agreements
  set "PATH=%PATH%;C:\Program Files\GitHub CLI"
)
gh auth status >nul 2>nul
if errorlevel 1 (
  echo GitHub hesabina giris yapiliyor - tarayici acilacak...
  gh auth login --hostname github.com --git-protocol https --web
)
gh auth setup-git
if exist .git (
  echo Bu klasor zaten GitHub'a bagli.
  git remote -v
  pause
  exit /b
)
echo.
echo GitHub'daki mevcut projenin adresini yapistir
echo   ornek: https://github.com/krasmira/kupa-kralligi
set /p REPO=Adres: 
if "%REPO%"=="" (echo Adres bos. & pause & exit /b 1)
git init -b main
git config user.name >nul 2>nul || git config user.name "krasmira"
git config user.email >nul 2>nul || git config user.email "krasmira@users.noreply.github.com"
git remote add origin %REPO%
git fetch origin
set RB=
for /f "tokens=*" %%b in ('git ls-remote --symref origin HEAD 2^>nul ^| findstr /b "ref:"') do set RBLINE=%%b
for /f "tokens=2" %%c in ("%RBLINE%") do set RB=%%c
set RB=%RB:refs/heads/=%
if "%RB%"=="" set RB=main
git rev-parse --verify origin/%RB% >nul 2>nul
if not errorlevel 1 (
  rem Mevcut gecmisin UZERINE ekle: uzaktaki dosyalar silinmez
  git reset --mixed origin/%RB%
  git branch -M %RB%
)
git add --ignore-removal .
git commit -m "Kupa Kralligi: guncel proje (klan, duello, yeni yetenekler, logo)"
git push -u origin HEAD:%RB%
if errorlevel 1 (echo PUSH BASARISIZ & pause & exit /b 1)
echo.
echo TAMAM! Proje GitHub'a eklendi (%RB% dali).
pause
