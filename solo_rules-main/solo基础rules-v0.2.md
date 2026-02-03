# solo基础rules
## 1. 项目概述

本规则适用于基于现代化技术栈的全栈Web应用程序开发，集成了完整的前后端架构设计、技术栈选择、可选用户系统以及数据库方案。项目使用 TypeScript 开发，具备现代化的UI设计、数据管理、文件处理等功能。

### 1.1 核心原则
- **技术栈统一**：前后端使用统一的现代化技术栈，优先选择TypeScript生态
- **模块化设计**：采用组件化和模块化的开发方式，便于维护和扩展
- **用户体验优先**：提供现代化、美观的UI界面和流畅的用户交互体验
- **数据安全**：确保数据的安全存储和传输，采用业界标准的安全实践
- **可扩展性**：设计可扩展的架构，支持业务快速迭代和功能扩展

### 1.2 适用场景
- 企业级Web应用开发
- 创业项目快速原型开发
- 中小型商业应用系统
- 个人项目或学习项目
- 需要快速上线的MVP产品

## 2. 技术栈规范

### 2.1 前端技术栈

#### 核心框架与构建工具
- **React 19+** - 现代化的前端框架，使用函数组件和 Hooks
- **TypeScript 5.0+** - 类型安全的 JavaScript 超集
- **Vite 6.0+** - 现代化的前端构建工具，快速开发服务器
- **Wouter 或 React Router** - 路由管理

#### UI 组件库与样式（优先级排序）
**方案一：Tailwind + Radix UI（推荐）**
- **Tailwind CSS** - 实用优先的 CSS 框架
- **Radix UI** - 无样式的高质量 React 组件库
- **Framer Motion** - 动画库（可选）

**方案二：Ant Design**
- **Ant Design 5.0+** - 企业级UI设计语言

**方案三：Material-UI**
- **MUI (Material-UI)** - Google Material Design 实现

#### 表单处理与验证
- **React Hook Form** - 高性能的表单库
- **Zod** - TypeScript 优先的架构验证库
- **@hookform/resolvers** - 表单验证解析器

#### 状态管理（按需选择）
- **React Context + useState** - 简单状态管理
- **Zustand** - 轻量级状态管理（中等复杂度）
- **Redux Toolkit** - 复杂状态管理（大型应用）
- **TanStack React Query** - 服务端状态管理

#### 图标与图表
- **Lucide React** - 现代图标库（推荐）
- **React Icons** - 综合图标集合
- **Recharts** - React 图表组件（轻量级）
- **Chart.js + react-chartjs-2** - 复杂图表需求

### 2.2 后端技术栈

#### 核心框架
- **Node.js** - 服务器运行时环境
- **Express** - Web 应用框架
- **TypeScript** - 类型安全的服务器端开发

#### 数据库与 ORM（按优先级选择）
**方案一：Drizzle ORM（推荐）**
- **Drizzle ORM** - 现代化的 TypeScript ORM
- **Drizzle Kit** - 数据库迁移和管理工具

**方案二：Prisma**
- **Prisma** - 现代化数据库工具包
- **Prisma Client** - 类型安全的数据库客户端

**方案三：TypeORM**
- **TypeORM** - 功能丰富的 ORM

#### 身份验证（可选模块）
- **JWT（优先）** - JSON Web Token
- **Cookie 会话（备选）** - Passport.js / Express Session
- **bcrypt** - 密码哈希

### 2.3 数据库选择优先级
1. **MySQL** - 传统关系型数据库
2. **PostgreSQL** - 企业级应用首选
3. **SQLite** - 小型应用和原型开发
4. **Supabase** - 快速原型和全栈开发
5. **MongoDB** - 文档型数据存储需求
6. **云数据库** - 生产环境高可用需求

### 2.4 优先级规范（工具与策略）
- 数据库优先级：MySQL > PostgreSQL > SQLite > Supabase（其余保持原有排序）
- 认证优先级：JWT > Cookie（会话）
- 包管理器优先级：pnpm > npm > yarn
- 生成项目默认值（可根据需求覆盖）：pnpm + JWT + Drizzle ORM（可切换 Prisma/TypeORM）

## 3. 可选模块：用户系统

> **注意**：用户系统为可选模块，仅在需求明确要求或AI判断需要时实现。

### 3.1 何时启用用户系统
- 需求明确提到用户注册、登录功能
- 需要数据按用户隔离存储
- 涉及个人信息管理
- 需要权限控制和访问限制
- AI判断业务逻辑需要用户身份识别

### 3.2 用户系统核心需求
- 支持手机号+密码登录，系统自动创建用户账号
- 用户数据按账号ID进行隔离存储
- 如果是在原有系统上迭代新增用户系统，保持原有功能和UI布局不变

### 3.3 标准用户功能要求
如果需求没有特别定义用户系统细节，需要实现以下标准功能：

#### 用户界面要求
- **用户信息显示**：在站点合适位置显示用户头像+用户名
- **用户菜单**：点击头像或用户名弹出气泡列表悬浮窗，包含：
  - 用户名显示
  - 手机号显示  
  - 账号管理入口
  - 退出登录功能

#### 账号管理功能
- **个人信息管理弹窗**：包含两个tab页面
  - **基本信息tab**（默认显示）：
    - 头像编辑（支持本地上传）
    - 用户名编辑
    - 手机号显示（不可编辑）
    - 底部：取消/保存按钮
  
  - **修改密码tab**：
    - 当前密码输入框
    - 新密码输入框
    - 确认新密码输入框
    - 底部：取消/修改密码按钮

### 3.4 技术实现要求
- **数据存储**：如果需求没有特别要求前端存储，必须使用标准的前后端数据入库流程，将数据存储到数据库
- **安全要求**：
  - 密码必须进行安全哈希存储
  - 实现会话管理和token验证
  - 防止SQL注入和XSS攻击
- **数据隔离**：确保用户数据按用户ID进行严格隔离

## 4. 系统架构设计

### 4.1 整体架构

```mermaid
graph TD
    A[用户浏览器] --> B[登录页面]
    B --> C[用户认证服务]
    C --> D[主应用系统]
    D --> E[用户数据服务]
    E --> F[数据库层]
    
    G[管理员浏览器] --> H[管理后台]
    H --> I[用户管理服务]
    I --> F
    
    subgraph "前端层"
        B
        D
        H
    end
    
    subgraph "服务层"
        C
        E
        I
    end
    
    subgraph "数据层"
        F
    end
```

### 4.2 技术栈
- **前端**: React 19 + TypeScript + Ant Design + Vite 6
- **后端**: Node.js + Express + TypeScript
- **数据库**: 多种方案可选（详见数据库方案对比）。
数据库使用优先级MySQL > PostgreSQL > SQLite > Supabase > MongoDB > 云数据库。
请自适应选择你适配最好的方案
- **认证**: 认证优先级为 JWT > Cookie（会话）
- **状态管理**: React Context + localStorage

### 4.3 数据库方案对比

| 方案 | 适用场景 | 优势 | 劣势 | 部署复杂度 |
|------|----------|------|------|------------|
| SQLite | 开发环境、小规模部署 | 零配置、轻量级、无需服务器 | 不支持并发写入、功能有限 | ⭐ |
| MySQL/PostgreSQL | 中大型应用、自建服务器 | 功能完整、性能优秀、生态成熟 | 需要维护服务器、配置复杂 | ⭐⭐⭐ |
| MongoDB | 文档型数据、快速开发 | 灵活的数据结构、易于扩展 | 学习成本、数据一致性 | ⭐⭐ |
| Supabase | 快速原型、全栈开发 | 开箱即用、实时功能、认证集成 | 依赖第三方、成本较高 | ⭐ |
| 云数据库 | 生产环境、高可用 | 托管服务、自动备份、高可用 | 成本较高、厂商锁定 | ⭐⭐ |

### 4.4 单端口部署架构（强制要求）

> **重要**：所有基于此规则生成的项目必须采用单端口部署架构，前端通过后端服务器提供服务。

> **核心约束**：无论采用何种技术实现，必须确保：
> 1. 整个应用只使用一个端口（通常是3000）
> 2. 前端资源必须通过后端Express服务器提供
> 3. 严禁前后端分离的双端口模式（如前端5173+后端3000）
> 4. 开发和生产环境都必须保持单端口访问

#### 4.4.1 架构原则
- **统一端口**：整个应用只使用一个端口对外提供服务
- **后端托管前端**：Express服务器同时处理API请求和前端静态资源
- **开发环境热更新**：开发模式下支持前端热更新，同时保持单端口访问
- **生产环境优化**：生产模式下前端资源经过构建优化，由后端直接提供

#### 4.4.2 技术实现方案

**注意**：在实际项目中，如果Vite中间件在特定环境下出现兼容性问题（如Windows环境下的ESM模块导入问题），可以采用预构建静态文件服务作为备选方案，仍然保持单端口架构。

**项目端口配置**：
- **环境变量配置**：项目通过.env文件配置独立端口
- **端口冲突检测**：可选实现启动时的端口占用检测
- **自动端口分配**：当指定端口被占用时，自动分配可用端口

**开发环境配置**：
```typescript
// server/app.ts 或 src/server.ts
import express from 'express';
import { createProxyMiddleware } from 'http-proxy-middleware';
import path from 'path';

const app = express();
const PORT = process.env.PORT || 3000;

// API路由
app.use('/api', apiRoutes);

if (process.env.NODE_ENV === 'development') {
  // 开发环境：优先使用Vite中间件（推荐方案）
  try {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.ssrFixStacktrace);
    app.use(vite.middlewares);
    console.log('✅ Vite中间件集成成功');
  } catch (error) {
    // 备选方案：如果Vite中间件集成失败，使用预构建静态文件
    console.warn('⚠️ Vite中间件集成失败，使用备选方案');
    app.use(express.static(path.join(__dirname, '../dist')));
    app.get('*', (req, res) => {
      res.sendFile(path.join(__dirname, '../dist/index.html'));
    });
  }
} else {
  // 生产环境：提供构建后的静态文件
  app.use(express.static(path.join(__dirname, '../dist')));
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../dist/index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
```

**Vite配置（极简版）**：
```typescript
// vite.config.ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    outDir: 'dist'
  }
});
```

