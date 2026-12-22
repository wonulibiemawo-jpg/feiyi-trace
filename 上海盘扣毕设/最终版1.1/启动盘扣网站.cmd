@echo off
setlocal
cd /d "%~dp0" || exit /b 1
title Shanghai Pankou - Keep this window open
echo Keep this window open while using the website.
call npm.cmd run dev -- --host 127.0.0.1 --port 5190 --open /feiyi-trace/
if errorlevel 1 pause
