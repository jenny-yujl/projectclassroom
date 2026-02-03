# Node.js 生产环境部署脚本 - Windows

# 设置错误处理
$ErrorActionPreference = "Stop"

# 配置变量（根据项目需要修改）
$AppName = "your-app-name"                    # 应用名称
$AppPort = "auto"                            # 应用端口（auto=自动分配，或指定端口）

# 从 .env 文件读取端口配置（如果存在）
if (Test-Path ".env") {
    $envContent = Get-Content ".env"
    $portLine = $envContent | Where-Object { $_ -match "^PORT=" }
    if ($portLine) {
        $AppPort = ($portLine -split "=")[1]
    }
}

# 端口范围配置（用于自动分配）
$PortRangeStart = 6000
$PortRangeEnd = 6999
if (Test-Path ".env") {
    $envContent = Get-Content ".env"
    $portRangeStartLine = $envContent | Where-Object { $_ -match "^PORT_RANGE_START=" }
    if ($portRangeStartLine) {
        $PortRangeStart = [int]($portRangeStartLine -split "=")[1]
    }
    $portRangeEndLine = $envContent | Where-Object { $_ -match "^PORT_RANGE_END=" }
    if ($portRangeEndLine) {
        $PortRangeEnd = [int]($portRangeEndLine -split "=")[1]
    }
}
$BuildCommand = "build"                      # 构建命令
$ServerBuildCommand = "server:build"         # 后端构建命令（可选）
$ClientBuildCommand = "client:build"         # 前端构建命令（可选）
$DbGenerateCommand = "db:generate"           # 数据库生成命令（可选）
$EcosystemConfig = "ecosystem.config.js"     # PM2 配置文件
$ServerScript = "./dist/server/index.js"     # 服务器入口文件

# 函数：打印消息
function Write-Message {
    param(
        [string]$Message
    )
    Write-Host $Message
}

# 函数：检查命令是否存在
function Test-Command {
    param([string]$Command)
    
    try {
        Get-Command $Command -ErrorAction Stop | Out-Null
        return $true
    } catch {
        return $false
    }
}

# 函数：检查文件是否存在
function Test-FileExists {
    param([string]$FilePath)
    
    if (Test-Path $FilePath) {
        return $true
    } else {
        Write-Host "警告: $FilePath 文件不存在"
        return $false
    }
}

# 函数：检查端口是否被占用
function Test-Port {
    param([int]$Port)
    
    try {
        $connection = Test-NetConnection -ComputerName "localhost" -Port $Port -InformationLevel Quiet -WarningAction SilentlyContinue
        return -not $connection
    } catch {
        # 如果 Test-NetConnection 不可用，使用 netstat
        $netstat = netstat -an | Select-String ":$Port "
        return $netstat.Count -eq 0
    }
}

# 函数：自动分配可用端口
function Find-AvailablePort {
    param(
        [int]$StartPort,
        [int]$EndPort
    )
    
    for ($port = $StartPort; $port -le $EndPort; $port++) {
        if (Test-Port -Port $port) {
            return $port
        }
    }
    
    Write-Host "错误: 在端口范围 $StartPort-$EndPort 内未找到可用端口"
    exit 1
}

# 函数：执行命令并检查结果
function Invoke-CommandWithCheck {
    param(
        [string]$Command,
        [string]$Description
    )
    
    Write-Host "$Description"
    
    try {
        Invoke-Expression $Command
        if ($LASTEXITCODE -eq 0) {
            Write-Host "$Description 完成"
        } else {
            Write-Host "$Description 失败"
            exit 1
        }
    } catch {
        Write-Host "$Description 失败: $($_.Exception.Message)"
        exit 1
    }
}

# 函数：检查 package.json 中是否存在指定脚本
function Test-PackageScript {
    param([string]$ScriptName)
    
    if (Test-Path "package.json") {
        $packageJson = Get-Content "package.json" | ConvertFrom-Json
        if ($packageJson.scripts -and $packageJson.scripts.$ScriptName) {
            return $true
        }
    }
    return $false
}

