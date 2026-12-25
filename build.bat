@echo off
chcp 65001 >nul
echo [1/2] Installing dependencies...
call npm install
if errorlevel 1 goto fail
echo [2/2] Building Windows packages...
call npm run dist
if errorlevel 1 goto fail
echo.
echo Done. Output files are in the dist folder.
explorer dist
pause
exit /b 0
:fail
echo Build failed. Please check the output above.
pause
exit /b 1