#### 4.4.3 项目结构要求
```
project-root/
├── src/                    # 前端源码
│   ├── components/
│   ├── pages/
│   └── main.tsx
├── server/                 # 后端源码
│   ├── routes/
│   ├── models/
│   └── app.ts
├── dist/                   # 前端构建输出（生产环境）
├── package.json
├── vite.config.ts
└── tsconfig.json
```

#### 4.4.4 开发流程
1. **启动开发环境**：
   ```bash
   npm run dev           # 启动开发服务器（集成前后端）
   ```

2. **访问应用**：
   - 统一访问：`http://localhost:3000`

3. **构建部署**：
   ```bash
   npm run build         # 构建应用
   npm start            # 启动生产服务器
   ```

#### 4.4.5 package.json脚本配置（极简版）
```json
{
  "scripts": {
    "dev": "tsx watch server/app.ts",
    "build": "vite build && tsc server/**/*.ts --outDir dist/server",
    "start": "node dist/server/app.js"
  }
}
```

#### 4.4.6 必需依赖（极简版）
```json
{
  "dependencies": {
    "express": "^4.18.0",
    "vite": "^4.0.0"
  },
  "devDependencies": {
    "tsx": "^3.12.0",
    "typescript": "^5.0.0"
  }
}
```

#### 4.4.7 优势说明
- **极简配置**：只需一个端口，一个启动命令
- **零配置开发**：无需代理设置，无CORS问题
- **AI友好**：配置简单，AI容易理解和生成
- **开发高效**：保持热更新，开发体验流畅

#### 4.4.8 常见问题处理

**问题1：Windows环境下ESM模块兼容性问题**
- **现象**：Vite中间件导入失败，出现模块路径错误
- **解决方案**：使用CommonJS require方式导入，或采用备选静态文件服务方案
- **代码示例**：
```typescript
// 方案1：CommonJS导入
const vite = require('vite');
// 方案2：备选静态文件服务（已在4.4.2节体现）
```

**问题2：Vite中间件集成失败**
- **现象**：页面访问空白，控制台无错误或模块加载失败
- **解决方案**：自动降级到预构建静态文件服务，保持单端口架构
- **注意事项**：确保运行`npm run build`生成dist目录

**问题3：热更新功能异常**
- **现象**：代码修改后页面不自动刷新
- **解决方案1**：检查HMR端口配置，确保WebSocket连接正常
- **解决方案2**：如果HMR失败，可手动刷新页面，不影响单端口架构

**问题4：生产环境部署问题**
- **现象**：生产环境访问404或静态资源加载失败
- **解决方案**：确保构建输出目录正确，检查静态文件路径配置
- **验证方法**：访问生产环境配置的端口（如`http://localhost:6000`）应能正常显示应用

**问题5：多项目同时开发时的端口冲突**
- **现象**：启动新项目时提示端口3000已被占用
- **解决方案1**：为每个项目分配不同端口（推荐）
  ```bash
  # 项目A使用3000端口
  PORT=3000 npm run dev
  
  # 项目B使用3001端口  
  PORT=3001 npm run dev
  
  # 项目C使用3002端口
  PORT=3002 npm run dev
  ```
- **解决方案2**：实现端口自动检测和分配
  ```typescript
  // 端口冲突检测示例
  const findAvailablePort = async (startPort: number) => {
    for (let port = startPort; port < startPort + 100; port++) {
      if (await isPortAvailable(port)) {
        return port;
      }
    }
    throw new Error('No available port found');
  };
  ```
- **最佳实践**：
  - 在项目README中明确标注使用的端口
  - 团队维护统一的端口分配表
  - 使用.env文件配置项目端口
  - 避免使用系统保留端口（如80、443、22等）

**重要提醒**：无论遇到何种技术问题，都必须保持单端口架构原则，不得回退到双端口模式。每个项目内部必须是单端口架构，项目间通过不同端口实现隔离。

## 5. 数据库方案详细设计

### 5.1 方案一：SQLite 数据库

#### 5.1.1 适用场景
- 开发环境和测试
- 小规模部署（<1000用户）
- 单机应用
- 快速原型开发

#### 5.1.2 数据表设计
```sql
-- 用户表
CREATE TABLE users (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    phone TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    last_login DATETIME,
    status TEXT DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'banned'))
);

-- 用户会话表
CREATE TABLE user_sessions (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    user_id TEXT NOT NULL,
    token_hash TEXT NOT NULL,
    expires_at DATETIME NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    ip_address TEXT,
    user_agent TEXT,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 创建索引
CREATE INDEX idx_users_phone ON users(phone);
CREATE INDEX idx_users_status ON users(status);
CREATE INDEX idx_user_sessions_user_id ON user_sessions(user_id);
CREATE INDEX idx_user_sessions_token_hash ON user_sessions(token_hash);
```

#### 5.1.3 连接配置
```typescript
// src/config/database.ts
import sqlite3 from 'sqlite3';
import { open } from 'sqlite';
import path from 'path';

export const initSQLiteDB = async () => {
  const db = await open({
    filename: path.join(process.cwd(), 'data', 'app.db'),
    driver: sqlite3.Database
  });
  
  // 启用外键约束
  await db.exec('PRAGMA foreign_keys = ON');
  
  return db;
};
```

#### 5.1.4 依赖安装
```bash
npm install sqlite3 sqlite
npm install @types/sqlite3 --save-dev
```

### 5.2 方案二：MySQL 数据库

#### 5.2.1 适用场景
- 中大型应用
- 高并发场景
- 需要复杂查询
- 团队熟悉MySQL

#### 5.2.2 数据表设计
```sql
-- 用户表
CREATE TABLE users (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    phone VARCHAR(20) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    last_login TIMESTAMP NULL,
    status ENUM('active', 'inactive', 'banned') DEFAULT 'active',
    INDEX idx_users_phone (phone),
    INDEX idx_users_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 用户会话表
CREATE TABLE user_sessions (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    user_id CHAR(36) NOT NULL,
    token_hash VARCHAR(255) NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    ip_address VARCHAR(45),
    user_agent TEXT,
    INDEX idx_user_sessions_user_id (user_id),
    INDEX idx_user_sessions_token_hash (token_hash),
    INDEX idx_user_sessions_expires_at (expires_at),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

#### 5.2.3 连接配置
```typescript
// src/config/database.ts
import mysql from 'mysql2/promise';

export const initMySQLDB = async () => {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '3306'),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'customer_service',
    charset: 'utf8mb4',
    timezone: '+00:00'
  });
  
  return connection;
};
```

#### 5.2.4 依赖安装
```bash
npm install mysql2
npm install @types/mysql2 --save-dev
```

### 5.3 方案三：PostgreSQL 数据库

#### 5.3.1 适用场景
- 企业级应用
- 需要高级SQL功能
- 数据完整性要求高
- 复杂数据类型支持

#### 5.3.2 数据表设计
```sql
-- 启用UUID扩展
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 用户表
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    phone VARCHAR(20) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    last_login TIMESTAMP WITH TIME ZONE,
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'banned'))
);

-- 用户会话表
CREATE TABLE user_sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash VARCHAR(255) NOT NULL,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    ip_address INET,
    user_agent TEXT
);

-- 创建索引
CREATE INDEX idx_users_phone ON users(phone);
CREATE INDEX idx_users_status ON users(status);
CREATE INDEX idx_user_sessions_user_id ON user_sessions(user_id);
CREATE INDEX idx_user_sessions_token_hash ON user_sessions(token_hash);
CREATE INDEX idx_user_sessions_expires_at ON user_sessions(expires_at);

-- 创建更新时间触发器
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
```

#### 5.3.3 连接配置
```typescript
// src/config/database.ts
import { Pool } from 'pg';

export const initPostgreSQLDB = () => {
  const pool = new Pool({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432'),
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'customer_service',
    ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
    max: 20,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 2000,
  });
  
  return pool;
};
```

#### 5.3.4 依赖安装
```bash
npm install pg
npm install @types/pg --save-dev
```

### 5.4 方案四：MongoDB 数据库

#### 5.4.1 适用场景
- 文档型数据存储
- 快速开发迭代
- 数据结构经常变化
- 需要水平扩展

#### 5.4.2 数据模型设计
```typescript
// src/models/User.ts
import { Schema, model, Document } from 'mongoose';

interface IUser extends Document {
  phone: string;
  passwordHash: string;
  createdAt: Date;
  updatedAt: Date;
  lastLogin?: Date;
  status: 'active' | 'inactive' | 'banned';
}

const userSchema = new Schema<IUser>({
  phone: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  passwordHash: {
    type: String,
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  },
  lastLogin: {
    type: Date
  },
  status: {
    type: String,
    enum: ['active', 'inactive', 'banned'],
    default: 'active',
    index: true
  }
});

// 更新时间中间件
userSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  next();
});

export const User = model<IUser>('User', userSchema);

// src/models/UserSession.ts
interface IUserSession extends Document {
  userId: string;
  tokenHash: string;
  expiresAt: Date;
  createdAt: Date;
  ipAddress?: string;
  userAgent?: string;
}

const userSessionSchema = new Schema<IUserSession>({
  userId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  tokenHash: {
    type: String,
    required: true,
    index: true
  },
  expiresAt: {
    type: Date,
    required: true,
    index: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  ipAddress: String,
  userAgent: String
});

export const UserSession = model<IUserSession>('UserSession', userSessionSchema);
```

#### 5.4.3 连接配置
```typescript
// src/config/database.ts
import mongoose from 'mongoose';

export const initMongoDB = async () => {
  const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/customer_service';
  
  await mongoose.connect(mongoUri, {
    maxPoolSize: 10,
    serverSelectionTimeoutMS: 5000,
    socketTimeoutMS: 45000,
  });
  
  console.log('MongoDB connected successfully');
  return mongoose.connection;
};
```

#### 5.4.4 依赖安装
```bash
npm install mongoose
npm install @types/mongoose --save-dev
```

### 5.5 方案五：Supabase 数据库

#### 5.5.1 适用场景
- 快速原型开发
- 全栈应用
- 需要实时功能
- 小团队开发

#### 5.5.2 数据表设计
```sql
-- 用户表 (与PostgreSQL相同)
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    phone VARCHAR(20) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    last_login TIMESTAMP WITH TIME ZONE,
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'banned'))
);

