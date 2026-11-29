@echo off
title Web Report
cd /d "C:\WEB REPORT"

echo ========================================================
echo       MENJALANKAN WEB REPORT
echo ========================================================

:: 1. Bersihkan proses lama di port 8000 jika ada yang menggantung
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :8000 ^| findstr LISTENING') do (
    taskkill /F /PID %%a >nul 2>&1
)

:: 2. (DepAs AI Copilot & seluruh ekosistem AI/WA Gateway sudah dipensiunkan)

:: 3. Jalankan Web Report Server (FastAPI)
echo Menyalakan Web Report Server di port 8000...
echo - Local: http://localhost:8000
echo - Public: https://depas.my.id (jika tunnel nyala)
echo.
echo Tekan Ctrl+C untuk menghentikan server.
echo ========================================================

python server.py
pause
