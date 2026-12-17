@echo off
setlocal EnableExtensions
set "ROOT=%~dp0"
cd /d "%ROOT%"

set "JAVA_EXE=%ProgramFiles%\Java\jdk-17\bin\java.exe"
if not exist "%JAVA_EXE%" if defined JAVA_HOME set "JAVA_EXE=%JAVA_HOME%\bin\java.exe"
if not exist "%JAVA_EXE%" set "JAVA_EXE=java"

if not exist "%ROOT%backend\target\citywalk-backend.jar" (
    echo [CityWalk] Backend jar not found, building...
    pushd "%ROOT%backend"
    call mvn -q -DskipTests package
    if errorlevel 1 (
        echo [CityWalk] Backend build failed. Check JDK 17 and Maven.
        popd
        pause
        exit /b 1
    )
    popd
)

if not exist "%ROOT%frontend\node_modules" (
    echo [CityWalk] Installing frontend dependencies...
    pushd "%ROOT%frontend"
    call pnpm install
    if errorlevel 1 (
        echo [CityWalk] Frontend install failed. Check Node.js and pnpm.
        popd
        pause
        exit /b 1
    )
    popd
)

echo [CityWalk] Starting backend on http://127.0.0.1:8080 ...
start "CityWalk Backend 8080" /D "%ROOT%backend" cmd /k ""%JAVA_EXE%" -jar target\citywalk-backend.jar"

echo [CityWalk] Starting website on http://127.0.0.1:5173 ...
start "CityWalk Web 5173" /D "%ROOT%frontend" cmd /k "pnpm dev"

if /I "%~1"=="gateway" (
    if exist "%ROOT%gateway\target\citywalk-gateway.jar" (
        echo [CityWalk] Starting gateway on http://127.0.0.1:8088 ...
        start "CityWalk Gateway 8088" /D "%ROOT%gateway" cmd /k ""%JAVA_EXE%" -jar target\citywalk-gateway.jar"
    )
)

echo.
echo [CityWalk] Services started. Waiting for backend initialization...
powershell -NoProfile -ExecutionPolicy Bypass -Command "$ok=$false; for($i=0;$i -lt 60;$i++){ try { $r=Invoke-WebRequest -UseBasicParsing 'http://127.0.0.1:8080/api/routes/hot?limit=1' -TimeoutSec 2; if($r.StatusCode -eq 200){$ok=$true; break} } catch {}; Start-Sleep -Milliseconds 500 }; if($ok){exit 0}else{exit 1}"
if errorlevel 1 echo [CityWalk] Backend is still starting, please refresh later.
start "" "http://127.0.0.1:5173"
echo.
echo Website: http://127.0.0.1:5173
echo Admin:   http://127.0.0.1:5173/admin   (admin / admin123)
echo Backend: http://127.0.0.1:8080
echo Stop:    double-click stop-citywalk.bat
echo.
if not defined CITYWALK_NO_PAUSE pause
endlocal
