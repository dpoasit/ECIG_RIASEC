@echo off
setlocal
chcp 65001 >nul
title Study 2 - Study Session 4325 - Keep this window open
cd /d "%~dp0" || goto nofiles
if not exist "study2\v4\setup.mjs" goto nofiles
set "RUNTIME=%ProgramFiles%\nodejs\node.exe"
if not exist "%RUNTIME%" set "RUNTIME=node.exe"
"%RUNTIME%" study2\v4\setup.mjs
if not errorlevel 1 exit /b 0
echo 请检查上面的报错信息。本机需要 Node.js 24。
pause
exit /b 1

:nofiles
echo 找不到实验平台。请从仓库根目录双击，确保 study2 和 public 两个文件夹都在。
pause
exit /b 1
