@echo off
title Manowzab Chat Bridge Relay (Cross-Profile)
echo.
echo  ==========================================================
echo    Manowzab Live Chat Bridge - Cross-Profile Relay
echo    (YouTube Profile A  --^>  Manowzab Profile B)
echo  ==========================================================
echo.
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js not found. Please install Node.js first.
  pause
  exit /b 1
)
node relay-server.mjs
echo.
echo [INFO] Relay stopped.
pause