-- 权限设置
GRANT SELECT, INSERT, UPDATE ON users TO authenticated;
GRANT SELECT ON users TO anon;
```

#### 5.5.3 连接配置
```typescript
// src/config/supabase.ts
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseKey);
```

#### 5.5.4 依赖安装
```bash
npm install @supabase/supabase-js
```

### 5.6 方案六：云数据库服务

#### 5.6.1 AWS RDS (MySQL/PostgreSQL)

**适用场景**：
- 生产环境部署
- 需要高可用性
- 自动备份和恢复
- 企业级应用

**配置示例**：
```typescript
// AWS RDS PostgreSQL
export const initAWSRDS = () => {
  const pool = new Pool({
    host: process.env.RDS_ENDPOINT,
    port: 5432,
    user: process.env.RDS_USERNAME,
    password: process.env.RDS_PASSWORD,
    database: process.env.RDS_DATABASE,
    ssl: {
      rejectUnauthorized: false
    },
    max: 20,
    idleTimeoutMillis: 30000,
  });
  return pool;
};
```

#### 5.6.2 阿里云RDS

**配置示例**：
```typescript
// 阿里云RDS MySQL
export const initAliyunRDS = async () => {
  const connection = await mysql.createConnection({
    host: process.env.ALIYUN_RDS_HOST,
    port: 3306,
    user: process.env.ALIYUN_RDS_USER,
    password: process.env.ALIYUN_RDS_PASSWORD,
    database: process.env.ALIYUN_RDS_DATABASE,
    ssl: {
      rejectUnauthorized: false
    }
  });
  return connection;
};
```

#### 5.6.3 腾讯云CDB

**配置示例**：
```typescript
// 腾讯云CDB MySQL
export const initTencentCDB = async () => {
  const connection = await mysql.createConnection({
    host: process.env.TENCENT_CDB_HOST,
    port: 3306,
    user: process.env.TENCENT_CDB_USER,
    password: process.env.TENCENT_CDB_PASSWORD,
    database: process.env.TENCENT_CDB_DATABASE,
    ssl: {
      rejectUnauthorized: false
    }
  });
  return connection;
};
```

## 6. 数据库抽象层设计

为了支持多种数据库方案，我们需要创建一个统一的数据库抽象层：

### 6.1 数据库接口定义

```typescript
// src/interfaces/IDatabase.ts
export interface IUser {
  id: string;
  phone: string;
  passwordHash: string;
  createdAt: Date;
  updatedAt: Date;
  lastLogin?: Date;
  status: 'active' | 'inactive' | 'banned';
}

export interface IUserSession {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: Date;
  createdAt: Date;
  ipAddress?: string;
  userAgent?: string;
}

export interface IUserRepository {
  // 用户操作
  createUser(phone: string, passwordHash: string): Promise<IUser>;
  findUserByPhone(phone: string): Promise<IUser | null>;
  findUserById(id: string): Promise<IUser | null>;
  updateUserLastLogin(id: string): Promise<void>;
  updateUserStatus(id: string, status: string): Promise<void>;
  
  // 会话操作
  createSession(userId: string, tokenHash: string, expiresAt: Date, ipAddress?: string, userAgent?: string): Promise<IUserSession>;
  findSessionByTokenHash(tokenHash: string): Promise<IUserSession | null>;
  deleteSession(id: string): Promise<void>;
  deleteExpiredSessions(): Promise<void>;
  
  // 管理操作
  getUserList(page: number, limit: number, search?: string): Promise<{ users: IUser[], total: number }>;
}
```

### 6.2 数据库工厂模式

```typescript
// src/database/DatabaseFactory.ts
import { IUserRepository } from '../interfaces/IDatabase';
import { SQLiteUserRepository } from './repositories/SQLiteUserRepository';
import { MySQLUserRepository } from './repositories/MySQLUserRepository';
import { PostgreSQLUserRepository } from './repositories/PostgreSQLUserRepository';
import { MongoDBUserRepository } from './repositories/MongoDBUserRepository';
import { SupabaseUserRepository } from './repositories/SupabaseUserRepository';

export type DatabaseType = 'sqlite' | 'mysql' | 'postgresql' | 'mongodb' | 'supabase';

export class DatabaseFactory {
  static async createUserRepository(type: DatabaseType): Promise<IUserRepository> {
    switch (type) {
      case 'sqlite':
        return new SQLiteUserRepository();
      case 'mysql':
        return new MySQLUserRepository();
      case 'postgresql':
        return new PostgreSQLUserRepository();
      case 'mongodb':
        return new MongoDBUserRepository();
      case 'supabase':
        return new SupabaseUserRepository();
      default:
        throw new Error(`Unsupported database type: ${type}`);
    }
  }
}
```

### 6.3 SQLite 实现示例

```typescript
// src/database/repositories/SQLiteUserRepository.ts
import { IUserRepository, IUser, IUserSession } from '../../interfaces/IDatabase';
import { initSQLiteDB } from '../../config/database';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';

export class SQLiteUserRepository implements IUserRepository {
  private db: any;

  constructor() {
    this.initDatabase();
  }

  private async initDatabase() {
    this.db = await initSQLiteDB();
    await this.createTables();
  }

  private async createTables() {
    await this.db.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        phone TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        last_login DATETIME,
        status TEXT DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'banned'))
      );
      
      CREATE TABLE IF NOT EXISTS user_sessions (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        token_hash TEXT NOT NULL,
        expires_at DATETIME NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        ip_address TEXT,
        user_agent TEXT,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );
      
      CREATE INDEX IF NOT EXISTS idx_users_phone ON users(phone);
      CREATE INDEX IF NOT EXISTS idx_users_status ON users(status);
      CREATE INDEX IF NOT EXISTS idx_user_sessions_user_id ON user_sessions(user_id);
      CREATE INDEX IF NOT EXISTS idx_user_sessions_token_hash ON user_sessions(token_hash);
    `);
  }

  async createUser(phone: string, passwordHash: string): Promise<IUser> {
    const id = uuidv4();
    const now = new Date().toISOString();
    
    await this.db.run(
      'INSERT INTO users (id, phone, password_hash, created_at, updated_at) VALUES (?, ?, ?, ?, ?)',
      [id, phone, passwordHash, now, now]
    );
    
    return {
      id,
      phone,
      passwordHash,
      createdAt: new Date(now),
      updatedAt: new Date(now),
      status: 'active'
    };
  }

  async findUserByPhone(phone: string): Promise<IUser | null> {
    const row = await this.db.get('SELECT * FROM users WHERE phone = ?', [phone]);
    return row ? this.mapRowToUser(row) : null;
  }

  async findUserById(id: string): Promise<IUser | null> {
    const row = await this.db.get('SELECT * FROM users WHERE id = ?', [id]);
    return row ? this.mapRowToUser(row) : null;
  }

  async updateUserLastLogin(id: string): Promise<void> {
    const now = new Date().toISOString();
    await this.db.run('UPDATE users SET last_login = ?, updated_at = ? WHERE id = ?', [now, now, id]);
  }

  async updateUserStatus(id: string, status: string): Promise<void> {
    const now = new Date().toISOString();
    await this.db.run('UPDATE users SET status = ?, updated_at = ? WHERE id = ?', [status, now, id]);
  }

  async createSession(userId: string, tokenHash: string, expiresAt: Date, ipAddress?: string, userAgent?: string): Promise<IUserSession> {
    const id = uuidv4();
    const now = new Date().toISOString();
    
    await this.db.run(
      'INSERT INTO user_sessions (id, user_id, token_hash, expires_at, created_at, ip_address, user_agent) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [id, userId, tokenHash, expiresAt.toISOString(), now, ipAddress, userAgent]
    );
    
    return {
      id,
      userId,
      tokenHash,
      expiresAt,
      createdAt: new Date(now),
      ipAddress,
      userAgent
    };
  }

  async findSessionByTokenHash(tokenHash: string): Promise<IUserSession | null> {
    const row = await this.db.get('SELECT * FROM user_sessions WHERE token_hash = ? AND expires_at > ?', [tokenHash, new Date().toISOString()]);
    return row ? this.mapRowToSession(row) : null;
  }

  async deleteSession(id: string): Promise<void> {
    await this.db.run('DELETE FROM user_sessions WHERE id = ?', [id]);
  }

  async deleteExpiredSessions(): Promise<void> {
    await this.db.run('DELETE FROM user_sessions WHERE expires_at <= ?', [new Date().toISOString()]);
  }

  async getUserList(page: number, limit: number, search?: string): Promise<{ users: IUser[], total: number }> {
    const offset = (page - 1) * limit;
    let whereClause = '';
    let params: any[] = [];
    
    if (search) {
      whereClause = 'WHERE phone LIKE ?';
      params.push(`%${search}%`);
    }
    
    const users = await this.db.all(
      `SELECT * FROM users ${whereClause} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );
    
    const totalResult = await this.db.get(`SELECT COUNT(*) as count FROM users ${whereClause}`, params);
    
    return {
      users: users.map(this.mapRowToUser),
      total: totalResult.count
    };
  }

  private mapRowToUser(row: any): IUser {
    return {
      id: row.id,
      phone: row.phone,
      passwordHash: row.password_hash,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
      lastLogin: row.last_login ? new Date(row.last_login) : undefined,
      status: row.status
    };
  }

  private mapRowToSession(row: any): IUserSession {
    return {
      id: row.id,
      userId: row.user_id,
      tokenHash: row.token_hash,
      expiresAt: new Date(row.expires_at),
      createdAt: new Date(row.created_at),
      ipAddress: row.ip_address,
      userAgent: row.user_agent
    };
  }
}
```

## 7. 环境配置

### 7.1 环境变量配置

```bash
# .env
# 数据库类型选择
DATABASE_TYPE=sqlite # sqlite | mysql | postgresql | mongodb | supabase

# SQLite 配置
SQLITE_DB_PATH=./data/app.db

# MySQL 配置
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=customer_service

# PostgreSQL 配置
PG_HOST=localhost
PG_PORT=5432
PG_USER=postgres
PG_PASSWORD=your_password
PG_DATABASE=customer_service

# MongoDB 配置
MONGODB_URI=mongodb://localhost:27017/customer_service

