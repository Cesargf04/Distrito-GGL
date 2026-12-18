@echo off
setlocal
cd /d "%~dp0"
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0Importar-Musica.ps1" %*
if errorlevel 1 echo Si no se pudo abrir el RAR, extraelo con WinRAR y vuelve a ejecutar este archivo.
pause
