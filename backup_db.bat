@echo off
REM Backup manual database Web Report (juga dipakai oleh Task Scheduler)
cd /d "%~dp0"
python scripts\backup_db.py