# Supabase 配置
SUPABASE_URL=your_supabase_url
SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_KEY=your_supabase_service_key

# 云数据库配置
# AWS RDS
RDS_ENDPOINT=your_rds_endpoint
RDS_USERNAME=your_username
RDS_PASSWORD=your_password
RDS_DATABASE=customer_service

# 阿里云RDS
ALIYUN_RDS_HOST=your_host
ALIYUN_RDS_USER=your_user
ALIYUN_RDS_PASSWORD=your_password
ALIYUN_RDS_DATABASE=customer_service

# JWT 配置
JWT_SECRET=your_super_secret_jwt_key
JWT_EXPIRES_IN=7d
```

### 7.2 数据库初始化脚本

```typescript
// scripts/init-database.ts
import { DatabaseFactory, DatabaseType } from '../src/database/DatabaseFactory';
import dotenv from 'dotenv';

dotenv.config();

async function initDatabase() {
  const dbType = (process.env.DATABASE_TYPE || 'sqlite') as DatabaseType;
  
  console.log(`Initializing ${dbType} database...`);
  
  try {
    const userRepository = await DatabaseFactory.createUserRepository(dbType);
    console.log(`${dbType} database initialized successfully!`);
  } catch (error) {
    console.error('Database initialization failed:', error);
    process.exit(1);
  }
}

initDatabase();
```

## 8. 数据库选择建议

### 8.1 选择决策树

```mermaid
graph TD
    A[开始选择数据库] --> B{项目规模}
    B -->|小型项目/原型| C{部署方式}
    B -->|中大型项目| D{技术栈偏好}
    
    C -->|本地开发| E[SQLite]
    C -->|云端部署| F[Supabase]
    
    D -->|传统关系型| G{云服务偏好}
    D -->|文档型数据| H[MongoDB]
    
    G -->|自建服务器| I[MySQL/PostgreSQL]
    G -->|云托管| J{云服务商}
    
    J -->|AWS| K[AWS RDS]
    J -->|阿里云| L[阿里云RDS]
    J -->|腾讯云| M[腾讯云CDB]
```

### 8.2 推荐方案

| 场景 | 推荐方案 | 理由 |
|------|----------|------|
| 快速原型开发 | SQLite | 零配置，快速启动 |
| 小团队项目 | Supabase | 开箱即用，功能完整 |
| 企业级应用 | PostgreSQL + 云托管 | 功能强大，生态成熟 |
| 高并发场景 | MySQL + 读写分离 | 性能优秀，扩展性好 |
| 文档型数据 | MongoDB | 灵活的数据结构 |
| 成本敏感 | SQLite/自建MySQL | 无额外费用 |

### 8.3 迁移策略

由于采用了数据库抽象层设计，可以轻松在不同数据库方案之间迁移：

1. **开发阶段**：使用SQLite进行快速开发
2. **测试阶段**：切换到目标数据库进行测试
3. **生产阶段**：部署到云数据库或自建服务器

#### 现有表结构修改
为现有的业务表添加用户ID字段，实现数据隔离：

```sql
-- 客户表添加用户ID
ALTER TABLE customers ADD COLUMN user_id UUID REFERENCES users(id);
CREATE INDEX idx_customers_user_id ON customers(user_id);

-- 订单表添加用户ID
ALTER TABLE orders ADD COLUMN user_id UUID REFERENCES users(id);
CREATE INDEX idx_orders_user_id ON orders(user_id);

-- 消息表添加用户ID
ALTER TABLE messages ADD COLUMN user_id UUID REFERENCES users(id);
CREATE INDEX idx_messages_user_id ON messages(user_id);

-- AI训练数据表添加用户ID
ALTER TABLE training_sessions ADD COLUMN user_id UUID REFERENCES users(id);
CREATE INDEX idx_training_sessions_user_id ON training_sessions(user_id);
```

### 8.4 权限设置（适用于支持权限的数据库）
```sql
-- 为认证用户授权
GRANT SELECT, INSERT, UPDATE ON users TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON user_sessions TO authenticated;

-- 为匿名用户授权（仅登录相关）
GRANT SELECT ON users TO anon;
GRANT INSERT ON user_sessions TO anon;
```

## 9. API接口设计

### 9.1 认证相关API

#### 用户登录
```typescript
POST /api/auth/login

// 请求体
interface LoginRequest {
  phone: string;
  password: string;
}

// 响应体
interface LoginResponse {
  success: boolean;
  data?: {
    token: string;
    user: {
      id: string;
      phone: string;
      createdAt: string;
    };
    expiresAt: string;
  };
  error?: string;
}
```

#### 用户登出
```typescript
POST /api/auth/logout

// 请求头
Authorization: Bearer <token>

// 响应体
interface LogoutResponse {
  success: boolean;
  message: string;
}
```

#### 验证Token
```typescript
GET /api/auth/verify

// 请求头
Authorization: Bearer <token>

// 响应体
interface VerifyResponse {
  success: boolean;
  data?: {
    user: {
      id: string;
      phone: string;
    };
  };
  error?: string;
}
```

### 9.2 用户管理API（管理后台）

#### 获取用户列表
```typescript
GET /api/admin/users?page=1&limit=20&search=

// 响应体
interface UsersListResponse {
  success: boolean;
  data: {
    users: Array<{
      id: string;
      phone: string;
      status: string;
      createdAt: string;
      lastLogin: string;
    }>;
    total: number;
    page: number;
    limit: number;
  };
}
```

#### 更新用户状态
```typescript
PUT /api/admin/users/:id/status

// 请求体
interface UpdateUserStatusRequest {
  status: 'active' | 'inactive' | 'banned';
}
```

## 10. 前端组件设计

### 10.1 登录页面组件

```typescript
// src/pages/LoginPage.tsx
import React, { useState } from 'react';
import { Form, Input, Button, Card, Typography, message } from 'antd';
import { UserOutlined, LockOutlined, PhoneOutlined } from '@ant-design/icons';
import styled from 'styled-components';
import { useAuth } from '../hooks/useAuth';

const LoginContainer = styled.div`
  min-height: 100vh;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
`;

const LoginCard = styled(Card)`
  width: 100%;
  max-width: 400px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
  border-radius: 12px;
  
  .ant-card-body {
    padding: 40px;
  }
`;

const Logo = styled.div`
  text-align: center;
  margin-bottom: 32px;
  
  h1 {
    color: #1890ff;
    font-size: 24px;
    font-weight: 600;
    margin-bottom: 8px;
  }
  
  p {
    color: #666;
    font-size: 14px;
  }
`;

interface LoginForm {
  phone: string;
  password: string;
}

const LoginPage: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const [form] = Form.useForm();

  const handleLogin = async (values: LoginForm) => {
    setLoading(true);
    try {
      await login(values.phone, values.password);
      message.success('登录成功');
    } catch (error) {
      message.error('登录失败，请检查手机号和密码');
    } finally {
      setLoading(false);
    }
  };

  return (
    <LoginContainer>
      <LoginCard>
        <Logo>
          <h1>标题</h1>
          <p>站点欢迎语</p>
        </Logo>
        
        <Form
          form={form}
          onFinish={handleLogin}
          layout="vertical"
          size="large"
        >
          <Form.Item
            name="phone"
            label="账号/邮箱"
            rules={[
              { required: true, message: '请输入手机号' },
              { pattern: /^1[3-9]\d{9}$/, message: '请输入正确的手机号' }
            ]}
          >
            <Input
              prefix={<PhoneOutlined />}
              placeholder="请输入账号/邮箱"
            />
          </Form.Item>
          
          <Form.Item
            name="password"
            label="密码"
            rules={[
              { required: true, message: '请输入密码' },
              { min: 6, message: '密码至少6位' }
            ]}
          >
            <Input.Password
              prefix={<LockOutlined />}
              placeholder="请输入密码"
            />
          </Form.Item>
          
          <Form.Item>
            <Button
              type="primary"
              htmlType="submit"
              loading={loading}
              block
              style={{ height: '44px', fontSize: '16px' }}
            >
              登录
            </Button>
          </Form.Item>
        </Form>
      </LoginCard>
    </LoginContainer>
  );
};

export default LoginPage;
```

### 10.2 认证Hook

```typescript
// src/hooks/useAuth.ts
import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { authService } from '../services/authService';

