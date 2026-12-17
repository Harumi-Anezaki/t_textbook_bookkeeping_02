@echo off
chcp 65001 >nul
cd /d "%~dp0"

if not exist "node_modules" (
  echo [BOKI-MAP 2D] 初回セットアップ: 依存パッケージをインストールしています...
  call npm.cmd install
  if errorlevel 1 (
    echo [ERROR] npm install に失敗しました。
    pause
    exit /b 1
  )
)

if not exist "dist\index.html" (
  echo [BOKI-MAP 2D] 初回ビルドを実行しています...
  call npm.cmd run build
  if errorlevel 1 (
    echo [ERROR] ビルドに失敗しました。
    pause
    exit /b 1
  )
)

echo [BOKI-MAP 2D] ローカルサーバーを起動しています...
node scripts\serve-dist.mjs
if errorlevel 1 (
  pause
)
