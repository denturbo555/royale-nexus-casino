@echo off
title ROYALE NEXUS - Unified Casino Server
cd /d "%~dp0"
echo Starting ROYALE NEXUS Unified Casino at http://127.0.0.1:3000 ...
start "" http://127.0.0.1:3000
npm start
pause
