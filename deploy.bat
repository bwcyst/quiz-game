@echo off
echo ==========================================
echo 正在建置專案 (Building Project)...
echo ==========================================
call npm run build
IF %ERRORLEVEL% NEQ 0 (
    echo [錯誤] 建置失敗，請檢查錯誤訊息。
    pause
    exit /b %ERRORLEVEL%
)

echo.
echo ==========================================
echo 正在發布至 Netlify (Deploying to Netlify)...
echo ==========================================
echo 如果是第一次執行，瀏覽器將會開啟以進行登入授權。
echo Follow the instructions to link this folder to a new or existing site.
echo.
call npx netlify-cli deploy --prod
IF %ERRORLEVEL% NEQ 0 (
    echo [錯誤] 佈署失敗。
    pause
    exit /b %ERRORLEVEL%
)

echo.
echo ==========================================
echo 佈署完成！(Deployment Complete)
echo ==========================================
pause