interface User {
  id: string;
  phone: string;
  createdAt: string;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (phone: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAuthStatus();
  }, []);

  const checkAuthStatus = async () => {
    try {
      const token = localStorage.getItem('auth_token');
      if (token) {
        const response = await authService.verifyToken();
        if (response.success) {
          setUser(response.data.user);
        } else {
          localStorage.removeItem('auth_token');
        }
      }
    } catch (error) {
      localStorage.removeItem('auth_token');
    } finally {
      setLoading(false);
    }
  };

  const login = async (phone: string, password: string) => {
    const response = await authService.login(phone, password);
    if (response.success) {
      localStorage.setItem('auth_token', response.data.token);
      setUser(response.data.user);
    } else {
      throw new Error(response.error);
    }
  };

  const logout = async () => {
    try {
      await authService.logout();
    } finally {
      localStorage.removeItem('auth_token');
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider value={{
      user,
      loading,
      login,
      logout,
      isAuthenticated: !!user
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};
```

### 10.3 路由保护组件

```typescript
// src/components/ProtectedRoute.tsx
import React from 'react';
import { Navigate } from 'react-router-dom';
import { Spin } from 'antd';
import { useAuth } from '../hooks/useAuth';

interface ProtectedRouteProps {
  children: React.ReactNode;
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        height: '100vh' 
      }}>
        <Spin size="large" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
};

export default ProtectedRoute;
```
## 11. 安全考虑

### 11.1 密码安全
- 使用bcrypt进行密码哈希
- 密码最小长度6位
- 支持密码强度验证

### 11.2 Token安全
- JWT Token有效期7天
- Token存储在localStorage
- 支持Token刷新机制

### 11.3 API安全
- 所有API接口都需要认证
- 实现请求频率限制
- 添加CORS配置

### 11.4 数据安全
- 用户数据完全隔离
- 敏感信息加密存储
- 定期清理过期会话

## 12. 部署配置

### 12.1 环境变量
```bash
# .env
JWT_SECRET=your-super-secret-jwt-key
SUPABASE_URL=your-supabase-url
SUPABASE_ANON_KEY=your-supabase-anon-key
SUPABASE_SERVICE_KEY=your-supabase-service-key
```

### 12.2 构建配置
```json
{
  "scripts": {
    "build:main": "vite build --mode production",
    "build:admin": "vite build --mode admin",
    "preview": "vite preview --port 3000"
  }
}
```

### 12.3 Docker 部署配置

```dockerfile
# Dockerfile
FROM node:22-alpine

WORKDIR /app

# 复制依赖文件
COPY package*.json ./
RUN npm ci --only=production

# 复制源代码
COPY . .

# 构建应用
RUN npm run build

# 暴露端口
EXPOSE 3000

# 启动应用
CMD ["npm", "start"]
```

```yaml
# docker-compose.yml
version: '3.8'
services:
  app:
    build: .
    ports:
      - "3000:3000"
    environment:
      - DATABASE_TYPE=postgresql
      - DB_HOST=postgres
      - DB_USER=postgres
      - DB_PASSWORD=password
      - DB_NAME=customer_service
      - JWT_SECRET=your-secret-key
    depends_on:
      - postgres
      
  postgres:
    image: postgres:16
    environment:
      - POSTGRES_USER=postgres
      - POSTGRES_PASSWORD=password
      - POSTGRES_DB=customer_service
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports:
      - "5432:5432"
      
volumes:
  postgres_data:
```

## 13. 本地化部署与交付

### 13.1 交付目标
- 提供可在本地一键启动的完整站点（前端+后端+数据库）
- 支持开发模式热更新与生产模式稳定运行
- 支持数据持久化与环境隔离（dev/prod）

### 13.2 目录结构建议
- 根目录
  - client/ 前端工程（Vite + React + TS）
  - server/ 后端工程（Express + TS）
  - shared/ 前后端共享类型与常量（可选）
  - scripts/ 自动化脚本（可选）
  - .env、.env.development、.env.production 环境变量文件（或分别放在 client/server 内部）

### 13.3 环境变量模板
- server/.env.example（按所选数据库填写）
  - PORT=3000
  - NODE_ENV=development
  - JWT_SECRET=please_change_me
  - SESSION_SECRET=please_change_me
  - DB_TYPE=postgresql | mysql | sqlite | mongodb | supabase
  - DATABASE_URL=postgres://user:pass@localhost:5432/appdb
  - SQLITE_FILE=./data/app.db
  - PGHOST=localhost
  - PGPORT=5432
  - PGUSER=postgres
  - PGPASSWORD=postgres
  - PGDATABASE=appdb
  - DB_HOST=localhost
  - DB_PORT=3306
  - DB_USER=root
  - DB_PASSWORD=
  - DB_NAME=appdb
  - MONGODB_URI=mongodb://localhost:27017/appdb

- client/.env.example
  - VITE_API_BASE_URL=http://localhost:3000/api

> 复制为 .env 使用，并根据环境分别配置 .env.development 与 .env.production。

### 13.4 开发模式（本地）
- 安装依赖（推荐使用 pnpm，也可 npm/yarn）
  - 根目录执行：pnpm install （或 npm install）
- 初始化数据库（按所选ORM与数据库）
  - Drizzle：pnpm drizzle:push / npm run drizzle:push
  - Prisma：pnpm prisma:migrate / npm run prisma:migrate
  - 无 ORM：执行对应 SQL 初始化脚本
- 启动开发服务
  - 后端：pnpm dev:server（ts-node-dev / nodemon）
  - 前端：pnpm dev:client（Vite）
  - 根目录并行：pnpm dev（concurrently 启动前后端）
- 访问地址
  - 统一访问：http://localhost:3000
  - 后端API：http://localhost:3000/api

### 13.5 生产构建与运行
- 构建
  - 前端：pnpm build:client → 生成 client/dist
  - 后端：pnpm build:server → 生成 server/dist
- 数据库迁移
  - Drizzle / Prisma 迁移至生产库
- 启动
  - 后端：pnpm start:server（从 server/dist 启动）
  - 前端静态资源：
    - 方案A：由后端静态托管 client/dist（推荐中小型）
    - 方案B：Nginx/静态服务器托管 client/dist，后端仅提供 API
- 健康检查
  - 后端提供 GET /health 返回 {status: 'ok'}

### 13.6 Docker Compose（可选）
- docker-compose.yml（示意）
  - services:
    - db（postgres:16）
      - 环境变量：POSTGRES_USER/POSTGRES_PASSWORD/POSTGRES_DB
      - 端口：5432:5432
      - 卷：./data/postgres:/var/lib/postgresql/data
    - server（Node 运行后端）
      - 依赖 db
      - 环境变量：DATABASE_URL=postgres://… / JWT_SECRET / SESSION_SECRET
      - 端口：3000:3000
    - client（Nginx 托管前端构建产物）
      - 依赖 server
      - 端口：80:80
- 本地启动
  - docker compose up -d（首次需先构建镜像并执行迁移脚本）

### 13.7 脚本规范（建议）
- 根目录 package.json
  - dev、dev:client、dev:server
  - build、build:client、build:server
  - start、start:server
  - db:push（或 prisma:migrate）、db:seed
  - lint、format

### 13.8 部署与验收清单
- [ ] 本地可一键启动（dev 与 prod）
- [ ] 登录/退出/修改密码流程可用，用户数据按ID隔离
- [ ] 数据库持久化（重启不丢数据）
- [ ] API 健康检查通过
- [ ] 前端静态资源与后端 API 均可访问
- [ ] 环境变量在不同环境分别生效

## 14. 说明
- 本文档提供“通用基线 + 用户系统（可选）+ 完整本地化部署”三部分能力。
- 若你的项目不需要用户系统，可跳过相关章节；若需要，直接使用后文的数据库与抽象层实现参考。
- 如需，我可以基于此规则为你生成最小可运行模板（client/server 代码与脚本），确保即刻启动。

## 15. solo 模式示例 & 常见问题

### 15.1 完整开发流程示例

1. **项目初始化**
   ```bash
   mkdir my-project && cd my-project
   git init
   # 根据需要选择技术栈
   ```

2. **数据库选择**
   - MySQL/PostgreSQL 任选其一或其他数据库

3. **基础功能实现**
   - 用户认证系统
   - CRUD 基础操作
   - 前端界面开发

4. **部署准备**
   - 环境变量配置
   - 数据库迁移脚本
   - Docker 配置（可选）

### 15.2 SQL 文件管理与数据迁移

#### 15.2.1 开发阶段 SQL 导出

使用 Docker MySQL 容器时，可以随时导出数据结构和数据：

```bash
# 导出数据库结构和数据（完整备份）
docker exec solo-mysql mysqldump -u root -ppassword app_db > backup.sql

# 仅导出数据库结构（无数据）
docker exec solo-mysql mysqldump -u root -ppassword --no-data app_db > schema.sql

# 仅导出数据（无结构）
docker exec solo-mysql mysqldump -u root -ppassword --no-create-info app_db > data.sql

# 导出特定表
docker exec solo-mysql mysqldump -u root -ppassword app_db users orders > specific_tables.sql
```

#### 15.2.2 生产环境数据导入

上线时，可以使用导出的 SQL 文件快速设置生产数据库：

```bash
# 方式1：使用 mysql 命令行
mysql -h [生产DB主机] -u [用户名] -p [数据库名] < backup.sql

# 方式2：使用 Docker（如果生产也用容器）
docker exec -i [生产容器名] mysql -u root -p[密码] [数据库名] < backup.sql

# 方式3：分步导入（先结构后数据）
mysql -h [主机] -u [用户] -p [数据库] < schema.sql
mysql -h [主机] -u [用户] -p [数据库] < data.sql
```

#### 15.2.3 开发建议

1. **定期备份**：建议每天或每个功能节点导出一次 SQL
2. **版本管理**：将关键的 schema.sql 文件纳入 Git 版本控制
3. **初始化脚本**：为新开发者准备初始数据的 SQL 文件
4. **分环境管理**：
   - `dev_init.sql` - 开发环境初始数据
   - `test_data.sql` - 测试环境数据
   - `prod_schema.sql` - 生产环境表结构


### 15.3 面向AI编程助理的提示基础规则模板：文件上传与对象存储（本地/阿里云 OSS，可配置切换）

#### 15.3.0 文件上传基础流程（默认：本地 public 目录）
- 标准前端交互流程：点击“上传” → 弹出系统文件选择器 → 选择文件并确认 → 以 multipart/form-data 将二进制文件提交至 POST /api/upload。
- 标准后端处理（本地存储默认）：接收文件并校验类型/大小 → 将文件写入项目 public/uploads/YYYY/MM/ 目录，生成不重复文件名（保留原扩展名） → 通过静态资源中间件公开访问（如 /uploads/...）。
- 标准响应：返回 JSON { url, path, filename, size, mimetype }；其中 url 必须是前端可直接访问的地址（相对或绝对），建议返回绝对 URL。
- 标准入库：在业务层保存数据时，将返回的 url（或可还原为 url 的相对 path）写入数据库相应字段，例如 users.avatar_url。
- 标准调用示例（头像）：用户详情接口返回 avatar_url 字段 → 前端直接渲染 <img src={avatar_url} />。
- 扩展与切换：如配置使用对象存储（OSS），上传入口与返回结构保持一致，仅 url 改为 OSS/CDN 域名，业务层与前端代码不需要修改。

本章节提供一段可直接复制给 AI 编程助理的“实现指令模板”，用于在任意基于 Express + TypeScript 的项目中快速落地“本地存储/阿里云 OSS 可配置切换”的统一文件上传能力，且兼容已有本地文件访问与调用。只需修改 .env 配置即可在 local 与 oss 间切换，无需改动业务代码。

#### 15.3.1 使用场景与目标
- 通过新增一层“存储适配器”，实现本地与阿里云 OSS 的可插拔切换。
- 保持现有业务层/前端调用方式不变：统一走 POST /api/upload，返回 { url, key }。
- 兼容历史本地文件 URL 的访问，不强制迁移；可提供可选迁移脚本思路。

#### 15.3.2 约束与必须遵守的规则
- 仅通过 .env 配置切换存储驱动，不修改业务层代码。
- 统一接口：定义 IStorageAdapter，并实现 Local 与 OSS 两个适配器，暴露 upload/remove/getUrl。
- 使用 Multer 的 memoryStorage 作为上传接入层，限制大小与类型（从环境变量中读取）。
- 本地模式：将 UPLOAD_DIR 通过静态资源中间件挂到 STATIC_BASE_URL（如 /uploads）。
- OSS 模式：使用 ali-oss SDK；支持公有/私有桶与 CDN 域名；私有桶通过临时签名 URL 返回访问链接。
- 安全：不得打印/泄露 AK/SK；严格限制大小与类型；避免将密钥写入代码仓库。
- 代码风格与结构：TypeScript、模块化、最小侵入、单一职责；不引入与需求无关的包。

#### 15.3.3 环境变量（示例与说明）
- STORAGE_DRIVER=local|oss（默认 local）
- 本地存储：
  - UPLOAD_DIR=uploads（服务器本地保存目录，绝对或相对 process.cwd()）
  - STATIC_BASE_URL=/uploads（对外暴露的静态路径前缀，如 /uploads）
- 阿里云 OSS：
  - ALIYUN_OSS_ENDPOINT=oss-cn-xxx.aliyuncs.com
  - ALIYUN_OSS_BUCKET=your-bucket
  - ALIYUN_OSS_ACCESS_KEY_ID=xxx
  - ALIYUN_OSS_ACCESS_KEY_SECRET=xxx
  - ALIYUN_OSS_PREFIX=app-uploads/（可选，统一前缀）
  - ALIYUN_OSS_PUBLIC_DOMAIN=https://cdn.example.com（可选，若配置则用于拼接公开 URL）
  - ALIYUN_OSS_USE_SSL=true|false（可选，默认 true）
  - ALIYUN_OSS_PRIVATE=false|true（可选，是否私有桶，默认 false）
- 通用上传限制：
  - UPLOAD_MAX_SIZE_MB=10
  - UPLOAD_ALLOWED_MIME=image/jpeg,image/png,image/gif,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document

#### 15.3.4 存储适配层规范
- IStorageAdapter 接口：
  - upload(file, options?) => Promise<{ url: string; key: string; size?: number; mimeType?: string }>
    - file: { buffer: Buffer; originalname: string; mimetype: string }
    - options: { category?: string; acl?: 'public'|'private' }
  - remove(key: string): Promise<void>
  - getUrl(key: string, options?: { expiresIn?: number }): Promise<string>
- 目录结构建议：
  - api/utils/storage/
    - index.ts（工厂：根据 STORAGE_DRIVER 返回适配器实例）
    - local.ts（本地实现）
    - oss.ts（阿里云 OSS 实现）
  - api/routes/upload.ts（统一上传路由）

#### 15.3.5 后端落地步骤（执行顺序）
1) 依赖与中间件
- 安装依赖：ali-oss（仅在实现 OSS 适配器时使用）
- 使用 multer.memoryStorage() 接收文件，大小/类型限制从 .env 读取。

2) 本地适配器（local.ts）
- 生成 key：<prefix>/<yyyy>/<mm>/<dd>/<uuid><ext>
- 确保目录存在（递归创建），写入 file.buffer；
- url = `${STATIC_BASE_URL}/${key}`（注意去重斜杠与 Windows 路径分隔符处理）；
- remove：删除本地文件（存在则 unlink）；
- getUrl：返回 `${STATIC_BASE_URL}/${key}`。

3) OSS 适配器（oss.ts）
- 使用 ali-oss 构造 client；
- 生成 key 同上，并附加 ALIYUN_OSS_PREFIX（若有）；
- 上传：put(key, file.buffer, { headers: { 'Content-Type': file.mimetype } });
- 公有桶：
  - 若配置 ALIYUN_OSS_PUBLIC_DOMAIN，则 url = `${PUBLIC_DOMAIN}/${key}`；
  - 否则使用 endpoint + bucket 域名拼接公开 URL；
- 私有桶：
  - getUrl：使用签名 URL（默认过期 3600s，可通过参数覆盖）；
  - upload 返回 url 可选用一次性签名（或仅返回 key，由前端拉取展示时再换 URL）。

4) 工厂（index.ts）
- 读取 STORAGE_DRIVER，返回 LocalStorageAdapter 或 OSSStorageAdapter 实例；
- 统一导出 getStorage()；

5) 上传路由（api/routes/upload.ts）
- POST /api/upload，字段名 file，body 可选 category；
- 调用 getStorage().upload(file, { category })，统一返回 { url, key }；
- 错误处理：返回 400/500 对应信息；

6) 静态托管与 app.ts 修改
- 若 STORAGE_DRIVER=local：app.use(STATIC_BASE_URL, express.static(UPLOAD_DIR))；
- 其他路由、健康检查、全局错误处理照旧；

7) .env.example 同步
- 增加上述变量并给出合理默认值；

#### 15.3.6 兼容与迁移策略
- 切换驱动时不修改历史 URL；已有本地文件仍通过 STATIC_BASE_URL 访问；
- 如需统一到 OSS，提供离线迁移脚本思路（遍历本地文件→上传至 OSS→更新数据库 URL/Key）。

#### 15.3.7 前端调用约定
- 统一向 POST /api/upload 提交 multipart/form-data：字段名 `file`；可选 `category`；
- 成功返回：{ url, key }；前端和业务仅依赖 url 渲染展示，删除等操作用 key；
- 进阶：批量上传使用相同路由的 array/fields 变体，但返回结构保持 { url, key } 的数组形式。

#### 15.3.8 测试与验收清单
- 驱动切换：local ↔ oss 仅改 .env 即可，上传与访问均正常；
- 大小/类型限制：符合环境变量配置；
- 本地静态访问：STATIC_BASE_URL 对应的 URL 可直接访问；
- OSS 公有桶：返回公共 URL 可访问；
- OSS 私有桶：getUrl 返回的签名 URL 在过期时间内可访问；
- 兼容：历史本地 URL 不受影响；
- 回退：OSS 异常时切回 local 可用；
- 安全：AK/SK 不出现在日志、返回值或客户端代码中。

#### 15.3.9 指令范本

```
目标：为现有 Express + TypeScript 项目新增“统一文件上传能力”，支持 local 与阿里云 OSS 两种存储，通过 .env 配置切换，保持业务层调用不变，兼容历史本地文件访问。

必须遵守：
1) 仅通过 .env 切换 STORAGE_DRIVER（local|oss），不得修改业务层调用逻辑；
2) 定义 IStorageAdapter 接口并实现 Local 与 OSS 两个适配器（upload/remove/getUrl）；
3) 使用 multer.memoryStorage 接入；大小与类型限制从 .env 中读取；
4) local：将 UPLOAD_DIR 通过 app.use(STATIC_BASE_URL, express.static(UPLOAD_DIR)) 对外提供；
5) oss：使用 ali-oss；公有桶用公共域名返回 URL；私有桶通过签名 URL（默认 3600s）；
6) 新增 POST /api/upload：字段 file，返回 { url, key }；
7) 更新 .env.example，新增所有相关环境变量与默认值；
8) 禁止在日志或代码中泄露 AK/SK；

