# AI 自动执行：Windows EXE 部署方案

> **目标**：AI 读完本文档后，创建必要文件，然后执行 `pnpm run build:exe` 生成 `release/` 目录。

---

## 🎯 最终交付物

```
release/
├── {EXE_NAME}.exe        # 主程序
├── start.bat             # 启动脚本（英文，避免乱码）
├── install-service.bat   # Windows 服务安装
├── .env.example          # 配置模板
├── dist/                 # 前端静态文件
├── uploads/              # 上传目录
├── logs/                 # 日志目录
└── 部署说明.txt          # 使用指南
```

---

## 📋 AI 执行清单（按顺序执行）

### ✅ 步骤 1：分析项目

```
读取以下文件获取信息：
├── package.json          → 项目名称、依赖列表
├── .env 或 .env.example  → 端口号 PORT
├── api/routes/           → 所有路由文件名
└── vite.config.ts        → 是否有前端
```

**提取信息：**
- `PROJECT_NAME`: package.json 的 name 字段
- `EXE_NAME`: 项目名转 PascalCase（如 `ai-learning` → `AILearning`）
- `PORT`: .env 中的 PORT 值，默认 3000
- `ROUTES`: api/routes/ 下所有 .ts 文件名（不含扩展名）
- `HAS_FRONTEND`: 是否存在 vite.config.ts

### ✅ 步骤 2：生成授权密钥

生成唯一密钥（两个文件必须一致）：
```
LICENSE_SECRET = "{EXE_NAME}_2025_SECRET_{随机6位大写字母数字}"
示例: "AILearning_2025_SECRET_X7K9M2"
```

### ✅ 步骤 3：创建/更新文件

按以下顺序创建文件（参考 `templates/` 目录下的模板）：

#### 3.1 `api/utils/license.ts` - 授权验证模块
参考 `templates/license.ts`，修改 `LICENSE_SECRET` 为步骤2生成的密钥。

#### 3.2 `api/standalone.ts` - EXE 入口文件
参考 `templates/standalone.ts`，根据 `api/routes/` 目录自动生成路由导入和注册。

**路由生成规则：**

```typescript
// 示例：api/routes/ 下有 auth.ts, user.ts, course.ts
// 生成导入：
import authRoutes from './routes/auth.js';
import userRoutes from './routes/user.js';
import courseRoutes from './routes/course.js';

// 生成注册：
app.use('/api/auth', authRoutes);
app.use('/api/user', userRoutes);
app.use('/api/course', courseRoutes);
```

#### 3.3 `scripts/build-exe.js` - 打包脚本
参考 `templates/build-exe.js`，修改 CONFIG 配置项。

**重要**：`build-exe.js` 会自动生成 `install-service.bat`，模板参考 `templates/install-service.bat.template`。
- 将 `{{EXE_NAME}}` 替换为实际的 EXE 名称
- **路径处理关键点**：必须去掉 `%~dp0` 末尾的反斜杠，否则服务启动会报"目录名称无效"

#### 3.4 `scripts/generate-license.ts` - 授权生成工具（开发者用）
参考 `templates/generate-license.ts`，确保 `LICENSE_SECRET` 与 `license.ts` 一致。

#### 3.5 `生成授权.bat` - 开发者用（放在项目根目录）

```bat
@echo off
title Generate License - Developer Only
cd /d "%~dp0"

echo.
echo ========================================
echo   License Generator (Developer Only)
echo ========================================
echo.

call npx tsx scripts/generate-license.ts

echo.
pause
```

#### 3.6 更新 `package.json`

确保有以下脚本：
```json
{
  "scripts": {
    "build:exe": "node scripts/build-exe.js",
    "generate:license": "npx tsx scripts/generate-license.ts"
  }
}
```

### ✅ 步骤 4：执行打包

**AI 直接执行以下命令：**

```bash
pnpm run build:exe
```

打包脚本会自动：
1. 构建前端（如果有）
2. 用 esbuild 打包后端
3. 用 pkg 生成 EXE
4. 复制必要文件到 release/
5. 生成 start.bat、install-service.bat、部署说明.txt

### ✅ 步骤 5：验证 release 目录

确认生成的 `release/` 目录包含：
- [ ] `{EXE_NAME}.exe` - 主程序
- [ ] `start.bat` - 启动脚本
- [ ] `install-service.bat` - Windows 服务管理脚本（含菜单界面）
- [ ] `.env.example` - 配置模板
- [ ] `dist/` - 前端文件（如果有）
- [ ] `部署说明.txt` - 使用说明

**install-service.bat 功能说明：**
- 自动检测管理员权限
- 显示当前服务状态（运行中/已停止/未安装）
- 菜单式操作界面：
  - [1] 下载 NSSM（首次使用）
  - [2] 安装服务（开机自启）
  - [3] 启动服务
  - [4] 停止服务
  - [5] 卸载服务
  - [6] 查看服务状态
  - [0] 退出

---

## 🚀 部署用户使用流程

```
1. 收到 release/ 目录
2. 复制 .env.example 为 .env，编辑配置
3. 双击 start.bat
   ├── 检查 .env → 不存在则提示创建
   ├── 检查 license.key → 不存在则显示机器码
   └── 都通过 → 启动程序
4. 将机器码发给开发者
5. 收到 license.key 放到目录
6. 再次双击 start.bat → 成功运行
```

---

## ⚠️ 重要提醒

1. **密钥一致性**：`license.ts` 和 `generate-license.ts` 中的 `LICENSE_SECRET` 必须完全相同
2. **不要泄露**：`scripts/generate-license.ts` 和 `生成授权.bat` 不要给客户
3. **中文文件用 GBK 编码**：`部署说明.txt` 使用 `iconv-lite` 写入 GBK 编码
4. **原生模块**：确保 `bcrypt` 已替换为 `bcryptjs`
5. **bat 文件用英文**：`start.bat` 使用英文避免乱码问题
6. **install-service.bat 路径处理**：
   ```bat
   :: 必须去掉 %~dp0 末尾的反斜杠，否则 NSSM 启动服务会报"目录名称无效"
   set "CURRENT_DIR=%~dp0"
   if "%CURRENT_DIR:~-1%"=="\" set "CURRENT_DIR=%CURRENT_DIR:~0,-1%"
   set "EXE_PATH=%CURRENT_DIR%\{EXE_NAME}.exe"
   ```

---

## 📝 AI 执行完成后输出

```
═══════════════════════════════════════════════════════════════
  ✅ EXE 打包完成！
═══════════════════════════════════════════════════════════════

release/ 目录已生成，包含：
  • {EXE_NAME}.exe         - 主程序
  • start.bat              - 启动脚本
  • install-service.bat    - 服务安装脚本
  • .env.example           - 配置模板
  • 部署说明.txt           - 使用指南

发给客户部署：
  1. 将 release/ 目录发给客户
  2. 客户运行 start.bat 获取机器码
  3. 运行 生成授权.bat 生成 license.key 发给客户

═══════════════════════════════════════════════════════════════
```
