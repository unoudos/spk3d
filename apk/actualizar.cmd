@echo off
rem Vuelve a copiar los juegos dentro de las apps (tras cambiar algo en juegos\)
cd /d "%~dp0"
for %%j in (carreras ctf) do robocopy "..\juegos\%%j" "%%j\assets\juego" /MIR /XF *.bak* *.ts >nul
echo Juegos actualizados.