需要交付：
- api/utils/storage/index.ts（工厂）
- api/utils/storage/local.ts（本地适配器）
- api/utils/storage/oss.ts（OSS 适配器）
- api/routes/upload.ts（统一上传路由）
- app.ts 中的静态托管逻辑（仅 local 时启用）
- .env.example 更新

验证通过条件：
- 在 STORAGE_DRIVER=local 与 =oss 下，均能成功上传并获取可访问的 url；
- 历史本地 URL 不受影响；
- 类型/大小限制生效；
- 私有桶签名 URL 在有效期内可访问；
```

> 提示：如果你的项目结构与建议不同，允许在不改变上述“接口约定与行为”的前提下微调实现路径。

### 15.4 开发进度与进度跟踪（自动任务清单/看板）

进度管理指令模板，用于在接收到复杂开发需求时，自动拆分功能需求并创建结构化的开发进度跟踪清单。在开发过程中，必须严格按照此模板执行，确保任务状态及时更新，开发进度透明可控。

#### 15.4.1 使用场景与目标
- 当用户提出包含多个功能模块的开发需求时，AI 助理必须自动拆分为具体的开发任务。
- 创建结构化的任务清单，包含任务描述、优先级、依赖关系、完成状态等信息。
- 在开发过程中实时更新任务状态，让用户清楚了解整体进度和剩余工作量。
- 支持任务的动态调整，可根据开发过程中发现的新需求或问题增减任务项。

#### 15.4.2 约束与必须遵守的规则
- **强制创建任务清单**：对于包含 3 个以上功能点或预计开发时间超过 30 分钟的需求，必须创建任务清单。
- **实时状态更新**：每完成一个任务项，必须立即更新状态为"已完成"，不得批量更新。
- **单一任务原则**：同一时间只能有一个任务处于"进行中"状态，确保专注度。
- **任务粒度控制**：单个任务的预估完成时间不超过 2 小时，复杂任务需进一步拆分。
- **依赖关系管理**：明确标注任务间的依赖关系，确保按正确顺序执行。
- **错误处理机制**：遇到阻塞问题时，创建新的"问题解决"任务，而非直接标记原任务失败。

#### 15.4.3 任务清单结构规范
每个任务项必须包含以下信息：
- **任务ID**：唯一标识符（建议使用 UUID 格式）
- **任务描述**：简洁明确的任务说明（不超过 50 字）
- **状态**：pending（待开始）、in_progress（进行中）、completed（已完成）、blocked（阻塞）
- **优先级**：high（高）、medium（中）、low（低）
- **预估时间**：以分钟为单位的预估完成时间
- **依赖任务**：当前任务依赖的其他任务ID列表
- **相关文件**：涉及的主要文件路径列表
- **验收标准**：明确的完成标准，便于自检

#### 15.4.4 任务状态管理流程
1. **任务创建阶段**：
   - 分析用户需求，识别所有功能模块和技术要点
   - 按照依赖关系和优先级排序任务
   - 为每个任务分配唯一ID和详细描述
   - 设置合理的预估时间和验收标准

2. **任务执行阶段**：
   - 开始任务前，将状态更新为"in_progress"
   - 专注完成当前任务，避免同时处理多个任务
   - 遇到技术难题时，创建子任务或问题解决任务
   - 完成任务后，立即更新状态为"completed"

3. **进度汇报阶段**：
   - 定期（每完成 3-5 个任务）向用户汇报整体进度
   - 说明已完成的功能模块和剩余工作量
   - 如有计划调整，及时与用户沟通确认

#### 15.4.5 任务拆分最佳实践
- **按功能模块拆分**：用户管理、数据管理、界面开发、API开发等
- **按技术层次拆分**：数据库设计、后端逻辑、前端组件、接口联调等
- **按开发阶段拆分**：需求分析、架构设计、编码实现、测试验证、部署上线等
- **考虑依赖关系**：数据库 → 后端API → 前端界面 → 集成测试的顺序
- **预留缓冲时间**：为每个阶段预留 20% 的缓冲时间处理意外情况

#### 15.4.6 进度可视化建议
- 使用进度条显示整体完成百分比
- 用不同颜色标识任务状态（绿色=已完成，黄色=进行中，红色=阻塞）
- 提供任务完成时间线，便于用户了解开发节奏
- 支持按模块、优先级、状态等维度筛选任务

#### 15.4.7 异常情况处理
- **任务阻塞**：明确标注阻塞原因，创建解决方案任务
- **需求变更**：及时调整任务清单，与用户确认变更影响
- **技术难题**：创建研究任务，设定合理的解决时限
- **依赖冲突**：重新评估任务优先级和执行顺序

#### 15.4.8 指令范本

```
目标：为复杂开发需求建立结构化的进度跟踪机制，确保开发过程透明可控，用户能够实时了解项目进展。

