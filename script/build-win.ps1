# DMSwitch Windows打包脚本
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  DMSwitch Windows 打包工具" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# 检查Node.js
Write-Host "[1/4] 检查Node.js环境..." -ForegroundColor Yellow
$nodeVersion = node --version
Write-Host "  Node.js版本: $nodeVersion" -ForegroundColor Green

# 安装依赖
Write-Host "[2/4] 安装项目依赖..." -ForegroundColor Yellow
npm install
if ($LASTEXITCODE -ne 0) { Write-Host "  错误: 依赖安装失败" -ForegroundColor Red; pause; exit 1 }
Write-Host "  依赖安装完成" -ForegroundColor Green

# 构建前端
Write-Host "[3/4] 构建前端资源..." -ForegroundColor Yellow
npm run build
if ($LASTEXITCODE -ne 0) { Write-Host "  错误: 前端构建失败" -ForegroundColor Red; pause; exit 1 }
Write-Host "  前端构建完成" -ForegroundColor Green

# 打包
Write-Host "[4/4] 打包Electron应用..." -ForegroundColor Yellow
$env:ELECTRON_MIRROR = "https://npmmirror.com/mirrors/electron/"
npx electron-builder --win
if ($LASTEXITCODE -ne 0) { Write-Host "  错误: 打包失败" -ForegroundColor Red; pause; exit 1 }

$exeCount = (Get-ChildItem "release\*.exe" -ErrorAction SilentlyContinue).Count
Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  打包完成! 共 $exeCount 个exe" -ForegroundColor Green
Write-Host "  输出目录: release\" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Cyan
