@echo off
echo Starting Attendance Management System...

echo Installing backend dependencies...
cd backend
call npm install
if %errorlevel% neq 0 (
    echo Failed to install backend dependencies.
    pause
    exit /b %errorlevel%
)

echo Starting backend server...
start "Backend Server" cmd /k "npm run dev"

cd ..

echo Installing frontend dependencies...
cd frontend
call npm install
if %errorlevel% neq 0 (
    echo Failed to install frontend dependencies.
    pause
    exit /b %errorlevel%
)

echo Starting frontend server on port 3001...
set PORT=3001
start "Frontend Server" cmd /k "npm run dev"

echo Application execution initiated.
pause
