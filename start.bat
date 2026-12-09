@echo off
REM One-click launcher: sets up (first run only) and starts backend + frontend.
cd /d "%~dp0backend"
if not exist venv (
  echo [setup] Creating Python virtual environment...
  python -m venv venv
  venv\Scripts\python -m pip install -r requirements.txt
  venv\Scripts\python manage.py migrate
  venv\Scripts\python manage.py seed_demo
)
start "AquaWatch API" cmd /k "venv\Scripts\python manage.py runserver 8000"

cd /d "%~dp0frontend"
if not exist node_modules (
  echo [setup] Installing frontend packages...
  call npm install
)
start "AquaWatch Web" cmd /k "npm run dev"
timeout /t 5 >nul
start http://localhost:5173
