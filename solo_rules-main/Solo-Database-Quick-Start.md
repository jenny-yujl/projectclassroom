# Solo模式 数据库快速开始指南（MySQL 与 PostgreSQL 分离版）

本项目在 Solo 开发模式下，提供 MySQL 与 PostgreSQL 两套完全独立的启动脚本与 Docker Compose 配置：
- MySQL：start-db.ps1 + docker-compose.db.yml
- PostgreSQL：start-pg.ps1 + docker-compose.pg.yml

二者完全分开，不会相互影响。你可以按需选择其一运行，也可以两者都具备以适配不同项目需求。

## MySQL 使用

见下方 MySQL 小节（与之前一致，已支持自动推断、会话稳定名与防冲突）。

## PostgreSQL 使用

- 启动或连接数据库（Windows PowerShell）：
```powershell
# 1) 默认：复用已运行容器或按需创建容器，自动检测数据库名并确保其存在
.\start-pg.ps1

# 2) 指定数据库名：
.\start-pg.ps1 -database myapp

# 3) 连接外部 PostgreSQL（优先外部，失败回退容器）：
.\start-pg.ps1 -host 127.0.0.1 -extPort 5433 -user postgres -password secret -database myapp

# 4) 强制使用容器（忽略外部参数）：
.\start-pg.ps1 -forceContainer -database myapp

# 5) 为同一 AI 会话生成稳定库名（推荐）
.\start-pg.ps1 -sessionId 4c8f
.\start-pg.ps1 -database myapp -sessionId teamA
```

- 自动数据库名推断逻辑（与 MySQL 脚本保持一致）：
  1) .env / .env.local / .env.development 的 DB_NAME；若无则从 DATABASE_URL 解析
  2) package.json 的 name
  3) 当前项目目录名
  4) 统一规范化（非法字符替换为下划线、数字开头加 db_ 前缀）

- 防冲突与会话稳定名：
  - 默认检测目标实例是否重名；冲突时按“时间戳 -> 计数 -> 随机4位”生成唯一名
  - -allowCollision 可关闭避重（不推荐）
  - -sessionId 将优先生成/复用 my_app_s{sessionId}

- 外部实例优先与容器回退：
  - 提供 -host/-extPort/-user/-password 时，优先在外部实例执行 CREATE DATABASE；失败回退容器

- 脚本输出最终连接信息与连接串示例，例如：
  - postgresql://postgres:password@localhost:5432/your_db

## MySQL 使用（原有说明节选）

- 启动或连接数据库：
```powershell
.\start-db.ps1
.\start-db.ps1 -database myapp
.\start-db.ps1 -host 127.0.0.1 -extPort 3307 -user root -password secret
.\start-db.ps1 -forceContainer
.\start-db.ps1 -sessionId 4c8f
```

- 自动推断、会话稳定名、防冲突、外部优先/容器回退与参数说明，均与 PostgreSQL 部分对称（详见上方 PostgreSQL 使用说明或原 MySQL 小节）。

## 注意事项

- 两套脚本与 Compose 文件互不影响；请不要在同一端口上同时运行两个数据库服务（默认 MySQL 3306，PostgreSQL 5432）。
- .env 中若有 DATABASE_URL，请留意协议（mysql://、postgresql://）及对应脚本。
- 生产环境请采用完善的凭据管理、权限控制与网络隔离策略。