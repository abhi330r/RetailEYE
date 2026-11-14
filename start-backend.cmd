@echo off
cd /d "%~dp0"
set PYTHONUTF8=1
if not exist "backend_venv\Scripts\python.exe" (
  echo Python environment missing. Follow README.md setup instructions.
  pause
  exit /b 1
)
"backend_venv\Scripts\python.exe" backend\run.py
if errorlevel 1 pause
