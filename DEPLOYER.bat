@echo off
cd /d "%~dp0"
echo Mise en ligne de Walax Games...
call npx wrangler deploy
pause