必须遵守的核心规则：
1) 对于包含3个以上功能点的需求，必须创建详细的任务清单
2) 每个任务必须包含：ID、描述、状态、优先级、预估时间、依赖关系、相关文件、验收标准
3) 任务状态只能是：pending、in_progress、completed、blocked 四种之一
4) 同一时间只能有一个任务处于 in_progress 状态
5) 完成任务后必须立即更新状态，不得延迟或批量更新
6) 单个任务预估时间不超过2小时，超过则需进一步拆分
7) 遇到阻塞问题时，创建新的问题解决任务，不直接标记失败

任务清单格式要求：
- 使用结构化的任务列表，每个任务包含完整的元信息
- 按照依赖关系和优先级合理排序
- 为每个任务设定明确的验收标准
- 定期汇报整体进度和剩余工作量

执行流程：
1. 接收需求后，立即分析并创建完整的任务清单
2. 按顺序执行任务，开始前更新状态为 in_progress
3. 专注完成当前任务，避免同时处理多个任务
4. 完成后立即更新状态为 completed，并开始下一个任务
5. 每完成3-5个任务后，向用户汇报整体进度
6. 遇到问题时，及时创建解决方案任务并与用户沟通

验收标准：
- 任务清单结构完整，信息准确
- 任务状态更新及时，进度透明
- 依赖关系处理正确，执行顺序合理
- 问题处理机制有效，异常情况得到妥善解决
- 用户能够清楚了解项目进展和剩余工作量
```

#### 15.4.A 大型需求文档拆解SOP

当输入为多页、含“模块-二级模块-功能描述”结构的文档时，必须遵循以下SOP按功能点拆分任务：

1) 建立“模块→子功能→动作点”的三层清单
- 模块=文档中的一级模块（如：用户系统/业务域/管理后台/数据服务）
- 子功能=二级模块或页面（如：注册登录、仪表盘、资源管理、审批流程）
- 动作点=子功能中可被实现、可被验证的具体交互/接口/数据项（如：表单字段校验、CRUD API、状态机流转、分页与排序、上传限制、权限点等）

2) 为每个“动作点”生成独立任务，限定≤120分钟
- 每个任务必须落到可交付的工程产物：数据库迁移、后端API、前端页面/组件、联调用例、契约测试、权限校验、审计日志、文档与错误码
- 若估时>120分钟，继续拆分为更小任务（例如“复杂流程起草”可拆为：模型+迁移/创建API/结算或计算模块/联系人或地址簿/附件上传/条款校验/端到端用例等）

3) 固化可验收标准（Acceptance）
- API任务：接口定义/请求体验证/错误码矩阵/鉴权与RBAC/幂等性/日志与审计/契约测试通过
- 前端任务：UI结构与交互/表单校验规则/状态与错误提示/国际化与可用性/与API联通/空态与加载态
- 数据任务：主外键/索引/唯一性/约束/迁移可回滚/样例数据
- 流程任务：状态机定义/边界条件/可重复执行/可中断续作/事件记录

4) 构建依赖图并排序执行
- 通用顺序：数据库 → 后端API → 前端界面 → 集成测试 → 文档与演示
- 对跨模块依赖（如“A模块功能X依赖B模块数据或服务”）需在任务上显式标注依赖ID

5) 定义里程碑
- M0 基建可用：架构/认证/数据库/CI一键启动
- M1 核心业务MVP：围绕单一用户价值闭环的一组最小功能（示例：注册→核心操作→结果可见→审计留痕）
- 后续里程碑按模块扩展与体验优化（如：营销/客户/物流/分析/资金/集成等，依据项目具体域调整）

——

通用示例：将“用户注册”拆为最小可交付任务
- T-USER-101 注册API：校验+创建账户+重复检查+审计
  验收：接口文档/边界条件单测/错误码规范/鉴权规则/幂等保证
- T-USER-102 注册前端：表单字段+校验+提交+错误提示+成功跳转
  验收：与API联通/表单校验覆盖/可用性通过/空态与加载态

通用示例：将“复杂流程起草”拆分（仅示意）
- T-FLOW-121 模型与迁移：主实体、条目、金额/计数、地址簿/联系人、附件、状态
- T-FLOW-122 起草API-基础信息：类型/参与方/条目行/自动结算或计算
- T-FLOW-123 起草API-附件上传：存储策略/大小与类型限制
- T-FLOW-124 起草API-条款校验：业务规则/时间与方式/费用计算
- T-FLOW-125 起草API-支付或审批条款：计算与校验
- T-FLOW-126 起草前端：分步表单/实时计算/选择器/校验与提示
- T-FLOW-127 端到端用例：从创建到草稿保存，校验金额或字段完整性

所有任务必须携带：ID/描述/状态/优先级/预估时间/依赖/相关文件/验收标准。

#### 15.4.B 任务ID命名规范（建议）
- 格式：T-[域]-[序号]，序号三位起（101，102，…）
- “域”建议由团队按业务域自定义并保持稳定，例如：
  - 核心：ANL（需求抽取）、PLAN（分期策略）、ARCH（架构）、AUTH（认证与权限）、DB（数据）、CI（环境与流水线）
  - 通用前后端：API（通用接口）、FE（前端）、BE（后端）、UX（交互）
  - 业务域示例（可根据项目替换）：USER（用户与账户）、ORDER（订单或流程）、CATALOG（资源/内容目录）、PAY（支付/结算）、CRM（客户/关系）、ANALYT（分析）、OPS（运维/可观测）
- 示例：T-CORE-101、T-USER-201、T-ORDER-301；依赖用ID显式关联。

#### 15.4.C 可复用验收标准清单（片段库）
- API通用：
  - 契约：OpenAPI/接口文档齐备；必填/类型/范围校验齐全；错误码含场景与解决建议
  - 安全：JWT鉴权/RBAC权限点/重复提交幂等/审计日志
  - 质量：单测≥关键分支；契约测试通过；边界条件（空、极大值、非法组合）
- 前端通用：
  - 表单：字段校验（同步+异步）/禁用重复提交/可达性与键盘可用性
  - 交互：Loading/Empty/Error三态；成功/失败反馈一致
  - 数据：与API连通、分页/排序/筛选正确；国际化与时区处理
- 数据层：
  - 约束：主外键/唯一性/Check/索引/软删除策略
  - 迁移：可回滚；示例种子数据；性能基线（分页<300ms@10k数据）

#### 15.4.D 依赖图构建方法
- 自顶向下标注“读写路径”：页面→API→数据→外部服务
- 自底向上合并“共享基元”：账户/实体/资源/交易/关系等共用模型抽象
- 用有向边标注强依赖；跨域依赖必须在任务上标注前置ID

#### 15.4.E 里程碑模板（建议）
- M0 基建可用：ARCH/AUTH/DB/CI 最小闭环；能本地一键启动+基础流水线成功
- M1 核心业务MVP：完成关键用户路径的最小闭环
- M2 附加能力：搜索/推荐/营销/沟通/通知等（按项目域替换）
- M3 集成与扩展：外部系统/物流/支付/合规等
- M4 数据与运营：分析/报表/资金/监控与告警

#### 15.4.F 反模式警示（必须规避）
- 仅搭页面、无后端/无数据入库/无权限校验的实现，不得通过验收
- 任务无验收标准或未标依赖，视为不合规
- 同时并行多个in_progress，违反单一任务原则

#### 15.4.G 自动进度回填与汇报格式
- 每完成3~5个任务输出汇报：
  - 已完成任务清单（ID/耗时/产物链接或证据）
  - 下阶段准备开始的任务（ID/预计耗时/依赖是否满足）
  - 风险与缓解措施

#### 15.4.H 模板任务库（可直接复用并实例化）
- 标准API任务模板：建模→路由→校验→服务→仓储→单测→契约→鉴权→审计
- 标准前端表单页模板：UI→表单Schema→校验→调用→状态与错误→可用性→联调
- 标准搜索与列表模板：查询参数→分页/排序→空/错/加载→卡片/表格组件→缓存策略
- 标准状态机流程模板：状态定义→事件与转移→守卫条件→持久化→回放与审计

#### 15.4.9 进度跟踪模板示例
以下是一个标准的任务清单模板：
## 开发任务清单

### 项目概述
- 项目名称：[项目名称]
- 开始时间：[开始时间]
- 预计完成时间：[预计完成时间]

进度总览：已完成 [已完成数]/[总数]（[完成百分比]%）｜进行中 [进行中数]｜待开始 [待开始数]｜阻塞 [阻塞数]

### 任务列表

#### 🔄 进行中任务
| 任务ID | 任务描述 | 优先级 | 预估时间 | 依赖 | 相关文件 | 验收标准 |
|---|---|---|---|---|---|---|
| [任务ID] | [任务描述] | high/medium/low | [X]分钟 | [依赖任务ID列表] | [文件路径列表] | [具体标准] |

#### ✅ 已完成任务
| 任务ID | 任务描述 | 完成时间 | 实际耗时 |
|---|---|---|---|
| [任务ID] | [任务描述] | [完成时间] | [X]分钟 |

#### ⏳ 待开始任务
| 任务ID | 任务描述 | 优先级 | 预估时间 | 依赖 |
|---|---|---|---|---|
| [任务ID] | [任务描述] | high/medium/low | [X]分钟 | [依赖任务ID列表] |

#### 🚫 阻塞任务
| 任务ID | 任务描述 | 阻塞原因 | 解决方案 | 依赖 |
|---|---|---|---|---|
| [任务ID] | [任务描述] | [具体原因] | [解决方案或相关任务ID] | [依赖任务ID列表] |

### 里程碑节点
| 里程碑 | 描述 | 预计时间 | 状态 |
|---|---|---|---|
| [里程碑1] | [描述] | [预计时间] | [状态] |
| [里程碑2] | [描述] | [预计时间] | [状态] |

### 风险提示
| 风险点 | 描述 | 应对措施 | 预警阈值 | 当前状态 |
|---|---|---|---|---|
| [风险点1] | [描述] | [应对措施] | [阈值] | [状态] |
| [风险点2] | [描述] | [应对措施] | [阈值] | [状态] |

#### 15.4.10 集成建议
- 将此进度跟踪机制与现有的开发工具（如 Git、IDE）集成
- 支持导出进度报告，便于项目管理和汇报
- 建立进度预警机制，及时发现和处理延期风险
- 定期回顾和优化任务拆分策略，提高预估准确性


### 15.5 自动化测试与缺陷闭环（自测、可视化报告、按缺陷规划修复）

本章节定义“开发完成后自动触发自测 → 生成测试报告 → 记录缺陷并转化为修复计划 → 修复后回归验证”的闭环机制，强调不偷懒、细化到交互流程与步骤，并产出可视化测试反馈。

#### 15.5.1 适用场景与目标
- 所有功能/改动在标记完成前，必须经过自动化测试（单元/集成/E2E/可访问性/性能）并形成报告。
- 目标：建立可追溯、可量化、可复现的质量保障闭环，最小化回归风险，并将缺陷直接联动到开发任务看板（见 15.4）。

#### 15.5.2 强制规则与门禁
- 强制进入自测阶段：编码完成后，必须自动触发本地测试执行（单元/集成/E2E/可访问性/性能）。
- 门禁阈值（默认，可按项目覆盖）：
  - 覆盖率：Lines ≥ 80%，Branches ≥ 70%；核心模块可提升阈值。
  - E2E：关键用户路径（Happy Path）通过率 100%。
  - 可访问性：无严重无障碍违规（axe 严重级别违规为 0）。
  - 性能（Web 前端）：关键页面 Lighthouse Performance ≥ 85（开发/本地基线）。
- 不得跳过：任何失败的用例或红线指标，必须生成缺陷并进入修复，不得以“临时忽略/稍后处理”绕过门禁。
- 验收钩子：任务若无测试报告链接与结论（含覆盖、E2E证据、可视化附件），不得将任务状态置为 completed（参见 15.4 约束）。

#### 15.5.3 测试范围与用例设计
- 测试类型（至少包含）：
  - 单元测试：纯函数/组件逻辑/边界条件。
  - 集成测试：模块间协作、数据库/缓存/外部依赖替身策略。
  - 端到端（E2E）：真实用户关键路径，覆盖表单校验、跳转、权限、空/错/加载三态。
  - 可访问性（a11y）：语义结构、对比度、可聚焦、键盘操作可达性。
  - 性能与体验：首屏/关键交互用时、首字节、长任务阻塞、网络离线/慢速等。
  - 兼容性：主流浏览器与视口尺寸（桌面/移动）至少抽样验证。
- 用例矩阵要求：基于需求与交互稿，形成“场景×数据×状态”矩阵；每条用例必须包含：
  - ID/标题、前置条件、测试数据、步骤（逐步到控件级交互）、期望结果、断言点、清理步骤。
  - 表单类需覆盖：必填缺失、格式非法、边界长度、重复提交、服务器错误、成功流程。

#### 15.5.4 执行流程（自驱）
1) 准备环境与测试数据：初始化数据库/种子数据/测试账号/鉴权令牌。
2) 运行单元与集成测试：收集覆盖率与失败详情。
3) 启动应用并执行 E2E：使用有头/无头两种模式采集截图、视频与网络追踪（trace/HAR）。
4) 可访问性与性能扫描：对关键页面运行 axe 与 Lighthouse（或等价方案）。
5) 汇总生成报告：整合所有结果生成“测试总览 + 明细 + 附件索引”的可视化报告。
6) 缺陷提取与分级：从失败用例、控制台错误、网络错误、UI 异常中自动提取缺陷项并分级。
7) 缺陷→任务联动：将缺陷转化为修复任务推入 15.4 看板，设置依赖与门禁规则（修复前不得关闭相关里程碑）。
8) 实施修复与回归：按“单一任务原则”逐项修复，补齐测试，回归验证相关用例与邻域用例。
9) 产出闭环结论：更新报告与看板，标记缺陷状态并记录根因与预防措施。

#### 15.5.5 缺陷管理规范（结构化、可追溯）
- 缺陷字段（最小集合）：
  - BugID（例如 BUG-[域]-[三位序号]）、标题、严重程度（S1 阻断/S2 重要/S3 一般/S4 轻微）、优先级（P0/P1/P2）、状态（new/confirmed/in_progress/fixed/verified/reopened/closed）。
  - 可复现性（必现/偶现/难复现）、影响范围（页面/接口/平台）、发现版本/环境、关联任务ID、关联提交/PR。
  - 复现步骤（逐步到控件与文案级别）、期望 vs 实际、证据（截图/视频/trace/HAR/日志）、怀疑原因、临时规避方案、最终修复方案、需要回归的用例清单。
- 分级与门禁：
  - S1/S2 缺陷修复与验证前，禁止将相关功能标记为完成或进入下一里程碑。
  - 对 S1 缺陷必须补充防回归用例（单测或E2E）并纳入常规回归集。

#### 15.5.6 报告与产出物（可视化优先）
- 固定产物：
  - 测试总览（HTML/Markdown）：结论摘要（通过率、覆盖率、红线达标与否）、关键截图与曲线、各维度分项链接。
  - 覆盖率报告（HTML/LCOV）、单测/集成测试 JUnit/XML、E2E 报告（HTML）、可访问性与 Lighthouse 报告。
  - 证据库目录：screenshots/、videos/、traces/、har/、logs/。
  - 缺陷清单（CSV/JSON/Markdown）与与 15.4 看板的任务映射表。
- 可视化要求：
  - 报告中必须内置“用例 → 步骤 → 断言”的层级导航与附件预览（如截图缩略图、播放视频、打开 trace）。
  - 若运行在本地/CI，需输出可点击的本地/CI工件链接，便于用户审阅。

#### 15.5.7 工具与默认选型（可替换但需等价能力）
- 单元/集成：Vitest 或 Jest（配 React Testing Library/Testing Library 系列），覆盖率用 c8/istanbul。
- E2E：Playwright（优先）或 Cypress，启用截图/视频/trace/HAR 采集。
- API：Supertest（Node/Express）或等价方案。
- 可访问性：axe-core/Playwright-axe 集成。
- 性能：Lighthouse CLI/CI 或 Web Vitals 采集。
- CI 集成：产出 JUnit/XML、HTML 报告与覆盖率工件，并在流水线中设置质量门禁（可结合 15.4 的里程碑）。

#### 15.5.8 与进度看板（15.4）联动规则
- 任何“功能开发”任务的验收标准必须包含“测试报告链接/证据”。
- 自动同步：
  - 测试失败 → 创建/更新对应缺陷任务（状态 new/confirmed），并标注依赖关系与阻塞说明。
  - 修复提交后 → 自动触发回归测试；全部通过方可将缺陷置为 verified/closed。
- 汇报节奏：每完成 3~5 个修复，输出一次“缺陷闭环小结”（新增、修复、重开、在逃、平均修复时长、回归通过率）。

#### 15.5.9 模板

测试用例模板（示例）：
```markdown
- 用例ID：TC-[模块]-[序号]
- 标题： [清晰描述]
- 前置条件： [环境/账号/数据]
- 测试数据： [输入矩阵/边界]
- 步骤：
  1) [进入页面/调用接口]
  2) [定位控件/输入/点击/快捷键]
  3) [等待与断言：文案/样式/网络/URL/状态码]
