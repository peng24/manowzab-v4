@echo off
chcp 65001 >nul
title Manowzab Chat Bridge Relay (Cross-Profile)
echo.
echo  ==========================================================
echo    Manowzab Live Chat Bridge - Cross-Profile Relay
echo    (เชื่อมแชท YouTube โปรไฟล์ 1  --^>  Manowzab โปรไฟล์ 2)
echo  ==========================================================
echo.
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] ไม่พบ Node.js ในเครื่อง กรุณาติดตั้ง Node.js ก่อนใช้งาน
  pause
  exit /b 1
)
node relay-server.mjs
echo.
echo [INFO] Relay หยุดทำงานแล้ว
pause
