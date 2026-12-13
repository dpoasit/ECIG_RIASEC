@echo off
setlocal EnableExtensions DisableDelayedExpansion
cd /d "%~dp0" || goto failed
set "RUNTIME=%ProgramFiles%\nodejs\node.exe"
if not exist "%RUNTIME%" set "RUNTIME=node.exe"
"%RUNTIME%" -e "import(require('node:url').pathToFileURL('./study2/v4/menu.mjs').href)" -- menu study
if not errorlevel 1 exit /b 0
:failed
echo Could not start Study 2. Check Node.js 24 and the project folder.
pause
exit /b 1
