/**
 * build-exe.js - EXE 打包脚本模板
 * 
 * 使用方法：
 * 1. 复制此文件到 scripts/build-exe.js
 * 2. 修改下方的 CONFIG 配置项
 * 3. 运行: pnpm run build:exe
 */
import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import iconv from 'iconv-lite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

// ============================================
// TODO: 修改这里 - 项目配置
// ============================================
const CONFIG = {
    // 输出的 EXE 文件名（不含 .exe）
    exeName: 'App',
    // 项目显示名称
    projectName: '应用程序',
    // 默认端口
    port: 3000,
    // 入口文件路径
    entryFile: 'api/standalone.ts',
    // 需要排除的原生模块
    externalModules: ['pg-native', 'sqlite3', 'better-sqlite3', '@libsql/sqlite3', 'sharp', 'canvas', 'bcrypt'],
    // 是否有前端需要构建
    hasFrontend: true,
    // 前端构建命令
    frontendBuildCmd: 'pnpm run build',
    // 需要复制的额外文件/目录
    extraFiles: []
};

function run(cmd, desc) {
    console.log(`\n📦 ${desc}...`);
    execSync(cmd, { stdio: 'inherit', cwd: rootDir, shell: true });
}

function copyDir(src, dest) {
    if (!fs.existsSync(src)) return;
    fs.mkdirSync(dest, { recursive: true });
    for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
        const srcPath = path.join(src, entry.name);
        const destPath = path.join(dest, entry.name);
        entry.isDirectory() ? copyDir(srcPath, destPath) : fs.copyFileSync(srcPath, destPath);
    }
}

/**
 * 写入 GBK 编码文件（解决 Windows 中文乱码问题）
 */
function writeGBKFile(filePath, content) {
    try {
        const gbkBuffer = iconv.encode(content, 'gbk');
        fs.writeFileSync(filePath, gbkBuffer);
    } catch (error) {
        console.warn(`  ⚠ GBK encoding failed for ${path.basename(filePath)}, using UTF-8`);
        fs.writeFileSync(filePath, content, 'utf8');
    }
}

