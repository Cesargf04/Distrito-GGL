@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js no esta instalado. Abre index.html para jugar de forma local.
  pause
  exit /b 1
)
start "Distrito GGL Cinematica - Servidor" cmd /k "node server.js"
timeout /t 2 /nobreak >nul
start "" "http://127.0.0.1:3000"
