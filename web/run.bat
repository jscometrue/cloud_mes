@echo off
chcp 65001 >nul
title JSCORP MES
cd /d "%~dp0"

echo.
echo [JSCORP MES] Starting web server...
echo.

REM Try npx serve (Node.js)
where npx >nul 2>nul
if %errorlevel% equ 0 (
  echo Using: npx serve
  echo URL: http://localhost:3050
  echo Press Ctrl+C to stop the server.
  echo.
  start "" cmd /c "timeout /t 3 /nobreak >nul && start http://localhost:3050"
  npx serve . -l 3050
  goto :eof
)

REM Fallback: Python http.server
where python >nul 2>nul
if %errorlevel% equ 0 (
  echo Using: Python http.server
  echo URL: http://localhost:8050
  echo Press Ctrl+C to stop the server.
  echo.
  start "" cmd /c "timeout /t 3 /nobreak >nul && start http://localhost:8050"
  python -m http.server 8050
  goto :eof
)

echo [Error] Neither Node.js (npx) nor Python found.
echo Install Node.js from https://nodejs.org or Python from https://python.org
pause
