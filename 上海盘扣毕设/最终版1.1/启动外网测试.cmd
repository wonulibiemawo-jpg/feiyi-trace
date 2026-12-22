@echo off
setlocal
chcp 65001 >nul
cd /d "%~dp0" || exit /b 1
node server/trial.mjs online
if errorlevel 1 pause
