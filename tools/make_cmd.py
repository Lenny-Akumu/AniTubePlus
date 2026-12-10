import sys
head = r'''@echo off
setlocal EnableExtensions
chcp 65001 >nul
title AniTube+ - міст для Discord
set "DEST=%LOCALAPPDATA%\AniTubePlus"
set "SELF=%~f0"
echo.
echo    AniTube+  ^|  міст для Discord
echo    ------------------------------
echo.
if not exist "%DEST%\anitube_bridge.py" goto install
echo    Міст уже встановлено.
echo.
echo    [1] Перевстановити
echo    [2] Видалити
echo.
choice /c 12 /n /m "   Твій вибір: "
if errorlevel 2 goto remove

:install
call :findpy
if defined PY goto havepy
echo    Python не знайдено, ставлю його сам. Це хвилина-дві...
echo.
where winget >nul 2>nul || goto nopy
winget install -e --id Python.Python.3.12 --scope user --silent --accept-package-agreements --accept-source-agreements
call :findpy
if not defined PY goto nopy

:havepy
echo    Python: %PY%
if not exist "%DEST%" mkdir "%DEST%"
powershell -NoProfile -ExecutionPolicy Bypass -Command "$t=[IO.File]::ReadAllText($env:SELF,[Text.Encoding]::UTF8); $m=':'+':PY'+'BEGIN'; $i=$t.IndexOf($m); $j=$t.IndexOf([char]10,$i)+1; [IO.File]::WriteAllText($env:DEST+'\anitube_bridge.py',$t.Substring($j),(New-Object Text.UTF8Encoding $false))"
if errorlevel 1 goto fail
%PY% "%DEST%\anitube_bridge.py" --from-cmd
if errorlevel 1 goto fail
echo.
echo    Готово, міст встановлено!
echo.
echo    Більше нічого запускати не треба: браузер сам вмикає міст,
echo    коли ти дивишся аніме з увімкненим статусом Discord.
echo    Повернись на сторінку AniTube+ - там має загорітись зелений.
goto end

:remove
call :findpy
if defined PY (
  %PY% "%DEST%\anitube_bridge.py" --remove --from-cmd
) else (
  for %%K in ("Google\Chrome" "Chromium" "Opera Software" "BraveSoftware\Brave-Browser" "Microsoft\Edge" "Vivaldi" "Mozilla") do reg delete "HKCU\Software\%%~K\NativeMessagingHosts\anitube_plus.bridge" /f >nul 2>nul
  rmdir /s /q "%DEST%" 2>nul
)
echo.
echo    Міст видалено.
goto end

:nopy
echo.
echo    Не вийшло поставити Python автоматично.
echo    Зараз відкриється python.org: встанови Python, увімкни галочку
echo    "Add python.exe to PATH" і запусти цей файл ще раз.
start "" "https://www.python.org/downloads/windows/"
goto end

:fail
echo.
echo    Щось пішло не так. Скинь скрін цього вікна.
goto end

:findpy
set "PY="
py -3 -c "import sys; sys.exit(0 if sys.version_info >= (3, 8) else 1)" >nul 2>nul && set "PY=py -3"
if defined PY exit /b 0
python -c "import sys; sys.exit(0 if sys.version_info >= (3, 8) else 1)" >nul 2>nul && set "PY=python"
if defined PY exit /b 0
for /d %%D in ("%LOCALAPPDATA%\Programs\Python\Python3*" "%ProgramFiles%\Python3*") do if exist "%%~D\python.exe" set "PY="%%~D\python.exe""
exit /b 0

:end
echo.
echo    Натисни будь-яку клавішу, щоб закрити.
pause >nul
exit /b 0
::PYBEGIN
'''
src = open(sys.argv[1], encoding='utf-8').read()
out = (head + src).replace('\r\n', '\n').replace('\n', '\r\n')
open(sys.argv[2], 'w', encoding='utf-8', newline='').write(out)
