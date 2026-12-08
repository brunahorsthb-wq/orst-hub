@echo off
title Teste ORST (feche esta janela para desligar)
cd /d "%~dp0"
echo Abrindo o teste do ORST...
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0teste-local\servidor.ps1"
echo.
echo O teste parou. Se apareceu algum erro acima, tire um print desta janela.
pause
