@echo off
setlocal
cd /d "%~dp0"
if not exist "runtime\node.exe" (
  echo Extract the complete OmniBoard Windows ZIP before starting the board.
  pause
  exit /b 1
)
title OmniBoard Teacher - leave this window open during class
"runtime\node.exe" windows\start.mjs
if errorlevel 1 pause
