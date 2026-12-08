@echo off
cd /d "%~dp0"
echo Lancement du projet Angular Hotel Booking...
echo (le back-end Spring Boot doit tourner, port 8080 par defaut)
if not exist node_modules (
  echo Premiere fois : installation des paquets npm...
  call npm install
)
call npx ng serve --open
pause
