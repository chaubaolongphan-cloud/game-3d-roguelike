@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
    echo Khong tim thay Node.js. Hay cai Node.js roi chay lai file nay.
    pause
    exit /b 1
)
node serve.js
pause
