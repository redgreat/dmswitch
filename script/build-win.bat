@echo off
chcp 65001 >nul
echo ========================================
echo   DMSwitch Windows 打包工具
echo ========================================
echo.

echo [1/4] 检查Node.js环境...
node --version >nul 2>&1
if errorlevel 1 ( echo   错误: 未找到Node.js & pause & exit /b 1 )

echo [2/4] 安装项目依赖...
call npm install
if errorlevel 1 ( echo   错误: 依赖安装失败 & pause & exit /b 1 )

echo [3/4] 构建前端资源...
call npm run build
if errorlevel 1 ( echo   错误: 前端构建失败 & pause & exit /b 1 )

set ELECTRON_MIRROR=https://npmmirror.com/mirrors/electron/

echo [4/4] 打包Electron应用...
call npx electron-builder --win
if errorlevel 1 ( echo   错误: 打包失败 & pause & exit /b 1 )

echo.
echo ========================================
echo   打包完成!
echo   输出目录: release\
echo ========================================
pause
