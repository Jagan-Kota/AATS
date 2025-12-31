@echo off
set LOGFILE=%~dp0setup_log.txt
echo %date% %time% > "%LOGFILE%"
echo Checking Node version... >> "%LOGFILE%"
node -v >> "%LOGFILE%" 2>&1
echo Checking NPM version... >> "%LOGFILE%"
npm -v >> "%LOGFILE%" 2>&1

echo Installing Backend Dependencies...
cd backend
echo --- Backend Install --- >> "%LOGFILE%"
call npm install >> "%LOGFILE%" 2>&1
if %errorlevel% neq 0 (
    echo Backend install failed. >> "%LOGFILE%"
) else (
    echo Backend install success. >> "%LOGFILE%"
)

echo Attempting Backend Start (Dry Run)...
echo --- Backend Start Dry Run --- >> "%LOGFILE%"
REM Run node check
node -e "console.log('Backend Node Check OK')" >> "%LOGFILE%" 2>&1

cd ..\frontend
echo Installing Frontend Dependencies...
echo --- Frontend Install --- >> "%LOGFILE%"
call npm install >> "%LOGFILE%" 2>&1
if %errorlevel% neq 0 (
    echo Frontend install failed. >> "%LOGFILE%"
) else (
    echo Frontend install success. >> "%LOGFILE%"
)

echo Attempting Frontend Build (Test)...
echo --- Frontend Build Dry Run --- >> "%LOGFILE%"
call npx next build >> "%LOGFILE%" 2>&1

echo Done. Log saved to setup_log.txt
pause
