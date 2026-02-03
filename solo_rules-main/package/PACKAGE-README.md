# 项目自动打包工具

这是一个跨平台的项目自动打包工具，可以将当前项目打包成标准的 ZIP 文件，支持自动依赖安装和自定义排除规则。

## 🚀 快速开始

### 所有平台通用 (推荐)
```bash
# 直接运行，会自动检查并安装依赖
node package-project.cjs
```

### 前提条件
- 已安装 Node.js (版本 12 或更高)
- 工具会自动检查并安装 `archiver` 依赖包

## 📋 功能特性

- ✅ 跨平台支持 (Windows, Linux, macOS)
- ✅ 自动依赖检查和安装
- ✅ 智能排除常见的不需要打包的文件和文件夹
- ✅ **保护源代码目录** (`src/` 和 `api/` 目录永不被排除)
- ✅ 支持自定义排除规则
- ✅ 支持通配符匹配
- ✅ 实时显示打包进度
- ✅ 自动生成带时间戳的文件名
- ✅ 高压缩比 (压缩级别 9)
- ✅ 防止符号链接循环
- ✅ 完善的错误处理

## 🛠️ 命令行选项

```bash
# 显示帮助信息
node package-project.cjs --help

# 创建默认配置文件
node package-project.cjs --config

# 列出当前排除的文件和文件夹
node package-project.cjs --list

# 预览将要打包的文件（不实际创建ZIP）
node package-project.cjs --dry-run
```

## ⚙️ 自定义配置

在项目根目录创建 `package-config.json` 文件来自定义配置：

```json
{
  "projectName": "我的项目",
  "excludes": [
    "自定义文件夹",
    "*.backup",
    "test-data",
    "private-files"
  ]
}
```

### 配置说明

- `projectName`: 自定义项目名称（用于 ZIP 文件名）
- `excludes`: 额外要排除的文件和文件夹列表（会与默认排除项合并）

### 排除规则

支持以下几种排除规则：

1. **精确匹配**: `node_modules` - 排除名为 node_modules 的文件夹
2. **通配符**: `*.log` - 排除所有 .log 文件
3. **路径匹配**: `temp` - 排除 temp 文件夹

### 🔒 保护规则

**重要**：以下目录下的文件**永远不会被排除**，即使匹配了排除规则：

- `src/` - 源代码目录
- `api/` - API 代码目录

这确保了你的核心代码文件不会因为通配符规则（如 `*.tar`）而被误排除。

## 📦 默认排除项

工具默认会排除以下文件和文件夹：

### 依赖和构建产物
```
node_modules, dist, build, .vite
```

### 版本控制和 IDE
```
.git, .vscode, .idea
```

### 测试和覆盖率
```
coverage, .nyc_output
```

### 日志文件
```
logs, *.log, npm-debug.log*, yarn-debug.log*, yarn-error.log*
```

### 临时文件
```
temp, tmp, *.tmp, *.temp, .cache, .parcel-cache
```

### 环境配置
```
.env.local, .env.development.local, .env.test.local, .env.production.local
```

### 压缩包（避免重复打包）
```
*.zip, *.rar, *.7z, *.tar, *.tar.gz, *.tar.bz2
```

### 其他
```
.DS_Store, Thumbs.db, .npm, .eslintcache, .next, .nuxt, 
.vuepress/dist, .serverless, .fusebox, .dynamodb, .tern-port, 
.trae, uploads, solo_rules
```

**注意**：即使文件匹配上述规则，`src/` 和 `api/` 目录下的文件也不会被排除。

## 🔧 依赖要求

- Node.js (版本 12 或更高)
- npm 包: `archiver` (会自动安装)

## 📝 使用示例

### 基本使用
```bash
# 直接运行打包
node package-project.cjs
```

### 创建配置文件
```bash
node package-project.cjs --config
```

### 预览打包内容
```bash
node package-project.cjs --dry-run
```

### 查看排除列表
```bash
node package-project.cjs --list
```

## 📁 输出文件

打包完成后，会在项目根目录生成一个ZIP文件，文件名格式为：
```
项目名称-YYYY-MM-DDTHH-MM-SS.zip
```

例如：`cross_border_erp_sanbox-2024-01-15T14-30-25.zip`

## 🐛 故障排除

### 问题：Node.js 未安装
**解决方案**：
- Windows: 访问 https://nodejs.org/ 下载安装
- Ubuntu/Debian: `sudo apt-get install nodejs npm`
- CentOS/RHEL: `sudo yum install nodejs npm`
- macOS: `brew install node`

### 问题：自动安装依赖失败
**解决方案**：
```bash
# 手动安装依赖
npm install archiver
```

### 问题：权限不足
**解决方案**：
- 确保对当前目录有读写权限
- Linux/macOS: 可能需要使用 `sudo` 权限

### 问题：某些文件被意外排除
**解决方案**：
1. 使用 `--dry-run` 预览将要打包的文件
2. 检查文件是否在 `src/` 或 `api/` 目录下（这些目录受保护）
3. 检查 `package-config.json` 中的自定义排除规则
4. 使用 `--list` 查看当前所有排除规则

### 问题：通配符规则误杀文件
**示例**：`*.tar` 误排除了 `textarea.tsx`

**已修复**：v2.0 版本已修复通配符匹配 bug，现在：
- `*.tar` 只匹配 `file.tar`，不会匹配 `textarea.tsx`
- `*.log` 只匹配 `error.log`，不会匹配 `dialog.tsx`
- `*.temp` 只匹配 `file.temp`，不会匹配 `levelAttempts.ts`

## 🔄 版本历史

### v2.0 (当前版本)
- ✅ 修复通配符匹配 bug（`*.tar` 不再误杀 `textarea.tsx`）
- ✅ 添加源代码目录保护（`src/` 和 `api/` 永不被排除）
- ✅ 改进路径匹配逻辑（`temp` 不会误匹配 `temporary`）
- ✅ 增强错误处理（防止符号链接循环、权限问题）
- ✅ 跨平台路径兼容性改进

### v1.0
- 基础打包功能
- 自动依赖安装
- 自定义配置支持

## 📄 许可证

MIT License

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！

# 作者
W