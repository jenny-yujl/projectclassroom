// PM2 生产环境配置模板
// PM2 Production Configuration Template

module.exports = {
  apps: [
    {
      name: 'your-app-name',
      script: './dist/server/index.js',
      
      // 运行模式
      instances: 1,
      exec_mode: 'fork',
      
      // 重启配置
      autorestart: true,
      watch: false,
      max_memory_restart: '1G',
      min_uptime: '10s',
      max_restarts: 10,
      
      // 环境变量
      env: {
        NODE_ENV: 'production',
        PORT: process.env.PORT || 'auto'
      },
      
      // 日志配置
      error_file: './logs/err.log',
      out_file: './logs/out.log',
      log_file: './logs/combined.log',
      time: true,
      
      // 进程管理
      pid_file: './logs/app.pid'
    }
  ],
  
};

/*
使用说明：
1. 复制此文件为 ecosystem.config.js
2. 修改 name 为实际应用名称
3. 确认 script 路径正确
4. 运行: pm2 start ecosystem.config.js

常用命令：
- pm2 start ecosystem.config.js    # 启动
- pm2 restart ecosystem.config.js  # 重启
- pm2 stop ecosystem.config.js     # 停止
- pm2 logs                         # 查看日志
- pm2 status                       # 查看状态
*/