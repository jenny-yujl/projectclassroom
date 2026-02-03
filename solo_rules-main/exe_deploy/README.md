# Node.js 项目打包 Windows EXE 方案

将 Node.js Web 项目打包成带授权验证的 Windows 可执行文件。

## 🤖 AI 自动生成

对 AI 助手说：

```
请根据 solo_rules-main/exe_deploy/AI_RULES.md 为当前项目生成 Windows EXE 部署方案
```

AI 会自动：
1. 分析项目结构
2. 生成所有必要文件（license.ts, standalone.ts, build-exe.js, generate-license.ts）
3. 执行 `pnpm run build:exe` 生成 `release/` 目录

## 📁 文件结构

```
solo_rules-main/exe_deploy/
├── AI_RULES.md                        # AI 执行规则（核心文档）
├── README.md                          # 本文件
├── templates/                         # 模板文件
│   ├── standalone.ts                  # EXE 入口模板
│   ├── license.ts                     # 授权验证模块
│   ├── generate-license.ts            # 授权生成工具
│   ├── build-exe.js                   # 打包脚本
│   └── install-service.bat.template   # Windows 服务管理脚本模板
├── 操作手册-部署人员.md                # 给客户看
└── 操作手册-开发者.md                  # 给开发者看
```

## 🎯 打包产物

```
release/
├── {EXE_NAME}.exe      # 主程序（名称由配置决定）
├── start.bat           # 启动脚本（英文避免乱码）
├── install-service.bat # Windows 服务管理（菜单式）
├── .env.example        # 配置模板
├── dist/               # 前端静态文件
├── uploads/            # 上传目录
├── logs/               # 日志目录
└── 部署说明.txt        # 使用指南
```

**install-service.bat 菜单：**
`[1]下载NSSM` `[2]安装服务` `[3]启动` `[4]停止` `[5]卸载` `[6]状态` `[0]退出`

## 📋 部署流程

```
开发者                              部署用户
   │                                   │
   ├─ pnpm run build:exe               │
   │  生成 release/ 目录               │
   │                                   │
   ├─ 发送 release/ ───────────────────┤
   │                                   │
   │                        复制 .env.example 为 .env
   │                        运行 start.bat
   │                        获取机器码
   │                                   │
   │    ◄────── 发送机器码 ────────────┤
   │                                   │
   ├─ 运行 生成授权.bat                │
   │  生成 license.key                 │
   │                                   │
   ├─ 发送 license.key ────────────────┤
   │                                   │
   │                        放置 license.key
   │                        再次运行 → 成功 ✓
```

## ⚠️ 注意事项

1. `bcrypt` 需替换为 `bcryptjs`（原生模块无法打包）
2. `license.ts` 和 `generate-license.ts` 中的密钥必须一致
3. 授权生成脚本不要给客户
4. bat 文件使用英文避免乱码问题
5. install-service.bat 中路径必须去掉末尾反斜杠（已在模板中处理）
