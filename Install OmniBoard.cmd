@echo off
setlocal
cd /d "%~dp0"
if not exist "runtime\node.exe" goto incomplete
if not exist "public\index.html" goto incomplete
set "OMNI_INSTALL=%LOCALAPPDATA%\Programs\OmniBoard Teacher"
if /i "%CD%"=="%OMNI_INSTALL%" goto shortcut
echo Installing OmniBoard Teacher for this Windows user...
robocopy "%CD%" "%OMNI_INSTALL%" /E /R:1 /W:1 /NFL /NDL /NJH /NJS /NP
if errorlevel 8 goto failed
:shortcut
powershell.exe -NoProfile -NonInteractive -Command "$s=New-Object -ComObject WScript.Shell; $l=$s.CreateShortcut((Join-Path ([Environment]::GetFolderPath('DesktopDirectory')) 'OmniBoard Teacher.lnk')); $l.TargetPath=(Join-Path $env:OMNI_INSTALL 'Start OmniBoard.cmd'); $l.WorkingDirectory=$env:OMNI_INSTALL; $l.WindowStyle=7; $l.Save()"
if errorlevel 1 echo The app was copied. Use Start OmniBoard.cmd in the installation folder.
start "OmniBoard Teacher" /min "%ComSpec%" /d /c call "%OMNI_INSTALL%\Start OmniBoard.cmd"
exit /b 0
:incomplete
echo Extract the entire ZIP using Extract All, then open Install OmniBoard.cmd.
pause
exit /b 1
:failed
echo Installation could not finish. Check free space and close any running OmniBoard server before retrying.
pause
exit /b 1
