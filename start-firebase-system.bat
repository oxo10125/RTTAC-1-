@echo off
chcp 65001 >nul
title RTTAC Firebase 整合測試

echo ========================================
echo 🔥 RTTAC Firebase 整合系統啟動
echo ========================================
echo.

cd /d "%~dp0"

echo 📁 當前目錄: %CD%
echo.

echo 🔍 檢查 Node.js 安裝...
node --version >nul 2>&1
if errorlevel 1 (
    echo ❌ 錯誤: 未找到 Node.js
    echo 請先安裝 Node.js 16.0 或更高版本
    echo 下載地址: https://nodejs.org/
    pause
    exit /b 1
)

echo ✅ Node.js 版本:
node --version

echo.
echo 📦 檢查依賴套件...
if not exist "node_modules" (
    echo 🔄 正在安裝依賴套件...
    npm install
    if errorlevel 1 (
        echo ❌ 安裝依賴套件失敗
        pause
        exit /b 1
    )
) else (
    echo ✅ 依賴套件已安裝
)

echo.
echo 🚀 啟動 Firebase 整合系統...
echo.
echo 📱 前端應用將在 http://localhost:3000 啟動
echo 🔥 Firebase 即時監聽已啟用
echo.
echo 📋 測試步驟:
echo 1. 等待應用啟動完成
echo 2. 點擊底部的 "Firebase" 頁籤
echo 3. 測試 Firebase 連接
echo 4. 運行 Python 後端程式
echo.
echo 按 Ctrl+C 停止服務
echo.

start "RTTAC Frontend" npm start

echo ✅ 前端啟動完成！
echo.
echo 📱 請在瀏覽器中訪問: http://localhost:3000
echo 🔥 Firebase 頁面: http://localhost:3000/firebase-test
echo.

pause
