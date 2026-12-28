@echo off
chcp 65001 >nul
title Bookstore
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js is not installed. Download: https://nodejs.org & pause & exit /b 1)
if not exist "backend\node_modules" (pushd backend & call npm install & popd)
if not exist "frontend\build\index.html" (pushd frontend & call npm install & call npm run build & popd)
node --disable-warning=ExperimentalWarning backend\server.js --open
pause
