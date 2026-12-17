@echo off
setlocal
echo [CityWalk] Stopping services on ports 8080 / 5173 / 8088...
powershell -NoProfile -ExecutionPolicy Bypass -Command "Get-NetTCPConnection -State Listen -LocalPort 8080,5173,8088 -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess -Unique | ForEach-Object { Stop-Process -Id $_ -Force -ErrorAction SilentlyContinue }"
ping -n 2 127.0.0.1 >nul
echo [CityWalk] Stopped.
if not defined CITYWALK_NO_PAUSE pause
endlocal
