@echo off
rem Double-click this file. It runs install.ps1 next to it (Windows blocks downloaded .ps1 files by default).
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0install.ps1"
pause
