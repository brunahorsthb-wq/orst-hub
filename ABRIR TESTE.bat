@echo off
title Teste ORST (feche esta janela para desligar)
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0teste-local\servidor.ps1"
