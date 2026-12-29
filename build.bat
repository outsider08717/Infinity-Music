@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo [1/3] Installing locked dependencies...
where pnpm >nul 2>nul
if errorlevel 1 goto use_npx
call pnpm install --frozen-lockfile --ignore-scripts --config.node-linker=hoisted
goto installed
:use_npx
call npx --yes pnpm@11.25.0 install --frozen-lockfile --ignore-scripts --config.node-linker=hoisted
:installed
if errorlevel 1 goto fail
node node_modules\electron\install.js
if errorlevel 1 goto fail
echo [2/3] Testing...
node --test tests/*.test.cjs
if errorlevel 1 goto fail
echo [3/3] Building Windows packages...
node scripts\build.cjs
if errorlevel 1 goto fail
echo Done. Output files are in the dist folder.
explorer dist
pause
exit /b 0
:fail
echo Build failed. Please check the output above.
pause
exit /b 1
