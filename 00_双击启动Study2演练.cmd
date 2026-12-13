@echo off
setlocal
chcp 65001 >nul
title 潮汐方舟 4324 演练中 - 请最小化，关闭会停止服务
cd /d "%~dp0" || goto nofiles
if not exist "study2\v4\launch.mjs" goto nofiles
set "RUNTIME=%ProgramFiles%\nodejs\node.exe"
if not exist "%RUNTIME%" set "RUNTIME=node.exe"
"%RUNTIME%" study2\v4\launch.mjs
if not errorlevel 1 exit /b 0
echo 请检查上面的报错信息。完整演练需要 Node.js 24。
echo 只看玩法可双击同目录的「00_双击预览游戏_无需启动服务.html」，离线版不保存记录。
pause
exit /b 1

:nofiles
echo 找不到实验平台。请从仓库根目录双击，确保 study2 和 public 两个文件夹都在。
echo 只看玩法可双击同目录的「00_双击预览游戏_无需启动服务.html」，离线版不保存记录。
pause
exit /b 1
