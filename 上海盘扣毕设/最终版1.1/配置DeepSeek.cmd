@echo off
setlocal
chcp 65001 >nul
cd /d "%~dp0" || exit /b 1
echo 配置上海盘扣网站 DeepSeek 密钥。粘贴时不会显示明文，直接回车可取消。
powershell.exe -NoProfile -Command "$ErrorActionPreference='Stop'; $s=Read-Host 'DeepSeek API Key' -AsSecureString; if(!$s.Length){exit 2}; $k=[System.Net.NetworkCredential]::new('',$s).Password.Trim(); if($k -notmatch '^sk-[A-Za-z0-9_-]{16,}$'){exit 3}; $dir=[IO.Directory]::CreateDirectory((Join-Path (Get-Location).Path '.pankou-data')); [IO.File]::WriteAllText((Join-Path $dir.FullName 'deepseek.key'),$k,[Text.Encoding]::ASCII)"
if errorlevel 1 (
  echo 未保存。请检查密钥格式，或重新打开本工具。
) else (
  echo 已保存到本机私有目录。请重新启动盘扣网站，在数字展馆中试问一道题。
  echo 请勿分享 .pankou-data 目录。
)
pause