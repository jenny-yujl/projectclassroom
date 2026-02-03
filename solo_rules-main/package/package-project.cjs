#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const archiver = require('archiver');

// 默认排除的文件和文件夹
const DEFAULT_EXCLUDES = [
  'node_modules',
  '.git',
  '.vscode',
  '.idea',
  'dist',
  'build',
  'coverage',
  '.nyc_output',
  'logs',
  '*.log',
  '.DS_Store',
  'Thumbs.db',
  // '.env',
  '.env.local',
  '.env.development.local',
  '.env.test.local',
  '.env.production.local',
  'npm-debug.log*',
  'yarn-debug.log*',
  'yarn-error.log*',
  '.npm',
  '.eslintcache',
  '.cache',
  '.parcel-cache',
  '.next',
  '.nuxt',
  '.vuepress/dist',
  '.serverless',
  '.fusebox',
  '.dynamodb',
  '.tern-port',
  'temp',
  'tmp',
  '*.tmp',
  '*.temp',
  '.trae',
  '.vite',
  'uploads',
  'solo_rules',
  // 排除历史压缩包
  '*.zip',
  '*.rar',
  '*.7z',
  '*.tar',
  '*.tar.gz',
  '*.tar.bz2'
];

class ProjectPackager {
  constructor() {
    this.projectRoot = process.cwd();
    this.projectName = path.basename(this.projectRoot);
    this.excludes = [...DEFAULT_EXCLUDES];
    this.configFile = path.join(this.projectRoot, 'package-config.json');
    
    this.loadConfig();
  }

  // 加载配置文件
  loadConfig() {
    try {
      if (fs.existsSync(this.configFile)) {
        const config = JSON.parse(fs.readFileSync(this.configFile, 'utf8'));
        if (config.excludes && Array.isArray(config.excludes)) {
          this.excludes = [...DEFAULT_EXCLUDES, ...config.excludes];
        }
        if (config.projectName) {
          this.projectName = config.projectName;
        }
        console.log('✅ 已加载配置文件:', this.configFile);
      }
    } catch (error) {
      console.log('⚠️  配置文件加载失败，使用默认配置:', error.message);
    }
  }

  // 创建默认配置文件
  createDefaultConfig() {
    const config = {
      projectName: this.projectName,
      excludes: [
        // 用户可以在这里添加自定义排除项
        "custom-folder",
        "*.backup",
        "test-data"
      ]
    };

    try {
      fs.writeFileSync(this.configFile, JSON.stringify(config, null, 2), 'utf8');
      console.log('✅ 已创建默认配置文件:', this.configFile);
      console.log('📝 您可以编辑此文件来自定义排除的文件和文件夹');
    } catch (error) {
      console.error('❌ 创建配置文件失败:', error.message);
    }
  }

  // 检查文件/文件夹是否应该被排除
  shouldExclude(filePath) {
    const relativePath = path.relative(this.projectRoot, filePath);
    const fileName = path.basename(filePath);
    
    // 标准化路径分隔符为 / (兼容 Windows)
    const normalizedPath = relativePath.split(path.sep).join('/');
    
    // 🔒 保护规则：src 目录下的所有文件永远不被排除
    if (normalizedPath.startsWith('src/') || normalizedPath === 'src') {
      return false;
    }
    
    // 🔒 保护规则：api 目录下的所有文件永远不被排除
    if (normalizedPath.startsWith('api/') || normalizedPath === 'api') {
      return false;
    }
    
    return this.excludes.some(exclude => {
      // 处理通配符
      if (exclude.includes('*')) {
        // 转义特殊字符，并正确处理通配符
        // *.log 应该匹配 error.log 但不匹配 dialog.tsx
        // *.tar.gz 应该匹配 file.tar.gz 但不匹配 textarea.tsx
        const pattern = exclude
          .replace(/[.+?^${}()|[\]\\]/g, '\\$&')  // 转义正则特殊字符
          .replace(/\*/g, '[^/\\\\]*');  // * 匹配除路径分隔符外的任意字符 (兼容 Windows 和 Unix)
        
        const regex = new RegExp('^' + pattern + '$');
        return regex.test(fileName) || regex.test(normalizedPath);
      }
      
      // 精确匹配文件名或路径
      // 对于文件夹匹配，确保是完整的路径段匹配，避免 'temp' 匹配到 'temporary'
      if (fileName === exclude) {
        return true;
      }
      
      if (normalizedPath === exclude) {
        return true;
      }
      
      // 检查是否是该文件夹下的文件 (例如 exclude='dist' 应该匹配 'dist/file.js')
      if (normalizedPath.startsWith(exclude + '/')) {
        return true;
      }
      
      // 检查是否在路径中间 (例如 exclude='node_modules' 应该匹配 'packages/node_modules/file.js')
      if (normalizedPath.includes('/' + exclude + '/')) {
        return true;
      }
      
      return false;
    });
  }

