@echo off
title FrostBlast Animation Setup & Dev Server
color 0b

echo ===================================================
echo   FROSTBLAST - CRYO THERMAL ANIMATION CORE SETUP
echo ===================================================
echo.

:: 1. CREATE FRAMES DIRECTORY AND COPY FILES
echo [1/3] Copying frames from Downloads to Workspace...
if not exist "public\frames" (
    mkdir "public\frames"
)

:: Use ROBOCOPY to copy frames efficiently (built-in to Windows)
robocopy "c:\Users\Kuwari Tufail\Downloads\ezgif-25cfe2a85ffe679a-jpg" "public\frames" *.jpg /NJH /NJS /NDL /NC /NS

if %ERRORLEVEL% GEQ 8 (
    echo [ERROR] Robocopy encountered an issue copying frames.
    echo Please ensure the downloads path exists:
    echo "c:\Users\Kuwari Tufail\Downloads\ezgif-25cfe2a85ffe679a-jpg"
    echo.
    pause
    exit /b
) else (
    echo [SUCCESS] 240 cryo-frames copied successfully.
)
echo.

:: 2. DETECT SERVING METHOD AND RUN LOCALHOST SERVER
echo [2/3] Detecting environment capabilities...

:: Check for Node.js / NPM
where npm >nul 2>nul
if %ERRORLEVEL% EQU 0 (
    echo [FOUND] Node.js and NPM detected! Setting up high-performance Vite server...
    echo.
    echo Installing dependencies (Vite)...
    call npm install
    echo.
    echo Starting Vite Dev Server...
    echo.
    echo ===================================================
    echo   Vite server running! Open the local URL in browser:
    echo   Typically http://localhost:5173 or http://localhost:3000
    echo ===================================================
    echo.
    start http://localhost:5173
    call npm run dev
    goto :end
)

:: Check for Python
where python >nul 2>nul
if %ERRORLEVEL% EQU 0 (
    echo [FOUND] Python detected! Starting Python HTTP Server on port 3000...
    echo.
    echo ===================================================
    echo   Python Server Running! Opening: http://localhost:3000
    echo ===================================================
    echo.
    start http://localhost:3000
    python -m http.server 3000
    goto :end
)

:: Fallback: Direct Local File opening
echo [FALLBACK] Node.js and Python not detected in PATH.
echo Launching index.html directly via default browser...
echo.
start "" "index.html"

:end
echo.
echo ===================================================
echo   Setup process completed. Press any key to exit.
echo ===================================================
pause
