# Node.js 生产环境部署指南

## 方案特点

- **智能端口分配**：开发环境固定3000端口，生产环境自动分配可用端口（6000-6999）
- **自动化部署**：自动生成和配置所有必要文件
- **跨平台支持**：Linux/macOS 和 Windows 双平台
- **生产就绪**：包含完整的错误处理、日志管理、进程监控

## 快速开始

### 一键部署

**Linux/macOS:**
```bash
# 赋予执行权限并运行
chmod +x deploy.sh
./deploy.sh
```

**Windows:**
```powershell
# 以管理员身份运行 PowerShell
.\deploy.ps1
```

### 手动配置

```bash
# 1. 复制环境配置模板
cp .env.example .env

# 2. 编辑配置文件
# 启用生产环境配置部分，根据项目需要修改配置
# 更改所有安全相关的密钥和密码

# 3. 运行部署脚本
# Linux/macOS: ./deploy.sh
# Windows: .\deploy.ps1
```

## 文件说明

| 文件 | 用途 | 必需 |
|------|------|------|
| `deploy.sh` | Linux/macOS 部署脚本 | 是 |
| `deploy.ps1` | Windows 部署脚本 | 是 |
| `ecosystem.config.template.js` | PM2 配置模板 | 是 |
| `.env.example` | 环境配置模板 | 是 |

## 配置说明

### 端口配置

**端口管理机制**：所有端口配置统一从 `.env` 文件读取，确保配置一致性

1. **配置优先级**：
   - 优先从 `.env` 文件读取 `PORT_RANGE_START` 和 `PORT_RANGE_END`
   - 如果 `.env` 文件不存在或未配置，使用自动分配（默认范围 6000-6999）
   - 部署脚本自动从配置文件读取端口范围，无需手动修改脚本

2. **端口分配模式**：
   - **自动模式**（推荐）：`PORT=auto` 在配置范围内自动分配可用端口
   - **指定模式**：`PORT=具体端口号` 使用指定端口
   - **冲突处理**：如指定端口被占用，自动切换到可用端口

### 统一配置方法

**在 `.env` 文件中配置**（推荐方式）：

```bash
# 端口管理配置（统一管理所有端口）
# 端口管理配置
PORT=auto                         # 生产环境自动分配端口（或指定具体端口）
PORT_RANGE_START=6000             # 自动分配端口范围起始
PORT_RANGE_END=6999               # 自动分配端口范围结束

# 开发环境配置
# PORT=3000                       # 开发环境固定端口

# 生产环境
# PORT=auto                       # 生产环境自动分配端口
```

**部署脚本自动读取配置**：
- `deploy.sh` 和 `deploy.ps1` 会自动从 `.env` 文件读取端口配置
- `ecosystem.config.template.js` 从环境变量读取端口设置
- 无需手动修改脚本中的端口配置

## 部署流程

### 执行步骤

1. **项目分析**：检查 `package.json` 获取项目信息
2. **配置模板**：复制 `.env.example` 为 `.env` 并根据项目调整
3. **端口配置**：在 `.env` 文件中设置端口范围和应用端口
4. **统一管理**：所有端口配置从 `.env` 文件统一读取，确保一致性
5. **执行部署**：运行对应平台的部署脚本（自动读取端口配置）

### 部署命令

```bash
# 生产环境部署流程：
# 1. 分析项目结构和 package.json
# 2. 复制 .env.example 为 .env 并配置端口范围
# 3. 设置生产端口(auto)
# 4. 执行对应平台的部署脚本
# 5. 所有端口配置统一从 .env 文件管理
```

### 部署示例

```bash
# 1. 分析项目结构
# 检查 package.json 获取应用名称和构建脚本

# 2. 准备配置文件
cp .env.example .env
# 根据项目需要修改 .env 中的配置

# 3. 执行部署（脚本会自动处理端口分配和配置更新）
# Linux/macOS:
chmod +x deploy.sh
./deploy.sh

# Windows:
.\deploy.ps1
```

## 自动化部署流程

### 执行步骤

1. **环境检查**：验证 Node.js、npm/yarn、PM2 等依赖
2. **端口分配**：智能检测并分配可用端口
3. **依赖安装**：安装项目依赖包
4. **配置生成**：自动创建和配置 `.env`、PM2 配置文件
5. **项目构建**：执行构建命令
6. **数据库处理**：运行数据库迁移/生成（如需要）
7. **服务启动**：使用 PM2 启动应用
8. **状态验证**：检查服务运行状态

### 配置文件自动处理

- **`.env` 文件**：自动设置端口、CORS 等配置
- **PM2 配置**：自动更新应用名、端口、脚本路径
- **端口冲突**：自动检测并重新分配端口

## 部署后管理

### 常用命令

```bash
# 查看服务状态
pm2 status

# 查看日志
pm2 logs [app-name]

# 重启服务
pm2 restart [app-name]

# 停止服务
pm2 stop [app-name]

# 删除服务
pm2 delete [app-name]
```

### 端口管理

```bash
# 查看端口占用
netstat -tulpn | grep :端口号

# 修改端口（编辑 .env 文件后重启）
pm2 restart [app-name]
```

## 故障排除

### 常见问题

**端口冲突**
- 脚本会自动处理，无需手动干预
- 如需指定端口，确保该端口未被占用

**权限问题**
- Linux/macOS: 使用 `chmod +x deploy.sh` 赋予执行权限
- Windows: 以管理员身份运行 PowerShell

**依赖安装失败**
- 检查网络连接
- 尝试使用 `npm config set registry https://registry.npmmirror.com`

**PM2 启动失败**
- 检查 `ecosystem.config.js` 配置
- 确保服务器脚本路径正确

### 日志查看

```bash
# 实时查看日志
pm2 logs [app-name] --lines 100

# 查看错误日志
pm2 logs [app-name] --err

# 清空日志
pm2 flush
```

## 安全建议

1. **环境变量**：敏感信息使用环境变量，不要硬编码
2. **端口安全**：生产环境建议使用反向代理
3. **权限控制**：最小权限原则，避免使用 root 用户
4. **HTTPS**：生产环境启用 HTTPS
5. **防火墙**：配置适当的防火墙规则

## 性能优化

1. **集群模式**：PM2 集群模式充分利用多核 CPU
2. **静态文件**：使用 Nginx 处理静态文件
3. **缓存策略**：配置适当的缓存机制
4. **监控告警**：设置性能监控和告警

## 反向代理配置

### Nginx 配置示例

```nginx
server {
    listen 80;
    server_name your-domain.com;
    
    location / {
        proxy_pass http://localhost:$APP_PORT;  # 应用端口（动态分配）
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```
---

> **说明**：此部署方案支持自动化部署，可批量部署多个项目而不产生端口冲突。适用于 Node.js 全栈应用的生产环境部署和管理。