- 期望结果： [准确、可断言]
- 清理： [回滚/登出/删除数据]
- 附件： [截图/视频/trace]
```

缺陷模板（示例）：
```markdown
- BugID：BUG-[域]-[三位序号]
- 标题： [一句话问题陈述]
- 严重程度/优先级： S?/P?
- 状态： new/confirmed/in_progress/fixed/verified/reopened/closed
- 环境： [OS/Browser/分辨率/后端版本/数据]
- 复现步骤：
  1) [逐步，控件与文案到位]
  2) [...]
- 期望/实际： [对照说明]
- 证据： [截图/视频/trace/HAR/日志]
- 影响范围： [页面/接口/模块]
- 根因分析： [代码/数据/配置/流程]
- 修复方案： [技术变更与风险]
- 回归用例： [关联用例ID]
- 关系： 关联任务/提交/PR/里程碑
```

修复任务模板（示例，与 15.4 对齐）：
```markdown
- 任务ID：T-FIX-[域]-[序号]
- 描述：修复 BUG-[ID] 并补充防回归测试
- 状态：pending/in_progress/completed/blocked
- 优先级：P0/P1/P2
- 预估时间： [分钟]
- 依赖： [BUG/任务ID]
- 相关文件： [受影响文件清单]
- 验收标准：
  - 关联失败用例转为通过；
  - 新增防回归用例覆盖关键分支；
  - 报告无新的严重缺陷；
  - 覆盖率与门禁达标。
```