  // 获取所有需要打包的文件
  async getFilesToPackage() {
    const files = [];
    const visitedDirs = new Set(); // 防止符号链接循环
    
    const walkDir = (dir) => {
      // 获取真实路径，防止符号链接循环
      let realPath;
      try {
        realPath = fs.realpathSync(dir);
      } catch (error) {
        console.warn(`⚠️  无法访问目录: ${dir} (${error.message})`);
        return;
      }
      
      // 检查是否已访问过（防止循环）
      if (visitedDirs.has(realPath)) {
        return;
      }
      visitedDirs.add(realPath);
      
      let items;
      try {
        items = fs.readdirSync(dir);
      } catch (error) {
        console.warn(`⚠️  无法读取目录: ${dir} (${error.message})`);
        return;
      }
      
      for (const item of items) {
        const fullPath = path.join(dir, item);
        
        if (this.shouldExclude(fullPath)) {
          continue;
        }
        
        let stat;
        try {
          stat = fs.statSync(fullPath);
        } catch (error) {
          console.warn(`⚠️  无法访问文件: ${fullPath} (${error.message})`);
          continue;
        }
        
        if (stat.isDirectory()) {
          walkDir(fullPath);
        } else if (stat.isFile()) {
          files.push(fullPath);
        }
        // 忽略符号链接和其他特殊文件
      }
    };
    
    walkDir(this.projectRoot);
    return files;
  }

  // 创建ZIP包
  async createZipPackage() {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const zipFileName = `${this.projectName}-${timestamp}.zip`;
    const zipFilePath = path.join(this.projectRoot, zipFileName);
    
    console.log('📦 开始打包项目...');
    console.log('📁 项目路径:', this.projectRoot);
    console.log('📄 输出文件:', zipFileName);
    
    return new Promise((resolve, reject) => {
      const output = fs.createWriteStream(zipFilePath);
      const archive = archiver('zip', {
        zlib: { level: 9 } // 最高压缩级别
      });
      
      output.on('close', () => {
        const sizeInMB = (archive.pointer() / 1024 / 1024).toFixed(2);
        console.log('✅ 打包完成!');
        console.log(`📊 压缩包大小: ${sizeInMB} MB`);
        console.log(`📁 文件位置: ${zipFilePath}`);
        resolve(zipFilePath);
      });
      
      archive.on('error', (err) => {
        console.error('❌ 打包失败:', err.message);
        reject(err);
      });
      
      archive.on('progress', (progress) => {
        if (progress.entries.total > 0) {
          const percent = ((progress.entries.processed / progress.entries.total) * 100).toFixed(1);
          process.stdout.write(`\r⏳ 打包进度: ${percent}% (${progress.entries.processed}/${progress.entries.total})`);
        }
      });
      
      archive.pipe(output);
      
      // 添加文件到压缩包
      this.getFilesToPackage().then(files => {
        console.log(`\n📋 找到 ${files.length} 个文件需要打包`);
        
        files.forEach(file => {
          const relativePath = path.relative(this.projectRoot, file);
          const ext = path.extname(file).toLowerCase();
          
          // 设置 Unix 权限：可执行脚本 755，普通文件 644
          const isExecutable = ['.sh', '.cjs', '.mjs'].includes(ext);
          const mode = isExecutable ? 0o755 : 0o644;
          
          archive.file(file, { name: relativePath, mode });
        });
        
        archive.finalize();
      }).catch(reject);
    });
  }

