@echo off
setlocal
cd /d "%~dp0" || exit /b 1
title DBeaver - Shanghai Pankou
node --input-type=module -e "import {localMysql} from './server/local-mysql.mjs'; if(!await localMysql('.pankou-data')) throw Error('Local MySQL setup missing')"
if errorlevel 1 (
  pause
  exit /b 1
)
set "APPDATA=%CD%\.pankou-data"
start "" /D "%CD%\.pankou-data\runtime\dbeaver" "%CD%\.pankou-data\runtime\dbeaver\dbeaver.exe" -nl zh_CN -data "%CD%\.pankou-data\dbeaver-workspace"
