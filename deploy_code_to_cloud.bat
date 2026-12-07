@echo off
title Update ^& Deploy Kode Web Report ke depas.my.id
color 0a

cd /d "c:\WEB REPORT"

echo =======================================================
echo    DEPLOY KODE ^& MENU WEB REPORT KE DEPAS.MY.ID
echo =======================================================
echo.

echo [1/3] Commit ^& Push perubahan lokal ke GitHub...
git status -s
echo.
set "COMMIT_MSG=update web report"
set /p "COMMIT_MSG=Pesan commit (Enter = '%COMMIT_MSG%'): "

git add .
git commit -m "%COMMIT_MSG%"
git push origin main
if %ERRORLEVEL% NEQ 0 (
    echo.
    echo [GAGAL] Git push gagal. Periksa koneksi atau konflik git.
    pause
    exit /b 1
)

echo.
echo [2/3] Pull kode terbaru ^& reload PM2 di VPS (depas.my.id)...
python -c "import sys, time; from engines.sync_vps_engine import get_ssh_client; cmd = 'cd /var/www/webreport && git fetch origin main && git reset --hard origin/main && pm2 reload webreport'; ssh = None; exec('for i in range(2):\n try:\n  ssh = get_ssh_client()\n  break\n except Exception as e:\n  if i == 1: raise\n  time.sleep(2)'); _, out, err = ssh.exec_command(cmd); code = out.channel.recv_exit_status(); print(out.read().decode(errors='ignore')); err_txt = err.read().decode(errors='ignore'); print(err_txt) if err_txt.strip() else None; ssh.close(); sys.exit(code)"

if %ERRORLEVEL% EQU 0 (
    echo.
    echo =======================================================
    echo    BERHASIL! Kode ^& menu di https://depas.my.id sudah LIVE!
    echo =======================================================
) else (
    echo.
    echo =======================================================
    echo    GAGAL! Cek output error SSH/PM2 di atas.
    echo =======================================================
)

echo.
pause
