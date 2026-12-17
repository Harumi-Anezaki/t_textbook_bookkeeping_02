@echo off
chcp 65001 >nul
cd /d "%~dp0"

if not exist "node_modules" (
  echo [BOKI-MAP 2D] 依存パッケージをインストールしています...
  call npm.cmd install
  if errorlevel 1 (
    echo [ERROR] npm install に失敗しました。
    pause
    exit /b 1
  )
)

echo [BOKI-MAP 2D] 開発モード (Vite) を起動しています...
call npm.cmd run dev -- --open
if errorlevel 1 (
  pause
)
