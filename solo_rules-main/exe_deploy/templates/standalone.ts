/**
 * standalone.ts - EXE 打包入口模板
 * 
 * 使用方法：
 * 1. 复制此文件到 api/standalone.ts
 * 2. 修改下方的路由导入
 * 3. 修改项目名称显示
 */
import express, { type Request, type Response, type NextFunction } from 'express';
import path from 'path';
import fs from 'fs';
import dotenv from 'dotenv';
import cors from 'cors';
import { exec } from 'child_process';
import { verifyLicense, getMachineCode } from './utils/license.js';

// ============================================
// TODO: 修改这里 - 导入你的路由
// ============================================
// import authRoutes from './routes/auth.js';
// import apiRoutes from './routes/api.js';

// ============================================
// TODO: 修改这里 - 项目名称
// ============================================
const PROJECT_NAME = '你的项目名称';

// ============================================
// 环境检测
// ============================================
const isPkg = (process as any).pkg !== undefined;

const getExeDir = (): string => {
    if (isPkg) {
        return path.dirname(process.execPath);
    }
    return process.cwd();
};

const exeDir = getExeDir();

// ============================================
// 授权验证
// ============================================
function checkLicense(): boolean {
    if (!isPkg) return true;

    if (process.argv.includes('--machine-code') || process.argv.includes('-m')) {
        console.log('\n========================================');
        console.log(`  ${PROJECT_NAME} - 机器码`);
        console.log('========================================');
        console.log(`\n  ${getMachineCode()}\n`);
        console.log('请将此机器码发送给供应商以获取授权文件');
        console.log('========================================\n');
        return false;
    }

    const result = verifyLicense(exeDir);
    if (!result.valid) {
        console.error('\n========================================');
        console.error(`  ${PROJECT_NAME} - 授权验证失败`);
        console.error('========================================');
        console.error(`\n${result.message}`);
        console.error(`\n当前机器码: ${getMachineCode()}`);
        console.error('\n获取机器码: app.exe --machine-code');
        return false;
    }

    console.log(`\n授权客户: ${result.info?.customerName}`);
    console.log(`有效期至: ${result.info?.expireDate}\n`);
    return true;
}

if (!checkLicense()) {
    console.log('程序将在60秒后退出...');
    setTimeout(() => process.exit(1), 60000);
} else {
    startServer();
}

// ============================================
// 启动服务器
// ============================================
function startServer() {
    // 全局错误处理（防止闪退）
    if (isPkg) {
        process.on('uncaughtException', (err) => {
            console.error('程序发生错误:', err);
            const logDir = path.join(exeDir, 'logs');
            if (!fs.existsSync(logDir)) fs.mkdirSync(logDir, { recursive: true });
            fs.appendFileSync(path.join(logDir, 'error.log'), 
                `[${new Date().toISOString()}] ${err.stack}\n`);
            setTimeout(() => process.exit(1), 30000);
        });
        process.on('unhandledRejection', (reason) => {
            console.error('未处理的Promise错误:', reason);
            setTimeout(() => process.exit(1), 30000);
        });
    }

    // 加载环境变量
    const envPath = path.join(exeDir, '.env');
    if (fs.existsSync(envPath)) {
        dotenv.config({ path: envPath });
        console.log(`已加载配置: ${envPath}`);
    } else {
        console.error(`警告: 找不到配置文件 ${envPath}`);
    }

    // 确保目录存在
    const logsDir = path.join(exeDir, 'logs');
    const uploadsDir = path.join(exeDir, 'uploads');
    if (!fs.existsSync(logsDir)) fs.mkdirSync(logsDir, { recursive: true });
    if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

    const app = express();
    app.use(cors());
    app.use(express.json({ limit: '10mb' }));
    app.use(express.urlencoded({ extended: true, limit: '10mb' }));

    // ============================================
    // TODO: 修改这里 - 注册你的路由
    // ============================================
    // app.use('/api/auth', authRoutes);
    // app.use('/api', apiRoutes);

    // 健康检查
    app.use('/api/health', (_req: Request, res: Response) => {
        res.json({ success: true, message: 'ok' });
    });

    // 静态文件（前端）
    const distPath = fs.existsSync(path.join(exeDir, 'dist'))
        ? path.join(exeDir, 'dist')
        : path.join(__dirname, '../dist');
    app.use(express.static(distPath));

    // SPA fallback
    app.get('*', (req: Request, res: Response) => {
        if (req.path.startsWith('/api/')) {
            return res.status(404).json({ success: false, error: 'API not found' });
        }
        res.sendFile(path.join(distPath, 'index.html'));
    });

    // 错误处理
    app.use((error: Error, _req: Request, res: Response, _next: NextFunction) => {
        console.error('服务器错误:', error);
        res.status(500).json({ success: false, error: 'Server error' });
    });

    // 启动
    const PORT = process.env.PORT || 3000;
    app.listen(PORT, () => {
        console.log('\n========================================');
        console.log(`  ${PROJECT_NAME} 已启动`);
        console.log('========================================');
        console.log(`  访问地址: http://localhost:${PORT}`);
        console.log('========================================\n');
        
        if (isPkg) exec(`start http://localhost:${PORT}`);
    });
}

export default {};