async function main() {
    console.log('\n========================================');
    console.log('  EXE 打包工具');
    console.log('========================================\n');

    const releaseDir = path.join(rootDir, 'release');
    const buildDir = path.join(rootDir, 'build');

    // 1. 清理
    console.log('🧹 清理旧文件...');
    fs.rmSync(releaseDir, { recursive: true, force: true });
    fs.rmSync(buildDir, { recursive: true, force: true });
    fs.mkdirSync(releaseDir, { recursive: true });

    // 2. 构建前端
    if (CONFIG.hasFrontend) {
        run(CONFIG.frontendBuildCmd, '构建前端');
    }

    // 3. esbuild 打包后端
    const externals = CONFIG.externalModules.map(m => `--external:${m}`).join(' ');
    run([
        'npx esbuild',
        CONFIG.entryFile,
        '--bundle',
        '--platform=node',
        '--target=node18',
        '--format=cjs',
        '--outfile=build/standalone.cjs',
        externals
    ].join(' '), 'esbuild 打包后端');

    // 4. pkg 生成 EXE
    run([
        'npx @yao-pkg/pkg',
        './build/standalone.cjs',
        '--targets node18-win-x64',
        `--output ./release/${CONFIG.exeName}.exe`
    ].join(' '), 'pkg 生成 EXE');

    // 5. 复制文件
    console.log('\n📁 复制文件...');
    
    // 前端
    if (fs.existsSync(path.join(rootDir, 'dist'))) {
        copyDir(path.join(rootDir, 'dist'), path.join(releaseDir, 'dist'));
        console.log('  ✓ dist/');
    }
    
    // 配置模板
    if (fs.existsSync(path.join(rootDir, '.env.example'))) {
        fs.copyFileSync(path.join(rootDir, '.env.example'), path.join(releaseDir, '.env.example'));
        console.log('  ✓ .env.example');
    }
    
    // 额外文件
    for (const { src, dest } of CONFIG.extraFiles) {
        const srcPath = path.join(rootDir, src);
        const destPath = path.join(releaseDir, dest);
        if (fs.existsSync(srcPath)) {
            if (fs.statSync(srcPath).isDirectory()) {
                copyDir(srcPath, destPath);
            } else {
                fs.copyFileSync(srcPath, destPath);
            }
            console.log(`  ✓ ${dest}`);
        }
    }
    
    // 创建目录
    fs.mkdirSync(path.join(releaseDir, 'uploads'), { recursive: true });
    fs.mkdirSync(path.join(releaseDir, 'logs'), { recursive: true });
    console.log('  ✓ uploads/ logs/');

    // 6. 创建启动脚本（英文版，避免乱码）
    const startBat = `@echo off
title ${CONFIG.exeName}
cd /d "%~dp0"

echo.
echo ========================================
echo   ${CONFIG.projectName}
echo ========================================
echo.

:: Step 1: Check .env configuration file
if not exist ".env" (
    echo [!] Configuration file .env not found
    echo.
    if exist ".env.example" (
        echo     Please follow these steps:
        echo     1. Copy .env.example to .env
        echo     2. Edit .env and fill in your configuration
    ) else (
        echo     Please create .env configuration file
    )
    echo.
    pause
    exit /b 1
)
echo [OK] Configuration file check passed

:: Step 2: Check license file
if not exist "license.key" (
    echo [!] License file not found
    echo.
    echo     Getting machine code...
    echo.
    ${CONFIG.exeName}.exe --machine-code
    echo.
    echo     Please send the machine code above to developer
    echo     After receiving license.key, place it in this directory
    echo     Then run this script again
    echo.
    pause
    exit /b 1
)
echo [OK] License file check passed

:: Step 3: Start program
echo.
echo Starting program...
echo.
${CONFIG.exeName}.exe
pause
`;
    fs.writeFileSync(path.join(releaseDir, 'start.bat'), startBat, 'utf8');
    console.log('  ✓ start.bat');

    // 7. 创建服务安装脚本
    const serviceBat = `@echo off
setlocal enabledelayedexpansion
cd /d "%~dp0"

:: Remove trailing backslash from path
set "CURRENT_DIR=%~dp0"
if "%CURRENT_DIR:~-1%"=="\\" set "CURRENT_DIR=%CURRENT_DIR:~0,-1%"
set "EXE_PATH=%CURRENT_DIR%\\${CONFIG.exeName}.exe"
set "SERVICE_NAME=${CONFIG.exeName}Service"
set "NSSM_PATH=%CURRENT_DIR%\\nssm.exe"

:menu
cls
echo ========================================
echo   Windows Service Management
echo ========================================
echo.
echo   EXE: ${CONFIG.exeName}.exe
echo   Service: %SERVICE_NAME%
echo.

:: Check admin rights
net session >nul 2>&1
if %errorlevel% neq 0 (
    echo   [!] Please run as Administrator
    echo.
    pause
    exit /b 1
)

:: Check NSSM
if exist "%NSSM_PATH%" (
    echo   [OK] NSSM ready
) else (
    echo   [!] NSSM not found - Please download first [1]
)

:: Check service status
sc query %SERVICE_NAME% >nul 2>&1
if %errorlevel% equ 0 (
    for /f "tokens=3,4" %%a in ('sc query %SERVICE_NAME% ^| findstr STATE') do (
        if "%%a"=="4" (
            echo   [OK] Service status: RUNNING
        ) else if "%%a"=="1" (
            echo   [--] Service status: STOPPED
        ) else (
            echo   [..] Service status: %%a %%b
        )
    )
) else (
    echo   [--] Service status: NOT INSTALLED
)

echo.
echo ----------------------------------------
echo   [1] Download NSSM (first time only)
echo   [2] Install Service
echo   [3] Start Service
echo   [4] Stop Service
echo   [5] Uninstall Service
echo   [6] View Service Status
echo   [0] Exit
echo ----------------------------------------
echo.
set /p choice=Select option: 

if "%choice%"=="1" goto download_nssm
if "%choice%"=="2" goto install_service
if "%choice%"=="3" goto start_service
if "%choice%"=="4" goto stop_service
if "%choice%"=="5" goto uninstall_service
if "%choice%"=="6" goto view_status
if "%choice%"=="0" goto end
goto menu

:download_nssm
echo.
echo Downloading NSSM...
powershell -Command "cd '%CURRENT_DIR%'; Invoke-WebRequest -Uri 'https://nssm.cc/release/nssm-2.24.zip' -OutFile 'nssm.zip'; Expand-Archive 'nssm.zip' -DestinationPath 'nssm_temp' -Force; Copy-Item 'nssm_temp\\nssm-2.24\\win64\\nssm.exe' '.'; Remove-Item -Recurse -Force 'nssm_temp','nssm.zip'"
if exist "%NSSM_PATH%" (
    echo [OK] NSSM downloaded successfully
) else (
    echo [!] Download failed, please check network
)
pause
goto menu

:install_service
echo.
if not exist "%NSSM_PATH%" (
    echo [!] Please download NSSM first [1]
    pause
    goto menu
)
sc query %SERVICE_NAME% >nul 2>&1
if %errorlevel% equ 0 (
    echo [!] Service already installed
    pause
    goto menu
)
echo Installing service...
"%NSSM_PATH%" install %SERVICE_NAME% "%EXE_PATH%"
"%NSSM_PATH%" set %SERVICE_NAME% AppDirectory "%CURRENT_DIR%"
"%NSSM_PATH%" set %SERVICE_NAME% Start SERVICE_AUTO_START
"%NSSM_PATH%" set %SERVICE_NAME% AppStdout "%CURRENT_DIR%\\logs\\service-out.log"
"%NSSM_PATH%" set %SERVICE_NAME% AppStderr "%CURRENT_DIR%\\logs\\service-err.log"
"%NSSM_PATH%" set %SERVICE_NAME% AppRotateFiles 1
"%NSSM_PATH%" set %SERVICE_NAME% AppRotateBytes 10485760
echo [OK] Service installed (auto-start enabled)
pause
goto menu

:start_service
echo.
if not exist "%NSSM_PATH%" (
    echo [!] Please download NSSM first [1]
    pause
    goto menu
)
sc query %SERVICE_NAME% >nul 2>&1
if %errorlevel% neq 0 (
    echo [!] Service not installed, please install first [2]
    pause
    goto menu
)
echo Starting service...
"%NSSM_PATH%" start %SERVICE_NAME%
timeout /t 2 >nul
sc query %SERVICE_NAME% | findstr "RUNNING" >nul
if %errorlevel% equ 0 (
    echo [OK] Service started
) else (
    echo [!] Start may have failed, check logs/service-err.log
)
pause
goto menu

:stop_service
echo.
if not exist "%NSSM_PATH%" (
    echo [!] Please download NSSM first [1]
    pause
    goto menu
)
sc query %SERVICE_NAME% >nul 2>&1
if %errorlevel% neq 0 (
    echo [!] Service not installed
    pause
    goto menu
)
echo Stopping service...
"%NSSM_PATH%" stop %SERVICE_NAME%
timeout /t 2 >nul
echo [OK] Service stopped
pause
goto menu

:uninstall_service
echo.
if not exist "%NSSM_PATH%" (
    echo [!] Please download NSSM first [1]
    pause
    goto menu
)
sc query %SERVICE_NAME% >nul 2>&1
if %errorlevel% neq 0 (
    echo [!] Service not installed
    pause
    goto menu
)
echo Stopping and removing service...
"%NSSM_PATH%" stop %SERVICE_NAME% >nul 2>&1
"%NSSM_PATH%" remove %SERVICE_NAME% confirm
echo [OK] Service uninstalled
pause
goto menu

:view_status
echo.
sc query %SERVICE_NAME% >nul 2>&1
if %errorlevel% neq 0 (
    echo Service not installed
) else (
    sc query %SERVICE_NAME%
)
echo.
pause
goto menu

:end
endlocal
`;
    fs.writeFileSync(path.join(releaseDir, 'install-service.bat'), serviceBat, 'utf8');
    console.log('  ✓ install-service.bat');

    // 8. 创建部署说明（GBK 编码）
    const deployReadme = `================================================================
           ${CONFIG.projectName} - 部署说明
================================================================

【部署步骤】

  1. 配置环境
     - 复制 .env.example 为 .env
     - 编辑 .env 填写配置（数据库、API密钥等）

  2. 获取授权
     - 双击 start.bat
     - 复制显示的机器码，发送给开发者
     - 等待开发者返回 license.key 文件

  3. 完成授权
     - 将 license.key 放到本目录
     - 再次双击 start.bat

  4. 访问系统
     - 浏览器打开 http://localhost:${CONFIG.port}
     - 端口号见 .env 文件中的 PORT 配置

【常见问题】

  Q: 提示"授权文件不存在"
  A: 将 license.key 放到 ${CONFIG.exeName}.exe 同级目录

  Q: 提示"机器码不匹配"
  A: 重新获取机器码，联系开发者重新生成授权

  Q: 程序闪退
  A: 检查 .env 配置，查看 logs/ 目录的日志文件

  Q: 端口被占用
  A: 修改 .env 中的 PORT 为其他端口

【作为系统服务运行（开机自启）】

  以管理员身份运行 install-service.bat
  选择 [1] 下载 NSSM（首次需要）
  选择 [2] 安装服务
  选择 [3] 启动服务

【服务器迁移】

  1. 复制整个目录到新服务器
  2. 运行 ${CONFIG.exeName}.exe --machine-code 获取新机器码
  3. 将新机器码发送给开发者
  4. 收到新的 license.key 后替换
  5. 重启程序

================================================================
`;
    writeGBKFile(path.join(releaseDir, '部署说明.txt'), deployReadme);
    console.log('  ✓ 部署说明.txt');

    console.log('\n========================================');
    console.log('🎉 打包完成！');
    console.log('========================================');
    console.log(`输出目录: ${releaseDir}`);
    console.log('\n发布前请确保：');
    console.log('  1. 已生成授权文件 (pnpm run generate:license)');
    console.log('  2. 将 licenses/license.key 发送给客户');
    console.log('========================================\n');
}

main().catch(console.error);