# 主函数
function Main {
    Write-Host "开始部署 $AppName"
    
    # 智能端口分配
    Write-Host "配置应用端口"
    if ($AppPort -eq "auto") {
        $assignedPort = Find-AvailablePort -StartPort $PortRangeStart -EndPort $PortRangeEnd
        Write-Host "自动分配端口: $assignedPort"
        $AppPort = $assignedPort
    } else {
        Write-Host "检查指定端口 $AppPort"
        if (-not (Test-Port -Port $AppPort)) {
            Write-Host "端口 $AppPort 已被占用，自动分配新端口"
            $assignedPort = Find-AvailablePort -StartPort $PortRangeStart -EndPort $PortRangeEnd
            Write-Host "重新分配端口: $assignedPort"
            $AppPort = $assignedPort
        } else {
            Write-Host "端口 $AppPort 可用"
        }
    }
    
    # 检查必要的工具
    Write-Host "检查环境依赖"
    
    # 检查 Node.js
    if (Test-Command "node") {
        $nodeVersion = node --version
        Write-Host "Node.js 版本: $nodeVersion"
    } else {
        Write-Host "Node.js 未安装，请先安装 Node.js"
        exit 1
    }
    
    # 检查包管理器（优先使用 pnpm）
    $pkgManager = ""
    if (Test-Command "pnpm") {
        $pkgManager = "pnpm"
        $pkgVersion = pnpm --version
        Write-Host "pnpm 版本: $pkgVersion"
    } elseif (Test-Command "yarn") {
        $pkgManager = "yarn"
        $pkgVersion = yarn --version
        Write-Host "yarn 版本: $pkgVersion"
    } elseif (Test-Command "npm") {
        $pkgManager = "npm"
        $pkgVersion = npm --version
        Write-Host "npm 版本: $pkgVersion"
    } else {
        Write-Host "未找到包管理器 (pnpm/yarn/npm)"
        exit 1
    }
    
    # 检查或安装 PM2
    if (Test-Command "pm2") {
        $pm2Version = pm2 --version
        Write-Host "PM2 版本: $pm2Version"
    } else {
        Write-Host "PM2 未安装，正在安装"
        try {
            npm install -g pm2
            npm install -g pm2-windows-startup
            Write-Host "PM2 安装完成"
        } catch {
            Write-Host "PM2 安装失败"
            exit 1
        }
    }
    
    # 安装依赖
    Invoke-CommandWithCheck "$pkgManager install" "安装项目依赖"
    
    # 生成数据库客户端（如果存在相关命令）
    if (Test-PackageScript $DbGenerateCommand) {
        Invoke-CommandWithCheck "$pkgManager run $DbGenerateCommand" "生成数据库客户端"
    }
    
    # 构建项目
    if (Test-PackageScript $BuildCommand) {
        # 使用统一构建命令
        Invoke-CommandWithCheck "$pkgManager run $BuildCommand" "构建项目"
    } else {
        # 分别构建前后端
        if (Test-PackageScript $ServerBuildCommand) {
            Invoke-CommandWithCheck "$pkgManager run $ServerBuildCommand" "构建后端服务"
        }
        
        if (Test-PackageScript $ClientBuildCommand) {
            Invoke-CommandWithCheck "$pkgManager run $ClientBuildCommand" "构建前端应用"
        }
    }
    
    # 创建日志目录
    Write-Host "创建日志目录"
    if (!(Test-Path "logs")) {
        New-Item -ItemType Directory -Path "logs" | Out-Null
        Write-Host "日志目录创建完成"
    } else {
        Write-Host "日志目录已存在"
    }
    
    # 检查并创建 .env 文件，自动配置端口
    if (!(Test-Path ".env")) {
        if (Test-Path ".env.example") {
            Write-Host "从配置模板创建 .env 文件"
            Copy-Item ".env.example" ".env"
            Write-Host ".env 文件已创建"
        } else {
            Write-Host "未找到 .env.example 配置模板文件"
        }
    }
    
    # 自动更新 .env 文件中的端口配置
    if (Test-Path ".env") {
        Write-Host "更新 .env 文件中的端口配置"
        $envContent = Get-Content ".env"
        
        # 更新端口配置
        $portUpdated = $false
        $corsUpdated = $false
        $newContent = @()
        
        foreach ($line in $envContent) {
            if ($line -match "^PORT=") {
                $newContent += "PORT=$AppPort"
                $portUpdated = $true
            } elseif ($line -match "^CORS_ORIGIN=") {
                $newContent += "CORS_ORIGIN=http://localhost:$AppPort"
                $corsUpdated = $true
            } else {
                $newContent += $line
            }
        }
        
        # 如果没有找到端口配置，添加新的
        if (-not $portUpdated) {
            $newContent += "PORT=$AppPort"
        }
        if (-not $corsUpdated) {
            $newContent += "CORS_ORIGIN=http://localhost:$AppPort"
        }
        
        $newContent | Set-Content ".env"
        Write-Host "端口配置已更新为: $AppPort"
    }
    
    # 检查并配置 PM2 配置文件
    if (!(Test-Path $EcosystemConfig)) {
        if (Test-Path "ecosystem.config.template.js") {
            Write-Host "复制 PM2 配置模板"
            Copy-Item "ecosystem.config.template.js" $EcosystemConfig
        } elseif (Test-Path "ecosystem.config.cjs") {
            $EcosystemConfig = "ecosystem.config.cjs"
        } else {
            Write-Host "未找到 PM2 配置文件，将使用默认配置"
            # 创建基本的 PM2 配置
            $defaultConfig = @"
module.exports = {
  apps: [
    {
      name: '$AppName',
      script: '$ServerScript',
      instances: 1,
      exec_mode: 'fork',
      autorestart: true,
      watch: false,
      max_memory_restart: '1G',
      env: {
        NODE_ENV: 'production',
        PORT: $AppPort
      },
      error_file: './logs/err.log',
      out_file: './logs/out.log',
      log_file: './logs/combined.log',
      time: true
    }
  ]
};
"@
            Set-Content -Path $EcosystemConfig -Value $defaultConfig -Encoding UTF8
        }
    }
    
    # 自动更新 PM2 配置文件中的端口和应用名
    if (Test-Path $EcosystemConfig) {
        Write-Host "更新 PM2 配置文件"
        $configContent = Get-Content $EcosystemConfig -Raw
        
        # 更新应用名称
        $configContent = $configContent -replace "name: 'your-app-name'", "name: '$AppName'"
        $configContent = $configContent -replace 'name: "your-app-name"', "name: `"$AppName`""
        
        # 更新端口配置
        $configContent = $configContent -replace "PORT: \d+", "PORT: $AppPort"
        
        # 更新服务器脚本路径
        $configContent = $configContent -replace "script: '[^']*'", "script: '$ServerScript'"
        $configContent = $configContent -replace 'script: "[^"]*"', "script: `"$ServerScript`""
        
        $configContent | Set-Content $EcosystemConfig
        Write-Host "PM2 配置已更新"
    }
    
    # 停止现有的 PM2 进程
    Write-Host "停止现有服务"
    try {
        pm2 stop $EcosystemConfig 2>$null
        pm2 delete $EcosystemConfig 2>$null
    } catch {
        # 忽略错误，可能是首次部署
    }
    
    # 启动 PM2 服务
    Invoke-CommandWithCheck "pm2 start $EcosystemConfig" "启动服务"
    
    # 保存 PM2 配置
    Invoke-CommandWithCheck "pm2 save" "保存 PM2 配置"
    
    # 设置 PM2 开机自启 (Windows)
    Write-Host "设置开机自启"
    try {
        pm2-startup install
        Write-Host "开机自启设置完成"
    } catch {
        Write-Host "开机自启设置失败，请手动配置"
    }
    
    Write-Host "部署完成"
    Write-Host "部署信息:"
    Write-Host "   应用名称: $AppName"
    Write-Host "   应用端口: $AppPort"
    Write-Host "   PM2 配置: $EcosystemConfig"
    Write-Host "   服务器脚本: $ServerScript"
    Write-Host ""
    Write-Host "查看服务状态: pm2 status"
    Write-Host "查看日志: pm2 logs $AppName"
    Write-Host "应用访问地址: http://localhost:$AppPort"
    Write-Host ""
    Write-Host "生产环境提醒:"
    Write-Host "1. 确保已正确配置 .env 文件中的数据库连接"
    Write-Host "2. 配置反向代理处理静态文件和负载均衡"
    Write-Host "3. 启用 HTTPS"
    Write-Host "4. 定期备份数据库和重要文件"
}

# 脚本入口
if ($MyInvocation.InvocationName -ne '.') {
    Main
}