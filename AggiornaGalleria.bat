@echo off
setlocal enabledelayedexpansion
chcp 65001 > nul
echo Aggiornamento della galleria in corso...
(
echo window.fotoData = [
set "first=1"
for %%F in (foto\*) do (
    set "ext=%%~xF"
    set "tipo=foto"
    if /I "!ext!"==".mp4" set "tipo=video"
    if /I "!ext!"==".mov" set "tipo=video"
    if !first!==0 (echo ,)
    echo   { "tipo": "!tipo!", "url": "foto/%%~nxF", "titolo": "%%~nF" }
    set "first=0"
)
echo ];
) > foto.js
echo Fatto! foto.js generato con successo.
pause
