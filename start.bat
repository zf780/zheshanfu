@echo off
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo [Zhe Shan Fu] Node.js not found.
  echo Please install Node.js (LTS) from https://nodejs.org/ then run this file again.
  pause
  exit /b 1
)
echo [Zhe Shan Fu] starting local server on http://localhost:8848 ...
start "" "http://localhost:8848"
node server.js
pause
