@echo off
setlocal
cd /d "%~dp0" || exit /b 1
if not exist "video-parts\manifest.json" goto launch
powershell.exe -NoProfile -Command "$ErrorActionPreference='Stop';$m=Get-Content -Raw -LiteralPath 'video-parts/manifest.json' | ConvertFrom-Json; foreach($id in @('pipa','butterfly','gourd','grape')){$file='public/media/'+$id+'.mp4';if(Test-Path -LiteralPath $file){continue};$tmp=$file+'.'+[guid]::NewGuid().ToString()+'.tmp';try{$stream=[IO.File]::OpenWrite($tmp);try{foreach($part in $m.$id.parts){if($part -notmatch '^[0-9]{3}\.part$'){throw 'Unexpected filename'};$b=[IO.File]::ReadAllBytes('video-parts/'+$id+'/'+$part);$stream.Write($b,0,$b.Length)}}finally{$stream.Dispose()};if((Get-FileHash -LiteralPath $tmp -Algorithm SHA256).Hash -ne $m.$id.sha256){throw 'Media check failed'};[IO.File]::Move($tmp,$file)}finally{if([IO.File]::Exists($tmp)){[IO.File]::Delete($tmp)}}}"
if errorlevel 1 (
  echo Unable to restore videos. Please extract the complete ZIP first.
  pause
  exit /b 1
)
:launch
for %%f in (*.html) do if /i not "%%f"=="index.html" start "" "%%~ff"
