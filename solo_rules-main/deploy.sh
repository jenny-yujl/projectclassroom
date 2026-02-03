#!/bin/bash

# Node.js 生产环境自动化部署脚本 - Linux/macOS
# Automated production deployment script for Node.js applications

set -e  # 遇到错误时退出

# 配置变量（根据项目需要修改）
APP_NAME="your-app-name"                    # 应用名称
APP_PORT="auto"                            # 应用端口（auto=自动分配，或指定端口）

# 从 .env 文件读取端口配置（如果存在）
if [ -f ".env" ] && grep -q "^PORT=" .env; then
    APP_PORT=$(grep "^PORT=" .env | cut -d'=' -f2)
fi

# 端口范围配置（用于自动分配）
PORT_RANGE_START=6000
PORT_RANGE_END=6999
if [ -f ".env" ]; then
    if grep -q "^PORT_RANGE_START=" .env; then
        PORT_RANGE_START=$(grep "^PORT_RANGE_START=" .env | cut -d'=' -f2)
    fi
    if grep -q "^PORT_RANGE_END=" .env; then
        PORT_RANGE_END=$(grep "^PORT_RANGE_END=" .env | cut -d'=' -f2)
    fi
fi
BUILD_COMMAND="build"                      # 构建命令
SERVER_BUILD_COMMAND="server:build"        # 后端构建命令（可选）
CLIENT_BUILD_COMMAND="client:build"        # 前端构建命令（可选）
DB_GENERATE_COMMAND="db:generate"          # 数据库生成命令（可选）
ECOSYSTEM_CONFIG="ecosystem.config.js"     # PM2 配置文件
SERVER_SCRIPT="./dist/server/index.js"     # 服务器入口文件

# 函数：打印消息
print_message() {
    echo "$1"
}

# 函数：检查命令是否存在
check_command() {
    if ! command -v $1 &> /dev/null; then
        echo "错误: $1 未安装，请先安装 $1"
        exit 1
    fi
}

# 函数：检查文件是否存在
check_file() {
    if [ ! -f "$1" ]; then
        echo "警告: $1 文件不存在"
        return 1
    fi
    return 0
}

# 函数：检查端口是否被占用
check_port() {
    local port=$1
    if command -v lsof &> /dev/null; then
        # 使用 lsof 检查端口
        if lsof -Pi :$port -sTCP:LISTEN -t >/dev/null 2>&1; then
            return 1  # 端口被占用
        else
            return 0  # 端口可用
        fi
    elif command -v netstat &> /dev/null; then
        # 使用 netstat 检查端口
        if netstat -ln | grep ":$port " >/dev/null 2>&1; then
            return 1  # 端口被占用
        else
            return 0  # 端口可用
        fi
    else
        # 如果没有可用的工具，尝试连接端口
        if timeout 1 bash -c "</dev/tcp/localhost/$port" >/dev/null 2>&1; then
            return 1  # 端口被占用
        else
            return 0  # 端口可用
        fi
    fi
}

# 函数：自动分配可用端口
find_available_port() {
    local start_port=$1
    local end_port=$2
    
    for ((port=start_port; port<=end_port; port++)); do
        if check_port $port; then
            echo $port
            return 0
        fi
    done
    
    echo "错误: 在端口范围 $start_port-$end_port 内未找到可用端口"
    exit 1
}

# 函数：执行命令并检查结果
execute_command() {
    local command="$1"
    local description="$2"
    
    echo "$description"
    if eval "$command"; then
        echo "$description 完成"
    else
        echo "错误: $description 失败"
        exit 1
    fi
}

