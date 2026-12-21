@echo off
setlocal EnableExtensions
title Pasang TimeCraft untuk Windows

set "APP_URL=https://pilihin.raditiaradtia853.workers.dev"
set "ICON_URL=https://pilihin-download.raditiaradtia853.workers.dev/icons/timecraft.ico"
set "APP_DIR=%LOCALAPPDATA%\TimeCraft"
set "ICON_PATH=%APP_DIR%\timecraft.ico"

echo.
echo  ===============================================
echo   TimeCraft - Pemasang Aplikasi Desktop Windows
echo  ===============================================
echo.

set "BROWSER="
if exist "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" set "BROWSER=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
if not defined BROWSER if exist "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" set "BROWSER=%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"
if not defined BROWSER if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" set "BROWSER=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
if not defined BROWSER if exist "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" set "BROWSER=%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"
if not defined BROWSER if exist "%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe" set "BROWSER=%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe"

if not defined BROWSER (
  echo [!] Microsoft Edge atau Google Chrome tidak ditemukan.
  echo     Membuka TimeCraft langsung di browser bawaan...
  start "" "%APP_URL%/?install=1"
  pause
  exit /b 0
)

if not exist "%APP_DIR%" mkdir "%APP_DIR%" >nul 2>&1

echo [1/3] Mengunduh ikon TimeCraft...
powershell -NoProfile -ExecutionPolicy Bypass -Command "try { Invoke-WebRequest -UseBasicParsing -Uri '%ICON_URL%' -OutFile '%ICON_PATH%' } catch {}" >nul 2>&1

echo [2/3] Membuat pintasan di Desktop dan Start Menu...
powershell -NoProfile -ExecutionPolicy Bypass -Command "$ws = New-Object -ComObject WScript.Shell; $targets = @([Environment]::GetFolderPath('Desktop') + '\TimeCraft.lnk', [Environment]::GetFolderPath('Programs') + '\TimeCraft.lnk'); foreach ($p in $targets) { $s = $ws.CreateShortcut($p); $s.TargetPath = '%BROWSER%'; $s.Arguments = '--app=%APP_URL%'; $s.Description = 'TimeCraft - Jadwal harian pribadi'; if (Test-Path '%ICON_PATH%') { $s.IconLocation = '%ICON_PATH%,0' }; $s.Save() }"

if errorlevel 1 (
  echo [!] Gagal membuat pintasan otomatis.
  pause
  exit /b 1
)

echo [3/3] Selesai! Pintasan TimeCraft sudah terpasang di Desktop ^& Start Menu.
echo       Membuka aplikasi TimeCraft sekarang...
start "" "%BROWSER%" "--app=%APP_URL%"
echo.
echo Untuk menghapus nanti, cukup hapus pintasan TimeCraft di Desktop dan Start Menu.
timeout /t 4 >nul
exit /b 0