  // 显示帮助信息
  showHelp() {
    console.log(`
🚀 项目自动打包工具

用法:
  node package-project.js [选项]

选项:
  --help, -h     显示帮助信息
  --config, -c   创建默认配置文件
  --list, -l     列出将被排除的文件和文件夹
  --dry-run, -d  预览将要打包的文件（不实际创建ZIP）

配置文件:
  在项目根目录创建 package-config.json 文件来自定义配置:
  {
    "projectName": "自定义项目名称",
    "excludes": [
      "自定义排除的文件夹",
      "*.自定义扩展名",
      "自定义文件名"
    ]
  }

默认排除项:
  ${DEFAULT_EXCLUDES.join(', ')}
`);
  }

  // 列出排除项
  listExcludes() {
    console.log('📋 当前排除的文件和文件夹:');
    this.excludes.forEach((exclude, index) => {
      console.log(`  ${index + 1}. ${exclude}`);
    });
  }

  // 预览模式
  async dryRun() {
    console.log('🔍 预览模式 - 将要打包的文件:');
    const files = await this.getFilesToPackage();
    
    files.forEach((file, index) => {
      const relativePath = path.relative(this.projectRoot, file);
      console.log(`  ${index + 1}. ${relativePath}`);
    });
    
    console.log(`\n📊 总计: ${files.length} 个文件`);
  }

  // 主执行函数
  async run() {
    const args = process.argv.slice(2);
    
    if (args.includes('--help') || args.includes('-h')) {
      this.showHelp();
      return;
    }
    
    if (args.includes('--config') || args.includes('-c')) {
      this.createDefaultConfig();
      return;
    }
    
    if (args.includes('--list') || args.includes('-l')) {
      this.listExcludes();
      return;
    }
    
    if (args.includes('--dry-run') || args.includes('-d')) {
      await this.dryRun();
      return;
    }
    
    try {
      await this.createZipPackage();
    } catch (error) {
      console.error('❌ 打包过程中发生错误:', error.message);
      process.exit(1);
    }
  }
}

// 自动检查并安装依赖
async function checkAndInstallDependencies() {
  try {
    require.resolve('archiver');
    return true;
  } catch (error) {
    console.log('📦 检测到缺少依赖包 archiver，正在自动安装...');
    
    const { execSync } = require('child_process');
    
    try {
      // 检查是否有package.json，如果没有则创建一个简单的
      const packageJsonPath = path.join(process.cwd(), 'package.json');
      if (!fs.existsSync(packageJsonPath)) {
        console.log('📄 创建临时 package.json...');
        const tempPackageJson = {
          name: "temp-project",
          version: "1.0.0",
          description: "Temporary package.json for archiver installation"
        };
        fs.writeFileSync(packageJsonPath, JSON.stringify(tempPackageJson, null, 2));
      }
      
      console.log('⏳ 正在安装 archiver 依赖包...');
      
      // 尝试使用npm安装
      execSync('npm install archiver', { 
        stdio: 'inherit',
        cwd: process.cwd()
      });
      
      console.log('✅ 依赖包安装成功！');
      return true;
      
    } catch (installError) {
      console.error('❌ 自动安装依赖失败:', installError.message);
      console.log('📦 请手动运行以下命令安装依赖:');
      console.log('   npm install archiver');
      console.log('   或');
      console.log('   yarn add archiver');
      return false;
    }
  }
}

// 主函数
async function main() {
  console.log('🚀 项目自动打包工具');
  console.log('==================');
  
  // 检查并安装依赖
  const dependenciesReady = await checkAndInstallDependencies();
  if (!dependenciesReady) {
    process.exit(1);
  }
  
  // 运行打包工具
  const packager = new ProjectPackager();
  await packager.run();
}

// 启动应用
main().catch(console.error);