# 主函数
main() {
    echo "开始部署 $APP_NAME"
    
    # 检查必要的工具
    echo "检查环境依赖"
    check_command "node"
    NODE_VERSION=$(node --version)
    echo "Node.js 版本: $NODE_VERSION"
    
    # 检查包管理器（优先使用 pnpm）
    if command -v pnpm &> /dev/null; then
        PKG_MANAGER="pnpm"
        PKG_VERSION=$(pnpm --version)
        echo "pnpm 版本: $PKG_VERSION"
    elif command -v yarn &> /dev/null; then
        PKG_MANAGER="yarn"
        PKG_VERSION=$(yarn --version)
        echo "yarn 版本: $PKG_VERSION"
    elif command -v npm &> /dev/null; then
        PKG_MANAGER="npm"
        PKG_VERSION=$(npm --version)
        echo "npm 版本: $PKG_VERSION"
    else
        echo "错误: 未找到包管理器 (pnpm/yarn/npm)"
        exit 1
    fi
    
    # 检查或安装 PM2
    if ! command -v pm2 &> /dev/null; then
        echo "PM2 未安装，正在安装"
        npm install -g pm2
    else
        PM2_VERSION=$(pm2 --version)
        echo "PM2 版本: $PM2_VERSION"
    fi
    
    # 安装依赖
    execute_command "$PKG_MANAGER install" "安装项目依赖"
    
    # 生成数据库客户端（如果存在相关命令）
    if check_file "package.json" && grep -q "\"$DB_GENERATE_COMMAND\"" package.json; then
        execute_command "$PKG_MANAGER run $DB_GENERATE_COMMAND" "生成数据库客户端"
    fi
    
    # 构建项目
    if check_file "package.json" && grep -q "\"$BUILD_COMMAND\"" package.json; then
        # 使用统一构建命令
        execute_command "$PKG_MANAGER run $BUILD_COMMAND" "构建项目"
    else
        # 分别构建前后端
        if check_file "package.json" && grep -q "\"$SERVER_BUILD_COMMAND\"" package.json; then
            execute_command "$PKG_MANAGER run $SERVER_BUILD_COMMAND" "构建后端服务"
        fi
        
        if check_file "package.json" && grep -q "\"$CLIENT_BUILD_COMMAND\"" package.json; then
            execute_command "$PKG_MANAGER run $CLIENT_BUILD_COMMAND" "构建前端应用"
        fi
    fi
    
    # 创建日志目录
    execute_command "mkdir -p logs" "创建日志目录"
    
    # 智能端口分配
    echo "配置应用端口"
    if [ "$APP_PORT" = "auto" ]; then
        ASSIGNED_PORT=$(find_available_port $PORT_RANGE_START $PORT_RANGE_END)
        echo "自动分配端口: $ASSIGNED_PORT"
        APP_PORT=$ASSIGNED_PORT
    else
        if check_port $APP_PORT; then
            echo "指定端口 $APP_PORT 可用"
        else
            echo "指定端口 $APP_PORT 被占用，自动分配新端口"
            ASSIGNED_PORT=$(find_available_port $PORT_RANGE_START $PORT_RANGE_END)
            echo "自动分配端口: $ASSIGNED_PORT"
            APP_PORT=$ASSIGNED_PORT
        fi
    fi
    
    # 检查并创建 .env 文件，自动配置端口
    if ! check_file ".env"; then
        if check_file ".env.example"; then
            echo "从配置模板创建 .env 文件"
            cp .env.example .env
            echo ".env 文件已创建（请启用生产环境配置部分）"
        else
            echo "警告: 未找到 .env.example 配置模板文件"
        fi
    fi
    
    # 自动更新 .env 文件中的端口配置
    if [ -f ".env" ]; then
        echo "更新 .env 文件中的端口配置"
        # 使用 sed 更新端口配置
        if grep -q "^PORT=" .env; then
            sed -i "s/^PORT=.*/PORT=$APP_PORT/" .env
        else
            echo "PORT=$APP_PORT" >> .env
        fi
        
        # 更新 CORS 配置
        if grep -q "^CORS_ORIGIN=" .env; then
            sed -i "s|^CORS_ORIGIN=.*|CORS_ORIGIN=http://localhost:$APP_PORT|" .env
        else
            echo "CORS_ORIGIN=http://localhost:$APP_PORT" >> .env
        fi
        
        echo "端口配置已更新为: $APP_PORT"
    fi
    
    # 检查并配置 PM2 配置文件
    if ! check_file "$ECOSYSTEM_CONFIG"; then
        if check_file "ecosystem.config.template.js"; then
            echo "复制 PM2 配置模板"
            cp ecosystem.config.template.js "$ECOSYSTEM_CONFIG"
        elif check_file "ecosystem.config.cjs"; then
            ECOSYSTEM_CONFIG="ecosystem.config.cjs"
        else
            echo "警告: 未找到 PM2 配置文件，将使用默认配置"
            # 创建基本的 PM2 配置
            cat > "$ECOSYSTEM_CONFIG" << EOF
module.exports = {
  apps: [
    {
      name: '$APP_NAME',
      script: '$SERVER_SCRIPT',
      instances: 1,
      exec_mode: 'fork',
      autorestart: true,
      watch: false,
      max_memory_restart: '1G',
      env: {
        NODE_ENV: 'production',
        PORT: $APP_PORT
      },
      error_file: './logs/err.log',
      out_file: './logs/out.log',
      log_file: './logs/combined.log',
      time: true
    }
  ]
};
EOF
        fi
    fi
    
    # 自动更新 PM2 配置文件中的端口和应用名
    if [ -f "$ECOSYSTEM_CONFIG" ]; then
        echo "更新 PM2 配置文件"
        # 更新应用名称
        sed -i "s/name: 'your-app-name'/name: '$APP_NAME'/g" $ECOSYSTEM_CONFIG
        sed -i "s/name: \"your-app-name\"/name: \"$APP_NAME\"/g" $ECOSYSTEM_CONFIG
        
        # 更新端口配置
        sed -i "s/PORT: [0-9]\+/PORT: $APP_PORT/g" $ECOSYSTEM_CONFIG
        
        # 更新服务器脚本路径
        sed -i "s|script: '.*'|script: '$SERVER_SCRIPT'|g" $ECOSYSTEM_CONFIG
        sed -i "s|script: \".*\"|script: \"$SERVER_SCRIPT\"|g" $ECOSYSTEM_CONFIG
        
        echo "PM2 配置已更新"
    fi
    
    # 停止现有的 PM2 进程
    echo "停止现有服务"
    pm2 stop "$ECOSYSTEM_CONFIG" 2>/dev/null || true
    pm2 delete "$ECOSYSTEM_CONFIG" 2>/dev/null || true
    
    # 启动 PM2 服务
    execute_command "pm2 start $ECOSYSTEM_CONFIG" "启动服务"
    
    # 保存 PM2 配置
    execute_command "pm2 save" "保存 PM2 配置"
    
    # 设置 PM2 开机自启
    echo "设置开机自启"
    pm2 startup || echo "警告: 请手动执行 PM2 提示的命令来设置开机自启"
    
    echo "部署完成"
    echo "部署信息:"
    echo "   应用名称: $APP_NAME"
    echo "   应用端口: $APP_PORT"
    echo "   PM2 配置: $ECOSYSTEM_CONFIG"
    echo "   服务器脚本: $SERVER_SCRIPT"
    echo "查看服务状态: pm2 status"
    echo "查看日志: pm2 logs $APP_NAME"
    echo "应用访问地址: http://localhost:$APP_PORT"
    echo ""
    echo "生产环境提醒:"
    echo "1. 确保已正确配置 .env 文件中的数据库连接"
    echo "2. 配置反向代理处理静态文件和负载均衡"
    echo "3. 启用 HTTPS"
    echo "4. 定期备份数据库和重要文件"
}

# 脚本入口
if [[ "${BASH_SOURCE[0]}" == "${0}" ]]; then
    main "$@"
fi